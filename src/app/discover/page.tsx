import { getAllThoughts } from '@/app/actions';
import { ThoughtCard } from '@/components/thought-card';
import { Feather } from 'lucide-react';

export default async function DiscoverPage() {
  const thoughts = await getAllThoughts();

  return (
    <div className="container mx-auto max-w-2xl py-8 px-4">
       <h1 className="text-3xl font-headline font-bold mb-6">Discover</h1>
       {thoughts.length > 0 ? (
        <div className="space-y-6">
          {thoughts.map((thought) => (
            <ThoughtCard key={thought.id} thought={thought} />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 px-6 bg-card rounded-lg shadow-sm">
          <Feather className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-4 text-lg font-semibold font-headline">It's quiet out there</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            No thoughts have been posted yet. Be the first!
          </p>
        </div>
      )}
    </div>
  );
}
