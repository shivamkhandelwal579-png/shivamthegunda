'use client';

import { ArrowRight, Feather } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, Suspense } from 'react';
import { getFeedThoughts } from '@/app/actions';
import { useAuth } from '@/app/auth-provider';
import Loading from '@/app/loading';
import { ThoughtCard } from '@/components/thought-card';
import { ThoughtForm } from '@/components/thought-form';
import { Button } from '@/components/ui/button';
import { type Thought } from '@/lib/types';

export default function Home() {
  const { user, loading } = useAuth();
  const [thoughts, setThoughts] = useState<Thought[]>([]);
  const [feedLoading, setFeedLoading] = useState(true);

  useEffect(() => {
    if (user) {
      setFeedLoading(true);
      getFeedThoughts(user.uid)
        .then(setThoughts)
        .finally(() => setFeedLoading(false));
    }
  }, [user]);
  
  const handleNewThought = (newThought: Thought) => {
    setThoughts(prevThoughts => [newThought, ...prevThoughts]);
  };


  if (loading) {
    return <Loading />;
  }

  if (!user) {
    return (
      <div className="container mx-auto flex flex-col items-center justify-center h-[calc(100vh-80px)] text-center px-4">
        <h1 className="text-5xl md:text-7xl font-headline text-primary mb-4 animate-fade-in-down">
          Welcome to Echo Chamber
        </h1>
        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-8 animate-fade-in-up">
          A place to share your fleeting thoughts, connect with inspiring minds, and see what resonates.
        </p>
        <div className="flex gap-4 animate-fade-in">
          <Button asChild size="lg">
            <Link href="/auth/register">Get Started <ArrowRight className="ml-2" /></Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/auth/login">Sign In</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <Suspense fallback={<Loading />}>
      <div className="container mx-auto max-w-2xl py-8 px-4">
        <ThoughtForm onThoughtPosted={handleNewThought} />
        <div className="mt-8">
          {feedLoading ? (
             <Loading />
          ) : thoughts.length > 0 ? (
            <div className="space-y-6">
              {thoughts.map((thought) => (
                <ThoughtCard key={thought.id} thought={thought} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16 px-6 bg-card rounded-lg shadow-sm">
              <Feather className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-semibold font-headline">Your feed is quiet</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Follow some people to see their thoughts here.
              </p>
            </div>
          )}
        </div>
      </div>
    </Suspense>
  );
}
