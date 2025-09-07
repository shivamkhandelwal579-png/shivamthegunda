'use client';

import { postThought } from '@/app/actions';
import { useAuth } from '@/app/auth-provider';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { type Thought } from '@/lib/types';
import { Paperclip } from 'lucide-react';
import { useRef, useState, useTransition } from 'react';
import { UserAvatar } from './user-avatar';

const MAX_CHARACTERS = 1000;

export function ThoughtForm({ onThoughtPosted }: { onThoughtPosted: (thought: Thought) => void }) {
  const { user } = useAuth();
  const [isPending, startTransition] = useTransition();
  const [content, setContent] = useState('');
  const formRef = useRef<HTMLFormElement>(null);
  const { toast } = useToast();

  const handleSubmit = async (formData: FormData) => {
    startTransition(async () => {
      const result = await postThought(formData);
      if (result) {
        onThoughtPosted(result);
        setContent('');
        formRef.current?.reset();
        toast({
          title: 'Success!',
          description: 'Your thought has been shared.',
        });
      } else {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Failed to post your thought. Please try again.',
        });
      }
    });
  };

  if (!user) return null;

  return (
    <Card>
      <CardContent className="p-4">
        <form action={handleSubmit} ref={formRef} className="space-y-4">
          <div className="flex space-x-4">
            <UserAvatar user={user} />
            <div className="w-full">
              <Textarea
                name="content"
                placeholder="What's on your mind?"
                className="w-full border-none focus-visible:ring-0 shadow-none p-0 text-lg"
                rows={3}
                maxLength={MAX_CHARACTERS}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                required
              />
               <input type="hidden" name="authorId" value={user.uid} />
            </div>
          </div>
          <div className="flex justify-between items-center">
             <div className="text-sm text-muted-foreground">
              {MAX_CHARACTERS - content.length} characters remaining
            </div>
            <Button type="submit" disabled={isPending || content.length === 0}>
              {isPending ? 'Posting...' : 'Post'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
