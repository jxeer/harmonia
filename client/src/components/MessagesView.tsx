import {FormEvent, useMemo, useState} from 'react';
import {Activity, Lock, Search, Send, Video} from 'lucide-react';
import {BiometricReading, Conversation, Provider} from '../types/harmonia';

interface MessagesViewProps {
  conversations: Conversation[];
  activeConversationId: string;
  onSelectConversation: (conversationId: string) => void;
  providers: Provider[];
  latestBiometric?: BiometricReading;
  onSendMessage: (
    conversationId: string,
    text: string,
    attachReading?: BiometricReading
  ) => void;
  onStartVideoCall: (provider: Provider) => void;
}

export function MessagesView({
  conversations,
  activeConversationId,
  onSelectConversation,
  providers,
  latestBiometric,
  onSendMessage,
  onStartVideoCall,
}: MessagesViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [draft, setDraft] = useState('');
  const [attachLatest, setAttachLatest] = useState(false);

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.providerName.toLowerCase().includes(q) ||
        c.providerSpecialty.toLowerCase().includes(q)
    );
  }, [conversations, searchQuery]);

  const activeConv =
    conversations.find((c) => c.id === activeConversationId) || conversations[0];

  const activeProvider = providers.find((p) => p.id === activeConv?.providerId);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!activeConv) return;
    const trimmed = draft.trim();
    if (!trimmed && !attachLatest) return;
    onSendMessage(
      activeConv.id,
      trimmed || 'Sharing my latest biometric reading for review.',
      attachLatest ? latestBiometric : undefined
    );
    setDraft('');
    setAttachLatest(false);
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFCF9] border border-[#E4D9CF] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[560px]">
        {/* Left Conversations Sidebar */}
        <aside
          aria-label="Provider conversations"
          className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#E4D9CF] flex flex-col"
        >
          <div className="p-4 border-b border-[#E4D9CF]">
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#5C5053] absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search conversations..."
                aria-label="Search conversations"
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#F4EDE6] border border-[#E4D9CF] rounded-lg focus:outline-none focus:border-[#6E2B42]"
              />
            </div>
          </div>

          <div className="divide-y divide-[#EFE7DF] flex-1 overflow-y-auto">
            {filteredConversations.map((conv) => {
              const lastMsg = conv.messages[conv.messages.length - 1];
              const isSelected = activeConv?.id === conv.id;
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => onSelectConversation(conv.id)}
                  className={`w-full p-4 flex items-start gap-3 text-left transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#F4E7EB]/80' : 'hover:bg-[#F4EDE6]'
                  }`}
                >
                  <img
                    src={conv.providerAvatar}
                    alt={conv.providerName}
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 rounded-lg object-cover border border-[#E4D9CF] shrink-0 bg-[#ECE2D7]"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#1F181A] truncate">
                        {conv.providerName}
                      </p>
                      <span className="text-xs text-[#5C5053] tabular-nums shrink-0">
                        {conv.lastUpdated}
                      </span>
                    </div>
                    <p className="text-xs text-[#562033] truncate">{conv.providerSpecialty}</p>
                    <p className="text-xs text-[#5C5053] mt-1 line-clamp-1">
                      {lastMsg ? `${lastMsg.sender === 'patient' ? 'You: ' : ''}${lastMsg.text}` : ''}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Active Message Thread */}
        <div className="lg:col-span-8 flex flex-col">
          {activeConv ? (
            <>
              {/* Thread Header */}
              <div className="px-5 py-4 border-b border-[#E4D9CF] flex flex-wrap items-center justify-between gap-3 bg-[#F4EDE6]">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={activeConv.providerAvatar}
                    alt={activeConv.providerName}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-lg object-cover border border-[#E4D9CF] bg-[#ECE2D7]"
                  />
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-[#1F181A] truncate">
                      {activeConv.providerName}
                    </h2>
                    <p className="text-xs text-[#5C5053] truncate">
                      {activeConv.providerSpecialty} · Speaks {activeConv.languages.join(', ')}
                    </p>
                  </div>
                </div>

                {activeProvider && (
                  <button
                    type="button"
                    onClick={() => onStartVideoCall(activeProvider)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-semibold text-white bg-[#6E2B42] hover:bg-[#562033] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Video className="w-3.5 h-3.5" aria-hidden="true" />
                    Start Video Call
                  </button>
                )}
              </div>

              {/* Message Feed */}
              <div className="flex-1 p-5 space-y-4 overflow-y-auto bg-[#FFFCF9] max-h-[390px]">
                {activeConv.messages.map((msg) => {
                  const isPatient = msg.sender === 'patient';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isPatient ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[85%] sm:max-w-[75%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                          isPatient
                            ? 'bg-[#6E2B42] text-white'
                            : 'bg-[#ECE2D7] text-[#1F181A] border border-[#E4D9CF]'
                        }`}
                      >
                        <p>{msg.text}</p>
                        {msg.attachedBiometric && (
                          <div
                            className={`mt-2.5 p-3 rounded-lg text-xs border ${
                              isPatient
                                ? 'bg-[#FFFCF9]/10 border-white/25 text-white'
                                : 'bg-[#FFFCF9] border-[#E4D9CF] text-[#1F181A]'
                            }`}
                          >
                            <p className="font-semibold">
                              {msg.attachedBiometric.label}:{' '}
                              <span className="font-mono-data tabular-nums">
                                {msg.attachedBiometric.value}
                              </span>
                            </p>
                            <p className="opacity-90 mt-0.5">
                              Status: {msg.attachedBiometric.status}
                              {msg.attachedBiometric.note ? ` · ${msg.attachedBiometric.note}` : ''}
                            </p>
                          </div>
                        )}
                      </div>
                      <span className="text-[11px] text-[#5C5053] mt-1 px-1 tabular-nums">
                        {msg.senderName} · {msg.timestamp}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Composer */}
              <form
                onSubmit={handleSubmit}
                className="p-4 border-t border-[#E4D9CF] bg-[#F4EDE6] space-y-3"
              >
                {latestBiometric && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setAttachLatest((prev) => !prev)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                        attachLatest
                          ? 'bg-[#F4E7EB] text-[#562033] border-[#6E2B42]'
                          : 'bg-[#FFFCF9] text-[#5C5053] border-[#E4D9CF] hover:text-[#1F181A]'
                      }`}
                    >
                      <Activity className="w-3.5 h-3.5" aria-hidden="true" />
                      {attachLatest
                        ? 'Attached: Latest Biometric Reading'
                        : `Attach Latest Reading (${
                            latestBiometric.category === 'glucose'
                              ? `${latestBiometric.glucoseMgDl} mg/dL`
                              : latestBiometric.category === 'blood_pressure'
                                ? `${latestBiometric.systolic}/${latestBiometric.diastolic} mmHg`
                                : latestBiometric.dateLabel
                          })`}
                    </button>
                    <span className="inline-flex items-center gap-1 text-xs text-[#5C5053]">
                      <Lock className="w-3 h-3 text-[#6E2B42]" aria-hidden="true" />
                      Encrypted message
                    </span>
                  </div>
                )}

                <div className="flex items-center gap-2.5">
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={`Message ${activeConv.providerName}...`}
                    aria-label={`Write a message to ${activeConv.providerName}`}
                    className="flex-1 px-4 py-2.5 min-h-[44px] text-sm bg-[#FFFCF9] border border-[#E4D9CF] rounded-lg focus:outline-none focus:border-[#6E2B42]"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#6E2B42] hover:bg-[#562033] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                    Send
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-8 text-sm text-[#5C5053]">
              Select a conversation to begin messaging.
            </div>
          )}
        </div>
      </div>

      {/* Secure Communication Guidelines */}
      <section className="bg-[#ECE2D7] border border-[#E4D9CF] rounded-xl p-5 grid grid-cols-1 md:grid-cols-3 gap-5 text-sm">
        <div>
          <h3 className="font-semibold text-[#1F181A]">Response Expectations</h3>
          <p className="text-xs text-[#5C5053] mt-1 leading-relaxed">
            Clinicians typically reply within 24 hours on business days. For urgent symptoms, call
            your local emergency number.
          </p>
        </div>
        <div>
          <h3 className="font-semibold text-[#1F181A]">Biometric Context Sharing</h3>
          <p className="text-xs text-[#5C5053] mt-1 leading-relaxed">
            Attach recent blood glucose or blood pressure logs directly to any message so your
            provider sees meal and timing context.
          </p>
        </div>
        <div>
          <h3 className="font-semibold text-[#1F181A]">Cultural &amp; Language Comfort</h3>
          <p className="text-xs text-[#5C5053] mt-1 leading-relaxed">
            Write in the language you share with your provider and include traditional dietary or
            fasting details anytime.
          </p>
        </div>
      </section>
    </div>
  );
}
