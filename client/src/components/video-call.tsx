import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Video, X, Loader2, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface VideoCallProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  otherUserId: string;
  otherUserName?: string;
}

// VideoCall — opens a Jitsi Meet room in an iframe modal.
// The server picks a deterministic room name from both user IDs + a 5-min
// time bucket, so both parties end up in the same room without coordination.
//
// To swap to a HIPAA-compliant provider (Twilio/Daily/LiveKit):
//   1. Replace the iframe with the vendor SDK's joinRoom call
//   2. Update /api/video/rooms to return that provider's access token
// Everything else (the modal, the button, the auth flow) stays the same.
export default function VideoCall({
  open,
  onOpenChange,
  otherUserId,
  otherUserName,
}: VideoCallProps) {
  const [roomUrl, setRoomUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (!open) {
      // Reset state when modal closes
      setRoomUrl(null);
      setError(null);
      setLoading(false);
      return;
    }
    // Auto-start the call when modal opens
    setLoading(true);
    setError(null);
    fetch("/api/video/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ otherUserId }),
    })
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.message || `Request failed (${res.status})`);
        }
        return res.json();
      })
      .then((data) => setRoomUrl(data.roomUrl))
      .catch((e) => {
        const msg = e instanceof Error ? e.message : "Failed to start call";
        setError(msg);
        toast({
          title: "Couldn't start video call",
          description: msg,
          variant: "destructive",
        });
      })
      .finally(() => setLoading(false));
  }, [open, otherUserId, toast]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl w-[95vw] h-[85vh] p-0 overflow-hidden">
        <DialogHeader className="flex flex-row items-center justify-between px-4 py-3 border-b bg-white">
          <div className="flex items-center gap-2">
            <Video className="w-5 h-5 text-vitality" />
            <div>
              <DialogTitle>
                Video call{otherUserName ? ` with ${otherUserName}` : ""}
              </DialogTitle>
              <DialogDescription className="text-xs">
                Powered by Jitsi Meet. Both parties join the same room URL.
              </DialogDescription>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="text-warm-brown"
          >
            <X className="w-4 h-4 mr-1" />
            Close
          </Button>
        </DialogHeader>

        <div className="flex-1 bg-gray-900 relative">
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center text-white">
              <Loader2 className="w-8 h-8 animate-spin mr-2" />
              Setting up video call...
            </div>
          )}
          {error && (
            <div className="absolute inset-0 flex items-center justify-center text-white">
              <div className="text-center">
                <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-2" />
                <p className="font-medium">{error}</p>
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-4"
                  onClick={() => onOpenChange(false)}
                >
                  Close
                </Button>
              </div>
            </div>
          )}
          {roomUrl && (
            <iframe
              src={roomUrl}
              title="Video call"
              style={{ width: "100%", height: "100%", border: "none" }}
              allow="camera; microphone; fullscreen; display-capture; autoplay"
              referrerPolicy="no-referrer"
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
