import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Navigation from "@/components/navigation";
import {
  Heart,
  Calendar,
  MessageSquare,
  Users,
  Activity,
  ArrowRight,
  Search,
  TrendingUp,
} from "lucide-react";
import { Link } from "wouter";
import CareTeam from "@/components/care-team";

export default function Home() {
  const { user } = useAuth();

  const { data: recentMessages } = useQuery({
    queryKey: ["/api/messages"],
    enabled: !!user,
  });

  const { data: upcomingAppointments } = useQuery({
    queryKey: ["/api/appointments"],
    enabled: !!user,
  });

  if (!user?.isOnboarded) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-cream via-soft-yellow to-warm-orange-light">
        <Navigation />
        <div className="max-w-4xl mx-auto px-4 py-20">
          <Card className="bg-white rounded-3xl shadow-warm-lg border border-black/[0.04] text-center overflow-hidden">
            <div className="bg-sunset-gradient p-10">
              <div className="w-16 h-16 bg-white/20 backdrop-blur rounded-2xl flex items-center justify-center mx-auto">
                <Heart className="text-white w-8 h-8" />
              </div>
            </div>
            <CardContent className="p-12">
              <h1 className="text-3xl font-bold text-warm-brown mb-3 tracking-tight">
                Welcome to Harmonia
              </h1>
              <p className="text-[15px] text-warm-brown/70 mb-8 max-w-lg mx-auto leading-relaxed">
                Let&apos;s complete your profile so we can connect you with culturally competent providers.
              </p>
              <Link href="/onboarding">
                <Button className="bg-golden-gradient hover:opacity-95 text-white px-7 py-3 rounded-full font-semibold shadow-warm btn-press">
                  Complete Your Profile
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-cream via-soft-yellow to-warm-orange-light">
      <Navigation />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Greeting — quiet, not a billboard */}
        <div className="mb-12">
          <h1 className="text-[28px] font-bold text-warm-brown tracking-tight">
            Hi, {user?.firstName || "friend"}.
          </h1>
          <p className="text-[15px] text-warm-brown/60 mt-1">
            Here&apos;s your care at a glance.
          </p>
        </div>

        {/* Your Care Team — featured */}
        {user?.role === "patient" && (
          <div className="mb-10">
            <CareTeam />
          </div>
        )}

        {/* Quick Actions — single clean row */}
        <div className="grid sm:grid-cols-3 gap-3 mb-10">
          <Link href="/providers">
            <Card className="bg-white rounded-2xl shadow-soft hover-card border border-black/[0.04] cursor-pointer">
              <CardContent className="p-5 flex items-center gap-4">
                <div className="w-10 h-10 bg-golden-gradient rounded-xl flex items-center justify-center shadow-warm flex-shrink-0">
                  <Search className="text-white w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-warm-brown text-[14px]">Find a provider</div>
                  <div className="text-[12px] text-warm-brown/60">Browse by specialty, language, or culture</div>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link href="/health-journal">
            <Card className="bg-white rounded-2xl shadow-soft hover-card border border-black/[0.04] cursor-pointer">
              <CardContent className="p-5 flex items-center gap-4">
                <div className="w-10 h-10 bg-vitality rounded-xl flex items-center justify-center shadow-warm flex-shrink-0">
                  <Heart className="text-white w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-warm-brown text-[14px]">Log a reading</div>
                  <div className="text-[12px] text-warm-brown/60">Track BP, glucose, mood, and more</div>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link href="/messages">
            <Card className="bg-white rounded-2xl shadow-soft hover-card border border-black/[0.04] cursor-pointer">
              <CardContent className="p-5 flex items-center gap-4">
                <div className="w-10 h-10 bg-warm-orange rounded-xl flex items-center justify-center shadow-warm flex-shrink-0">
                  <MessageSquare className="text-white w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-warm-brown text-[14px]">Messages</div>
                  <div className="text-[12px] text-warm-brown/60">Reach your care team</div>
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>

        {/* Upcoming + Wellness */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Upcoming appointments — wider */}
          <div className="lg:col-span-2">
            <Card className="bg-white rounded-2xl shadow-soft border border-black/[0.04] overflow-hidden">
              <div className="px-6 py-4 flex items-center justify-between border-b border-cream/60">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-golden" />
                  <h2 className="font-semibold text-warm-brown text-[14px]">Upcoming</h2>
                </div>
                <Link href="/appointments">
                  <a className="text-[12px] text-warm-brown/60 hover:text-golden transition-colors">
                    See all
                  </a>
                </Link>
              </div>
              <CardContent className="p-3">
                {upcomingAppointments?.slice(0, 3).map((appointment: any) => (
                  <div
                    key={appointment.id}
                    className="flex items-center gap-4 p-3 rounded-xl hover:bg-cream/40 transition-colors"
                  >
                    <div className="w-11 h-11 bg-golden-gradient rounded-xl flex items-center justify-center flex-shrink-0 shadow-warm">
                      <Calendar className="text-white w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-warm-brown text-[14px] truncate">
                        Dr. {appointment.provider?.user?.lastName}
                      </div>
                      <div className="text-[12px] text-warm-brown/60">
                        {new Date(appointment.appointmentDate).toLocaleDateString(undefined, {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                        })}{" "}
                        ·{" "}
                        {new Date(appointment.appointmentDate).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </div>
                    <span
                      className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                        appointment.status === "confirmed"
                          ? "bg-vitality/15 text-vitality"
                          : "bg-accent-yellow/20 text-warm-brown"
                      }`}
                    >
                      {appointment.status}
                    </span>
                  </div>
                )) || (
                  <div className="text-center py-10 px-4">
                    <div className="w-12 h-12 bg-cream rounded-2xl flex items-center justify-center mx-auto mb-3">
                      <Calendar className="w-6 h-6 text-warm-brown/40" />
                    </div>
                    <p className="text-[14px] text-warm-brown/60 mb-4">
                      No appointments scheduled.
                    </p>
                    <Link href="/providers">
                      <Button className="bg-golden-gradient hover:opacity-95 text-white rounded-full text-[13px] font-semibold shadow-warm btn-press">
                        Book your first visit
                      </Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Wellness sidebar — single column, narrower */}
          <div>
            <Card className="bg-sunset-gradient rounded-2xl shadow-warm-lg border-0 overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/15 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
              <CardContent className="relative p-6 text-white">
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp className="w-4 h-4 text-white/80" />
                  <span className="text-[11px] font-bold tracking-[0.15em] uppercase text-white/80">
                    Wellness
                  </span>
                </div>
                <h3 className="text-[17px] font-bold leading-snug mb-4 tracking-tight">
                  Healing is whole-person care.
                </h3>
                <p className="text-[13px] text-white/85 leading-relaxed">
                  Honor your heritage, family history, and traditions — they&apos;re part of your health story.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Recent messages — quiet, optional */}
        {recentMessages && recentMessages.length > 0 && (
          <div className="mt-6">
            <Card className="bg-white rounded-2xl shadow-soft border border-black/[0.04] overflow-hidden">
              <div className="px-6 py-4 flex items-center justify-between border-b border-cream/60">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-golden" />
                  <h2 className="font-semibold text-warm-brown text-[14px]">Recent messages</h2>
                </div>
                <Link href="/messages">
                  <a className="text-[12px] text-warm-brown/60 hover:text-golden transition-colors">
                    See all
                  </a>
                </Link>
              </div>
              <CardContent className="p-3">
                <div className="grid sm:grid-cols-2 gap-2">
                  {recentMessages.slice(0, 4).map((message: any) => (
                    <div
                      key={message.id}
                      className="flex items-start gap-3 p-3 rounded-xl hover:bg-cream/40 transition-colors"
                    >
                      <div className="w-9 h-9 bg-golden-gradient rounded-full flex items-center justify-center flex-shrink-0">
                        <span className="text-white text-[12px] font-semibold">
                          {message.sender?.firstName?.[0] || "?"}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-warm-brown text-[13px] truncate">
                          {message.sender?.firstName} {message.sender?.lastName}
                        </div>
                        <div className="text-[12px] text-warm-brown/60 truncate">
                          {message.content}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
