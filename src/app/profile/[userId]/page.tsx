import { getUserProfile, getUserThoughts, getLikedThoughts } from '@/app/actions';
import { FollowButton } from '@/components/follow-button';
import { ThoughtCard } from '@/components/thought-card';
import { UserAvatar } from '@/components/user-avatar';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { notFound } from 'next/navigation';

export default async function ProfilePage({ params }: { params: { userId: string } }) {
  const [profile, thoughts, likedThoughts] = await Promise.all([
    getUserProfile(params.userId),
    getUserThoughts(params.userId),
    getLikedThoughts(params.userId),
  ]);

  if (!profile) {
    notFound();
  }

  return (
    <div className="container max-w-4xl mx-auto py-8 px-4">
      <Card className="mb-8">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-6">
            <UserAvatar user={profile} className="h-24 w-24 text-4xl" />
            <div className="flex-grow text-center sm:text-left">
              <h1 className="text-3xl font-bold font-headline">{profile.displayName}</h1>
              <p className="text-muted-foreground">{profile.email}</p>
              <div className="flex justify-center sm:justify-start space-x-4 mt-4">
                <div className="text-center">
                  <p className="font-bold text-lg">{profile.followers.length}</p>
                  <p className="text-sm text-muted-foreground">Followers</p>
                </div>
                <div className="text-center">
                  <p className="font-bold text-lg">{profile.following.length}</p>
                  <p className="text-sm text-muted-foreground">Following</p>
                </div>
              </div>
            </div>
            <div className="flex-shrink-0">
              <FollowButton targetUserId={params.userId} followers={profile.followers} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="thoughts" className="w-full">
        <TabsList>
          <TabsTrigger value="thoughts">Thoughts</TabsTrigger>
          <TabsTrigger value="likes">Likes</TabsTrigger>
        </TabsList>
        <TabsContent value="thoughts">
          {thoughts.length > 0 ? (
            <div className="space-y-6 mt-6">
              {thoughts.map((thought) => (
                <ThoughtCard key={thought.id} thought={thought} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16 px-6 bg-card rounded-lg shadow-sm mt-6">
              <h3 className="text-lg font-semibold font-headline">No thoughts yet</h3>
              <p className="mt-1 text-sm text-muted-foreground">This user hasn't shared any thoughts.</p>
            </div>
          )}
        </TabsContent>
        <TabsContent value="likes">
          {likedThoughts.length > 0 ? (
            <div className="space-y-6 mt-6">
              {likedThoughts.map((thought) => (
                <ThoughtCard key={thought.id} thought={thought} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16 px-6 bg-card rounded-lg shadow-sm mt-6">
              <h3 className="text-lg font-semibold font-headline">No liked thoughts yet</h3>
              <p className="mt-1 text-sm text-muted-foreground">This user hasn't liked any thoughts.</p>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
