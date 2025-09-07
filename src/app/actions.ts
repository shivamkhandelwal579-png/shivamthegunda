'use server';

import { summarizeLongThought } from '@/ai/flows/summarize-long-thoughts';
import { auth, db } from '@/lib/firebase';
import type { Thought, UserProfile } from '@/lib/types';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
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

export async function signUpWithEmail(data: FormData) {
  const email = data.get('email') as string;
  const password = data.get('password') as string;
  const displayName = data.get('displayName') as string;

  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    const userProfile: UserProfile = {
      uid: user.uid,
      displayName: displayName,
      email: user.email!,
      photoURL: `https://picsum.photos/seed/${user.uid}/100`,
      following: [],
      followers: [],
      createdAt: Timestamp.now(),
    };
    
    // Use user.uid as the document ID
    await setDoc(doc(db, 'users', user.uid), userProfile);

    return { success: true, userId: user.uid };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function signInWithEmail(data: FormData) {
  const email = data.get('email') as string;
  const password = data.get('password') as string;

  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    return { success: true, userId: userCredential.user.uid };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function signOutUser() {
  await signOut(auth);
  revalidatePath('/');
}

export async function postThought(formData: FormData) {
  const content = formData.get('content') as string;
  const authorId = formData.get('authorId') as string;

  if (!authorId) {
    throw new Error('User is not authenticated.');
  }

  const userDocRef = doc(db, 'users', authorId);
  const userDoc = await getDoc(userDocRef);

  if (!userDoc.exists()) {
    throw new Error('User profile not found.');
  }
  const userData = userDoc.data() as UserProfile;

  let summary;
  if (content.length > THOUGHT_CHARACTER_LIMIT_FOR_SUMMARY) {
    try {
      const result = await summarizeLongThought({ thought: content });
      summary = result.summary;
    } catch (e) {
      console.error('AI summarization failed:', e);
    }
  }

  const thoughtData = {
    authorId,
    authorName: userData.displayName,
    authorPhotoURL: userData.photoURL,
    content,
    summary,
    upvotes: 0,
    downvotes: 0,
    voters: {},
    createdAt: serverTimestamp(),
  };

  const docRef = await addDoc(collection(db, 'thoughts'), thoughtData);
  
  revalidatePath('/');
  revalidatePath('/discover');

  return { ...thoughtData, id: docRef.id, createdAt: Timestamp.now() } as Thought;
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
    orderBy('createdAt', 'desc'),
    limit(50)
  );

  const querySnapshot = await getDocs(thoughtsQuery);
  return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Thought));
}

export async function getAllThoughts(): Promise<Thought[]> {
  const thoughtsQuery = query(
    collection(db, 'thoughts'),
    orderBy('createdAt', 'desc'),
    limit(50)
  );

  const querySnapshot = await getDocs(thoughtsQuery);
  return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Thought));
}

export async function voteOnThought(thoughtId: string, userId: string, vote: 'up' | 'down') {
  const thoughtRef = doc(db, 'thoughts', thoughtId);

  try {
    await runTransaction(db, async (transaction) => {
      const thoughtDoc = await transaction.get(thoughtRef);
      if (!thoughtDoc.exists()) {
        throw 'Thought does not exist!';
      }

      const data = thoughtDoc.data() as Thought;
      const currentVote = data.voters[userId];
      
      let upvotes = data.upvotes;
      let downvotes = data.downvotes;

      if (currentVote === vote) {
        // User is toggling off their vote
        delete data.voters[userId];
        if (vote === 'up') upvotes--;
        else downvotes--;
      } else {
        // Switching vote or new vote
        if (currentVote === 'up') upvotes--;
        if (currentVote === 'down') downvotes--;
        data.voters[userId] = vote;
        if (vote === 'up') upvotes++;
        else downvotes++;
      }
      
      transaction.update(thoughtRef, { 
        voters: data.voters,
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
  const userDocRef = doc(db, 'users', userId);
  const userDoc = await getDoc(userDocRef);

  if (userDoc.exists()) {
    return userDoc.data() as UserProfile;
  }
  return null;
}

export async function getUserThoughts(userId: string): Promise<Thought[]> {
  const thoughtsQuery = query(
    collection(db, 'thoughts'),
    where('authorId', '==', userId),
    orderBy('createdAt', 'desc')
  );

  const querySnapshot = await getDocs(thoughtsQuery);
  return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Thought));
}

export async function getLikedThoughts(userId: string): Promise<Thought[]> {
  const thoughtsQuery = query(
    collection(db, 'thoughts'),
    where(`voters.${userId}`, '==', 'up'),
    orderBy('createdAt', 'desc')
  );

  const querySnapshot = await getDocs(thoughtsQuery);
  return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Thought));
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
