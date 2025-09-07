'use server';

import { summarizeLongThought } from '@/ai/flows/summarize-long-thoughts';
import { db } from '@/lib/firebase';
import type { Thought, UserProfile, ThoughtFromFirestore } from '@/lib/types';
import {
  collection,
  addDoc,
  serverTimestamp,
  query,
  where,
  getDocs,
  orderBy,
  doc,
  getDoc,
  writeBatch,
  runTransaction,
  limit,
  Timestamp,
  setDoc,
} from 'firebase/firestore';
import { revalidatePath } from 'next/cache';

const THOUGHT_CHARACTER_LIMIT_FOR_SUMMARY = 500;

// Mock user for demonstration
const MOCK_USER: UserProfile = {
  uid: 'mock-user-id',
  displayName: 'Mock User',
  email: 'mock@example.com',
  photoURL: 'https://picsum.photos/seed/mock-user-id/100',
  following: [],
  followers: [],
  createdAt: new Date(),
};

async function ensureMockUserExists() {
  const userRef = doc(db, 'users', MOCK_USER.uid);
  const userDoc = await getDoc(userRef);
  if (!userDoc.exists()) {
    await setDoc(userRef, { ...MOCK_USER, createdAt: Timestamp.fromDate(MOCK_USER.createdAt) });
  }
}

// Ensure the mock user exists when actions are first used
ensureMockUserExists();

function thoughtFromDoc(doc: any): Thought {
    const data = doc.data() as ThoughtFromFirestore;
    return {
        id: doc.id,
        ...data,
        createdAt: data.createdAt.toDate(),
    };
}

export async function signUpWithEmail(data: FormData) {
  // Mock sign-up, always successful
  await ensureMockUserExists();
  return { success: true, userId: MOCK_USER.uid };
}

export async function signInWithEmail(data: FormData) {
  // Mock sign-in, always successful
  await ensureMockUserExists();
  return { success: true, userId: MOCK_USER.uid };
}

export async function signOutUser() {
  // This is handled on the client, but we revalidate here
  revalidatePath('/');
}

export async function postThought(formData: FormData): Promise<Thought> {
  const content = formData.get('content') as string;
  const authorId = formData.get('authorId') as string;

  if (!authorId) {
    throw new Error('User is not authenticated.');
  }

  const userDocRef = doc(db, 'users', authorId);
  const userDoc = await getDoc(userDocRef);

  if (!userDoc.exists()) {
    // If the mock user somehow doesn't exist, create it.
    await setDoc(userDocRef, { ...MOCK_USER, createdAt: Timestamp.fromDate(MOCK_USER.createdAt) });
  }
  const userData = (userDoc.data() as UserProfile) || MOCK_USER;


  let summary;
  if (content.length > THOUGHT_CHARACTER_LIMIT_FOR_SUMMARY) {
    try {
      const result = await summarizeLongThought({ thought: content });
      summary = result.summary;
    } catch (e) {
      console.error('AI summarization failed:', e);
    }
  }

  const thoughtData: Omit<Thought, 'id' | 'createdAt'> = {
    authorId,
    authorName: userData.displayName,
    authorPhotoURL: userData.photoURL,
    content,
    upvotes: 0,
    downvotes: 0,
    voters: {},
  };

  if (summary) {
    thoughtData.summary = summary;
  }
  
  const finalThoughtData = {
    ...thoughtData,
    createdAt: serverTimestamp(),
  };

  const docRef = await addDoc(collection(db, 'thoughts'), finalThoughtData);
  
  revalidatePath('/');
  revalidatePath('/discover');

  return { ...thoughtData, id: docRef.id, createdAt: new Date() } as Thought;
}

