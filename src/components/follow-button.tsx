'use client';

import { toggleFollowUser } from '@/app/actions';
import { useAuth } from '@/app/auth-provider';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { UserCheck, UserPlus } from 'lucide-react';
import { useTransition } from 'react';

export function FollowButton({
  targetUserId,
  followers,
}: {
  targetUserId: string;
  followers: string[];
}) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  if (!user || user.uid === targetUserId) {
    return null;
  }

  const isFollowing = followers.includes(user.uid);

  const handleFollow = () => {
    if (!user) {
      toast({
        variant: 'destructive',
        title: 'Authentication required',
        description: 'You must be logged in to follow users.',
      });
      return;
    }

    startTransition(async () => {
      await toggleFollowUser(user.uid, targetUserId);
    });
  };

  return (
    <Button variant={isFollowing ? 'outline' : 'default'} onClick={handleFollow} disabled={isPending} className="w-28">
      {isFollowing ? (
        <>
          <UserCheck className="mr-2 h-4 w-4" />
          Following
        </>
      ) : (
        <>
          <UserPlus className="mr-2 h-4 w-4" />
          Follow
        </>
      )}
    </Button>
  );
}
