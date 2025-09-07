'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import Loading from '@/app/loading';
import { usePathname, useRouter } from 'next/navigation';
import type { UserProfile } from '@/lib/types';
import { Timestamp } from 'firebase/firestore';

const MOCK_USER_SESSION_KEY = 'mock_user_session';

// Mock user for demonstration
const MOCK_USER: UserProfile = {
  uid: 'mock-user-id',
  displayName: 'Mock User',
  email: 'mock@example.com',
  photoURL: 'https://picsum.photos/seed/mock-user-id/100',
  following: [],
  followers: [],
  createdAt: Timestamp.now(),
};


type AuthContextType = {
  user: UserProfile | null;
  loading: boolean;
  login: () => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  login: () => {},
  logout: () => {},
});

const AUTH_PAGES = ['/auth/login', '/auth/register'];
const PROTECTED_PAGES = ['/dashboard'];

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    setLoading(true);
    try {
      const session = localStorage.getItem(MOCK_USER_SESSION_KEY);
      if (session) {
        setUser(JSON.parse(session));
      } else {
        setUser(null);
      }
    } catch (error) {
      console.error('Could not parse user session', error);
      setUser(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (loading) return;

    const userIsLoggedIn = !!user;
    const isAuthPage = AUTH_PAGES.includes(pathname);
    const isProtectedPage = PROTECTED_PAGES.includes(pathname);

    if (userIsLoggedIn && isAuthPage) {
      router.push('/dashboard');
    } else if (!userIsLoggedIn && isProtectedPage) {
      router.push('/auth/login');
    }
  }, [user, loading, pathname, router]);


  const login = () => {
    setLoading(true);
    localStorage.setItem(MOCK_USER_SESSION_KEY, JSON.stringify(MOCK_USER));
    setUser(MOCK_USER);
    setLoading(false);
    router.push('/dashboard');
  };

  const logout = () => {
    setLoading(true);
    localStorage.removeItem(MOCK_USER_SESSION_KEY);
    setUser(null);
    setLoading(false);
    router.push('/');
  };

  if (loading) {
    return <Loading />;
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
