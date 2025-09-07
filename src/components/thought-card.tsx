'use client';

import { voteOnThought } from '@/app/actions';
import { useAuth } from '@/app/auth-provider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import type { Thought } from '@/lib/types';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { ArrowDown, ArrowUp, MessageCircle, Repeat } from 'lucide-react';
import Link from 'next/link';
import { useState, useTransition } from 'react';
import { UserAvatar } from './user-avatar';

export function ThoughtCard({ thought }: { thought: Thought }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [showFull, setShowFull] = useState(false);

  const handleVote = (vote: 'up' | 'down') => {
    if (!user) {
      toast({
        variant: 'destructive',
        title: 'Authentication required',
        description: 'You must be logged in to vote.',
      });
      return;
    }
    startTransition(async () => {
      await voteOnThought(thought.id, user.uid, vote);
    });
  };

  const userVote = user ? thought.voters[user.uid] : undefined;

  return (
    <Card>
      <CardHeader className="p-4">
        <div className="flex items-center space-x-3">
          <UserAvatar user={{ displayName: thought.authorName, photoURL: thought.authorPhotoURL } as any} />
          <div className="flex flex-col">
            <Link href={`/profile/${thought.authorId}`} className="font-semibold hover:underline font-headline">
              {thought.authorName}
            </Link>
            <span className="text-xs text-muted-foreground">
              {formatDistanceToNow(thought.createdAt.toDate(), { addSuffix: true })}
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-2">
        <p className="whitespace-pre-wrap">
          {thought.summary && !showFull ? thought.summary : thought.content}
        </p>
        {thought.summary && (
          <Button variant="link" size="sm" className="p-0 h-auto" onClick={() => setShowFull(!showFull)}>
            {showFull ? 'Show less' : 'Show more'}
          </Button>
        )}
      </CardContent>
      <CardFooter className="px-4 py-2 flex justify-start space-x-6">
        <div className="flex items-center space-x-1">
          <Button
            variant="ghost"
            size="icon"
            className={cn('h-8 w-8', userVote === 'up' && 'text-primary bg-primary/10')}
            onClick={() => handleVote('up')}
            disabled={isPending}
            aria-label="Upvote"
          >
            <ArrowUp className="h-4 w-4" />
          </Button>
          <span className="text-sm font-medium text-muted-foreground w-4 text-center">{thought.upvotes - thought.downvotes}</span>
          <Button
            variant="ghost"
            size="icon"
            className={cn('h-8 w-8', userVote === 'down' && 'text-destructive bg-destructive/10')}
            onClick={() => handleVote('down')}
            disabled={isPending}
            aria-label="Downvote"
          >
            <ArrowDown className="h-4 w-4" />
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
