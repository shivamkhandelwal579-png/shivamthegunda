'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import type { UserProfile } from '@/lib/types';
import { cn } from '@/lib/utils';
import type { User } from 'firebase/auth';

interface UserAvatarProps {
  user: User | UserProfile | null;
  className?: string;
}

export function UserAvatar({ user, className }: UserAvatarProps) {
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('');
  };

  return (
    <Avatar className={cn('bg-muted', className)}>
      <AvatarImage src={user?.photoURL || undefined} alt={user?.displayName || 'User'} data-ai-hint="profile picture" />
      <AvatarFallback>
        {user?.displayName ? getInitials(user.displayName) : 'U'}
      </AvatarFallback>
    </Avatar>
  );
}