export async function getFeedThoughts(userId: string): Promise<Thought[]> {
  const userDocRef = doc(db, 'users', userId);
  const userDoc = await getDoc(userDocRef);

  if (!userDoc.exists()) {
    return [];
  }

  const userData = userDoc.data() as UserProfile;
  const following = userData.following;
  
  if (following.length === 0) {
    return [];
  }

  const thoughtsQuery = query(
    collection(db, 'thoughts'),
    where('authorId', 'in', following),
    limit(50)
  );

  const querySnapshot = await getDocs(thoughtsQuery);
  const thoughts = querySnapshot.docs.map(thoughtFromDoc);
  return thoughts.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export async function getAllThoughts(): Promise<Thought[]> {
  const thoughtsQuery = query(
    collection(db, 'thoughts'),
    orderBy('createdAt', 'desc'),
    limit(50)
  );

  const querySnapshot = await getDocs(thoughtsQuery);
  return querySnapshot.docs.map(thoughtFromDoc);
}

export async function voteOnThought(thoughtId: string, userId: string, vote: 'up' | 'down') {
  const thoughtRef = doc(db, 'thoughts', thoughtId);

  try {
    await runTransaction(db, async (transaction) => {
      const thoughtDoc = await transaction.get(thoughtRef);
      if (!thoughtDoc.exists()) {
        throw 'Thought does not exist!';
      }

      const data = thoughtDoc.data() as ThoughtFromFirestore;
      const voters = data.voters || {};
      const currentVote = voters[userId];
      
      let upvotes = data.upvotes;
      let downvotes = data.downvotes;

      if (currentVote === vote) {
        // User is toggling off their vote
        delete voters[userId];
        if (vote === 'up') upvotes--;
        else downvotes--;
      } else {
        // Switching vote or new vote
        if (currentVote === 'up') upvotes--;
        if (currentVote === 'down') downvotes--;
        voters[userId] = vote;
        if (vote === 'up') upvotes++;
        else downvotes++;
      }
      
      transaction.update(thoughtRef, { 
        voters: voters,
        upvotes: upvotes < 0 ? 0 : upvotes,
        downvotes: downvotes < 0 ? 0 : downvotes
       });
    });

    revalidatePath('/');
    revalidatePath('/discover');
    revalidatePath('/profile/.*', 'layout');

    return { success: true };
  } catch (e) {
    console.error('Transaction failed: ', e);
    return { success: false, error: (e as Error).message };
  }
}

export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const userRef = doc(db, 'users', userId);
  const userDoc = await getDoc(userRef);

  if (userDoc.exists()) {
    const data = userDoc.data();
    // This is a hack to deal with the fact that the mock user has a Date object
    // while firestore has a Timestamp object.
    const createdAt = data.createdAt.toDate ? data.createdAt.toDate() : data.createdAt;
    return { ...data, uid: userDoc.id, createdAt } as UserProfile;
  }

  // Fallback to mock user if not found, useful for development
  if (userId === MOCK_USER.uid) {
    await ensureMockUserExists();
    return MOCK_USER;
  }
  
  return null;
}

export async function getUserThoughts(userId: string): Promise<Thought[]> {
  const thoughtsQuery = query(
    collection(db, 'thoughts'),
    where('authorId', '==', userId)
  );

  const querySnapshot = await getDocs(thoughtsQuery);
  const thoughts = querySnapshot.docs.map(thoughtFromDoc);
  
  return thoughts.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export async function getLikedThoughts(userId: string): Promise<Thought[]> {
  const thoughtsQuery = query(
    collection(db, 'thoughts'),
    where(`voters.${userId}`, '==', 'up')
  );

  const querySnapshot = await getDocs(thoughtsQuery);
  const thoughts = querySnapshot.docs.map(thoughtFromDoc);
  
  return thoughts.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}


export async function toggleFollowUser(currentUserId: string, targetUserId: string) {
  const currentUserRef = doc(db, 'users', currentUserId);
  const targetUserRef = doc(db, 'users', targetUserId);

  try {
    await runTransaction(db, async (transaction) => {
      const currentUserDoc = await transaction.get(currentUserRef);
      const targetUserDoc = await transaction.get(targetUserRef);

      if (!currentUserDoc.exists() || !targetUserDoc.exists()) {
        throw new Error("User not found");
      }
      
      const currentUserData = currentUserDoc.data() as UserProfile;
      const targetUserData = targetUserDoc.data() as UserProfile;

      const isFollowing = currentUserData.following.includes(targetUserId);

      if (isFollowing) {
        // Unfollow
        const newFollowing = currentUserData.following.filter(id => id !== targetUserId);
        const newFollowers = targetUserData.followers.filter(id => id !== currentUserId);
        transaction.update(currentUserRef, { following: newFollowing });
        transaction.update(targetUserRef, { followers: newFollowers });
      } else {
        // Follow
        const newFollowing = [...currentUserData.following, targetUserId];
        const newFollowers = [...targetUserData.followers, currentUserId];
        transaction.update(currentUserRef, { following: newFollowing });
        transaction.update(targetUserRef, { followers: newFollowers });
      }
    });

    revalidatePath(`/profile/${targetUserId}`);
    revalidatePath('/');
    return { success: true };
  } catch (error) {
    return { success: false, error: (error as Error).message };
  }
}
