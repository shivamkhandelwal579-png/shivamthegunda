'use client';

import { onAuthStateChanged, type User } from 'firebase/auth';
import { createContext, useContext, useEffect, useState } from 'react';
import { auth, db } from '@/lib/firebase';
import Loading from '@/app/loading';
import { doc, getDoc } from 'firebase/firestore';
import { usePathname, useRouter } from 'next/navigation';

interface EnrichedUser extends User {
  displayName: string;
}

type AuthContextType = {
  user: EnrichedUser | null;
  loading: boolean;
};

const AuthContext = createContext<AuthContextType>({ user: null, loading: true });

const AUTH_PAGES = ['/auth/login', '/auth/register'];
const PROTECTED_PAGES = ['/dashboard']; // Add any other protected pages here

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<EnrichedUser | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoading(true);
      if (firebaseUser) {
        const userDocRef = doc(db, 'users', firebaseUser.uid);
        const userDoc = await getDoc(userDocRef);
        
        let enrichedUser: EnrichedUser;

        if (userDoc.exists()) {
          const userData = userDoc.data();
          enrichedUser = {
            ...firebaseUser,
            displayName: userData.displayName || firebaseUser.displayName || 'Anonymous',
            photoURL: userData.photoURL || firebaseUser.photoURL,
          } as EnrichedUser;
        } else {
           // This might happen briefly after registration before the doc is created
           enrichedUser = {
            ...firebaseUser,
            displayName: firebaseUser.displayName || 'Anonymous'
           } as EnrichedUser
        }
        setUser(enrichedUser);

        if (AUTH_PAGES.includes(pathname)) {
          router.push('/dashboard');
        }
      } else {
        setUser(null);
        if (PROTECTED_PAGES.includes(pathname)) {
          router.push('/');
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [pathname, router]);

  if (loading) {
    return <Loading />;
  }

  return <AuthContext.Provider value={{ user, loading }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
