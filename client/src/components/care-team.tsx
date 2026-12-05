import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, MessageSquare, Video, Plus, Star } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import VideoCall from "@/components/video-call";

// "Your Care Team" — patient-facing card that lists the providers they're
// actively connected to, with quick actions to message or start a video call.
export default function CareTeam() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [videoCall, setVideoCall] = useState<{
    otherUserId: string;
    otherUserName: string;
  } | null>(null);

  const { data: connections = [], isLoading } = useQuery({
    queryKey: ["/api/connections/me"],
    queryFn: async () => {
      const res = await fetch("/api/connections/me", { credentials: "include" });
      if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`);
      return res.json();
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/connections/${id}`);
    },
    onSuccess: () => {
      toast({ title: "Disconnected" });
      queryClient.invalidateQueries({ queryKey: ["/api/connections/me"] });
    },
    onError: (e: any) => {
      toast({
        title: "Couldn't disconnect",
        description: e?.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  if (isLoading) return null;
  if (connections.length === 0) return null;

  return (
    <Card className="bg-white rounded-3xl shadow-lg border-0">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-2xl font-bold text-golden-dark flex items-center gap-2">
            <Users className="w-6 h-6" />
            Your Care Team
          </CardTitle>
          <Link href="/providers">
            <Button variant="ghost" size="sm" className="text-warm-brown hover:text-golden">
              <Plus className="w-4 h-4 mr-1" />
              Add provider
            </Button>
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {connections.map((conn: any) => {
            const provider = conn.provider;
            if (!provider?.user) return null;
            const rating = parseFloat(provider.rating || "0");
            return (
              <div
                key={conn.id}
                className="bg-cream rounded-2xl p-4 flex flex-col gap-3"
              >
                <div className="flex items-center gap-3">
                  {provider.user.profileImageUrl ? (
                    <img
                      src={provider.user.profileImageUrl}
                      alt={provider.user.firstName}
                      className="w-12 h-12 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-sunset-gradient flex items-center justify-center">
                      <span className="text-white text-sm font-bold">
                        {provider.user.firstName[0]}
                        {provider.user.lastName[0]}
                      </span>
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-golden-dark truncate">
                      Dr. {provider.user.firstName} {provider.user.lastName}
                    </p>
                    <p className="text-sm text-warm-brown truncate">{provider.specialty}</p>
                    <div className="flex items-center gap-1 mt-0.5">
                      <Star className="w-3 h-3 text-accent-yellow fill-current" />
                      <span className="text-xs text-warm-brown">
                        {rating.toFixed(1)} ({provider.reviewCount})
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(provider.culturalBackgrounds || []).slice(0, 2).map((bg: string) => (
                    <span
                      key={bg}
                      className="bg-vitality/10 text-vitality text-xs px-2 py-0.5 rounded-full"
                    >
                      {bg}
                    </span>
                  ))}
                </div>

                <div className="flex gap-2 mt-auto">
                  <Link href={`/messages?with=${provider.user.id}`}>
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 border-golden text-golden hover:bg-golden hover:text-white"
                    >
                      <MessageSquare className="w-3 h-3 mr-1" />
                      Message
                    </Button>
                  </Link>
                  <Button
                    size="sm"
                    onClick={() =>
                      setVideoCall({
                        otherUserId: provider.user.id,
                        otherUserName: `Dr. ${provider.user.firstName} ${provider.user.lastName}`,
                      })
                    }
                    className="flex-1 bg-vitality hover:bg-vitality-light text-white"
                  >
                    <Video className="w-3 h-3 mr-1" />
                    Call
                  </Button>
                </div>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => disconnectMutation.mutate(conn.id)}
                  disabled={disconnectMutation.isPending}
                  className="text-xs text-warm-brown/70 hover:text-destructive"
                >
                  Disconnect
                </Button>
              </div>
            );
          })}
        </div>
      </CardContent>

      {videoCall && (
        <VideoCall
          open={!!videoCall}
          onOpenChange={(o) => !o && setVideoCall(null)}
          otherUserId={videoCall.otherUserId}
          otherUserName={videoCall.otherUserName}
        />
      )}
    </Card>
  );
}
