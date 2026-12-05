import {FormEvent, useEffect, useRef, useState} from 'react';
import {
  Activity,
  Captions,
  MessageSquare,
  Mic,
  MicOff,
  PhoneOff,
  Send,
  ShieldCheck,
  Video,
  VideoOff,
  X,
} from 'lucide-react';
import {BiometricReading, Provider} from '../types/harmonia';

interface VideoCallModalProps {
  provider: Provider | null;
  latestBiometrics: BiometricReading[];
  onClose: () => void;
}

export function VideoCallModal({
  provider,
  latestBiometrics,
  onClose,
}: VideoCallModalProps) {
  const [micOn, setMicOn] = useState(true);
  const [cameraOn, setCameraOn] = useState(false);
  const [captionsOn, setCaptionsOn] = useState(true);
  const [sidePanel, setSidePanel] = useState<'none' | 'chat' | 'biometrics'>('biometrics');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [inCallMessages, setInCallMessages] = useState<
    {id: string; sender: string; text: string}[]
  >([
    {
      id: 'vc-1',
      sender: provider?.name || 'Clinician',
      text: 'Hello Elena, I can hear you clearly. Whenever you are ready, let us walk through your morning blood sugar logs.',
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!provider) return;
    setElapsedSec(0);
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [provider]);

  useEffect(() => {
    let active = true;
    const stopStream = () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    };

    if (provider && cameraOn && navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({video: true, audio: false})
        .then((stream) => {
          if (!active) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        })
        .catch(() => {
          setCameraOn(false);
        });
    } else {
      stopStream();
    }

    return () => {
      active = false;
      stopStream();
    };
  }, [provider, cameraOn]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && provider) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [provider, onClose]);

  if (!provider) return null;

  const mins = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const secs = String(elapsedSec % 60).padStart(2, '0');

  const handleSendInCallChat = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    setInCallMessages((prev) => [
      ...prev,
      {id: `vc-${Date.now()}`, sender: 'You', text: trimmed},
    ]);
    setChatInput('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1E1217]/96 text-white flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-labelledby="video-room-title"
    >
      {/* Top Bar */}
      <header className="h-16 px-4 sm:px-6 border-b border-white/10 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <ShieldCheck className="w-5 h-5 text-[#F6C4B0] shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <h2 id="video-room-title" className="text-sm sm:text-base font-semibold truncate">
              Video Consultation · {provider.name}
            </h2>
            <p className="text-xs text-[#D4C2C9] truncate">
              {provider.specialty} · Languages: {provider.languages.join(', ')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <span className="font-mono-data text-sm text-[#F4EDE6] tabular-nums">
            {mins}:{secs}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Leave video room"
            className="p-2 text-[#D4C2C9] hover:text-white rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Stage + Optional Side Panel */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-4 p-4 sm:p-6">
        {/* Video Stage */}
        <div className="flex-1 relative bg-[#2B1A21] border border-white/10 rounded-2xl overflow-hidden flex items-center justify-center min-h-[300px]">
          <img
            src={provider.avatarUrl}
            alt={`${provider.name} on video call`}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-95"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1E1217]/85 via-transparent to-transparent" />

          {/* Clinician Nameplate */}
          <div className="absolute top-4 left-4 bg-[#1E1217]/75 backdrop-blur-sm border border-white/15 px-3.5 py-2 rounded-lg">
            <p className="text-xs font-semibold text-white">{provider.name}</p>
            <p className="text-[11px] text-[#D4C2C9]">{provider.credentials}</p>
          </div>

          {/* Patient Picture-in-Picture */}
          <div className="absolute top-4 right-4 w-32 sm:w-44 aspect-[4/3] bg-[#1E1217] border border-white/20 rounded-xl overflow-hidden flex items-center justify-center shadow-lg">
            {cameraOn ? (
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className="w-full h-full object-cover scale-x-[-1]"
              />
            ) : (
              <div className="text-center p-2">
                <div className="w-10 h-10 rounded-full bg-[#6E2B42] text-white text-xs font-semibold flex items-center justify-center mx-auto">
                  EM
                </div>
                <p className="text-[11px] text-[#F4EDE6] mt-1.5">Camera off</p>
              </div>
            )}
          </div>

          {/* Accessible Live Captions Strip */}
          {captionsOn && (
            <div
              aria-live="polite"
              className="absolute bottom-4 inset-x-4 sm:inset-x-10 bg-[#1E1217]/85 backdrop-blur-sm border border-white/15 rounded-xl px-4 py-3 text-center"
            >
              <p className="text-xs text-[#F6C4B0] font-medium mb-0.5">
                Live Captions ({provider.languages[0]})
              </p>
              <p className="text-sm text-white">
                {provider.name}: “Your fasting glucose averaged 111 mg/dL this week—let’s keep your
                current evening walk and meal pairing.”
              </p>
            </div>
          )}
        </div>

        {/* Side Drawer: Biometric Context or In-Call Chat */}
        {sidePanel !== 'none' && (
          <aside className="w-full lg:w-88 bg-[#2B1A21] border border-white/10 rounded-2xl flex flex-col overflow-hidden shrink-0">
            <div className="p-3 border-b border-white/10 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSidePanel('biometrics')}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  sidePanel === 'biometrics'
                    ? 'bg-[#6E2B42] text-white'
                    : 'text-[#D4C2C9] hover:text-white'
                }`}
              >
                Shared Biometrics
              </button>
              <button
                type="button"
                onClick={() => setSidePanel('chat')}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  sidePanel === 'chat'
                    ? 'bg-[#6E2B42] text-white'
                    : 'text-[#D4C2C9] hover:text-white'
                }`}
              >
                In-Call Chat
              </button>
            </div>

            {sidePanel === 'biometrics' ? (
              <div className="p-4 space-y-3 overflow-y-auto flex-1">
                <p className="text-xs text-[#D4C2C9]">
                  Recent readings visible to {provider.name} during this consultation:
                </p>
                {latestBiometrics.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="p-3 bg-[#1E1217]/60 border border-white/10 rounded-xl text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white">
                        {item.category === 'glucose'
                          ? `${item.glucoseMgDl} mg/dL`
                          : item.category === 'blood_pressure'
                            ? `${item.systolic}/${item.diastolic} mmHg`
                            : item.category === 'a1c'
                              ? `A1C ${item.a1cPercent}%`
                              : item.moodLabel}
                      </span>
                      <span className="text-[#F6C4B0]">{item.status}</span>
                    </div>
                    <p className="text-[#D4C2C9] tabular-nums">
                      {item.dateLabel} · {item.timeLabel}
                      {item.glucoseTiming ? ` · ${item.glucoseTiming}` : ''}
                    </p>
                    <p className="text-[#F4EDE6]">{item.note}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex-1 flex flex-col min-h-[240px]">
                <div className="flex-1 p-4 space-y-3 overflow-y-auto">
                  {inCallMessages.map((msg) => (
                    <div key={msg.id} className="text-xs space-y-1">
                      <p className="font-semibold text-[#F6C4B0]">{msg.sender}</p>
                      <p className="text-[#FFFFFF] bg-[#1E1217]/60 border border-white/10 rounded-lg p-2.5">
                        {msg.text}
                      </p>
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={handleSendInCallChat}
                  className="p-3 border-t border-white/10 flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Type a note..."
                    aria-label="Send in-call chat message"
                    className="flex-1 px-3 py-2 text-xs bg-[#1E1217] border border-white/15 rounded-lg text-white focus:outline-none focus:border-[#F6C4B0]"
                  />
                  <button
                    type="submit"
                    aria-label="Send message"
                    className="p-2 bg-[#6E2B42] hover:bg-[#562033] rounded-lg cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Bottom Controls Dock */}
      <footer className="px-4 sm:px-6 py-4 border-t border-white/10 flex flex-wrap items-center justify-center gap-3 shrink-0">
        <button
          type="button"
          onClick={() => setMicOn((prev) => !prev)}
          className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
            micOn
              ? 'bg-[#3B242D] border-white/15 text-white hover:bg-[#4D303B]'
              : 'bg-[#B91C1C] border-[#B91C1C] text-white'
          }`}
        >
          {micOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
          {micOn ? 'Mute' : 'Unmute'}
        </button>

        <button
          type="button"
          onClick={() => setCameraOn((prev) => !prev)}
          className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
            cameraOn
              ? 'bg-[#6E2B42] border-[#6E2B42] text-white'
              : 'bg-[#3B242D] border-white/15 text-white hover:bg-[#4D303B]'
          }`}
        >
          {cameraOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
          {cameraOn ? 'Camera On' : 'Turn Camera On'}
        </button>

        <button
          type="button"
          onClick={() => setCaptionsOn((prev) => !prev)}
          className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
            captionsOn
              ? 'bg-[#6E2B42] border-[#6E2B42] text-white'
              : 'bg-[#3B242D] border-white/15 text-white hover:bg-[#4D303B]'
          }`}
        >
          <Captions className="w-4 h-4" />
          {captionsOn ? 'Captions On' : 'Captions Off'}
        </button>

        <button
          type="button"
          onClick={() =>
            setSidePanel((prev) => (prev === 'biometrics' ? 'none' : 'biometrics'))
          }
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold bg-[#3B242D] border border-white/15 text-white hover:bg-[#4D303B] cursor-pointer"
        >
          <Activity className="w-4 h-4 text-[#F6C4B0]" />
          Biometrics
        </button>

        <button
          type="button"
          onClick={() => setSidePanel((prev) => (prev === 'chat' ? 'none' : 'chat'))}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold bg-[#3B242D] border border-white/15 text-white hover:bg-[#4D303B] cursor-pointer"
        >
          <MessageSquare className="w-4 h-4 text-[#F6C4B0]" />
          Chat
        </button>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold bg-[#DC2626] hover:bg-[#B91C1C] text-white transition-colors cursor-pointer"
        >
          <PhoneOff className="w-4 h-4" />
          End Visit
        </button>
      </footer>
    </div>
  );
}
