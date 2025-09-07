'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import Loading from '@/app/loading';
import { usePathname, useRouter } from 'next/navigation';
import type { UserProfile } from '@/lib/types';
import { getUserProfile } from './actions';

const MOCK_USER_ID_KEY = 'mock_user_id';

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
    const checkUser = async () => {
      setLoading(true);
      try {
        const userId = localStorage.getItem(MOCK_USER_ID_KEY);
        if (userId) {
          const userProfile = await getUserProfile(userId);
          setUser(userProfile);
        } else {
          setUser(null);
        }
      } catch (error) {
        console.error('Could not fetch user session', error);
        setUser(null);
      }
      setLoading(false);
    };
    checkUser();
  }, []);

  useEffect(() => {
    if (loading) return;

    const userIsLoggedIn = !!user;
    const isAuthPage = AUTH_PAGES.includes(pathname);
    const isProtectedPage = PROTECTED_PAGES.some(p => pathname.startsWith(p));
    
    if (userIsLoggedIn && isAuthPage) {
      router.push('/dashboard');
    } else if (!userIsLoggedIn && isProtectedPage) {
      router.push('/auth/login');
    }
  }, [user, loading, pathname, router]);

  const login = async () => {
    setLoading(true);
    const userId = 'mock-user-id'; // In a real app, this would come from the auth provider
    localStorage.setItem(MOCK_USER_ID_KEY, userId);
    const userProfile = await getUserProfile(userId);
    setUser(userProfile);
    setLoading(false);
  };

  const logout = () => {
    setLoading(true);
    localStorage.removeItem(MOCK_USER_ID_KEY);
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
