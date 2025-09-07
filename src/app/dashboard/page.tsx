'use client';

import { getUserThoughts } from '@/app/actions';
import { useAuth } from '@/app/auth-provider';
import Loading from '@/app/loading';
import { ThoughtCard } from '@/components/thought-card';
import { ThoughtForm } from '@/components/thought-form';
import { type Thought } from '@/lib/types';
import { Feather } from 'lucide-react';
import { useEffect, useState } from 'react';

export default function DashboardPage() {
  const { user, loading } = useAuth();
  const [thoughts, setThoughts] = useState<Thought[]>([]);
  const [thoughtsLoading, setThoughtsLoading] = useState(true);

  useEffect(() => {
    if (user) {
      setThoughtsLoading(true);
      getUserThoughts(user.uid)
        .then(setThoughts)
        .finally(() => setThoughtsLoading(false));
    }
  }, [user]);

  const handleNewThought = (newThought: Thought) => {
    setThoughts((prevThoughts) => [newThought, ...prevThoughts]);
  };

  if (loading) {
    return <Loading />;
  }

  if (!user) {
    // This should be handled by AuthProvider, but as a fallback
    return (
      <div className="container mx-auto text-center py-16">
        <p>You must be logged in to view this page.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-2xl py-8 px-4">
      <h1 className="text-3xl font-headline font-bold mb-6">Your Dashboard</h1>
      <ThoughtForm onThoughtPosted={handleNewThought} />
      <div className="mt-8">
        <h2 className="text-2xl font-headline font-bold mb-4">Your Thoughts</h2>
        {thoughtsLoading ? (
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
            <h3 className="mt-4 text-lg font-semibold font-headline">
              No thoughts yet
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Share your first thought using the form above!
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
