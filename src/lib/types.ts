import type { Timestamp } from 'firebase/firestore';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  following: string[];
  followers: string[];
  createdAt: Timestamp;
}

export interface Thought {
  id: string;
  authorId: string;
  authorName: string;
  authorPhotoURL: string;
  content: string;
  summary?: string;
  upvotes: number;
  downvotes: number;
  voters: { [key: string]: 'up' | 'down' };
  createdAt: Timestamp;
}
