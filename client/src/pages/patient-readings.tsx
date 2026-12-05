import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import Navigation from "@/components/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import {
  ArrowLeft,
  Heart,
  Droplet,
  TrendingUp,
  Calendar,
  Activity,
} from "lucide-react";
import { format } from "date-fns";

interface HealthEntry {
  id: string;
  entryDate: string;
  bloodPressureSystolic?: number;
  bloodPressureDiastolic?: number;
  bloodGlucose?: number;
  weight?: number;
  weightUnit: string;
  mood?: string;
  sleepHours?: number;
  physicalActivity?: string;
  notes?: string;
}

const moodEmoji = (mood?: string) => {
  const m: Record<string, string> = {
    excellent: "🤩",
    good: "😊",
    okay: "😐",
    poor: "😢",
    terrible: "😰",
  };
  return m[mood || ""] || "—";
};

// Provider view of a connected patient's health journal, including biometric
// trends over time. Reuses health_journal_entries (no separate biometric_readings
// table) — see PLAN.md Phase 5 rationale.
export default function PatientReadings() {
  const { user } = useAuth();
  const params = useParams<{ patientId: string }>();
  const patientId = params.patientId;
  const [activeTab, setActiveTab] = useState("trends");

  const { data: connections = [] } = useQuery({
    queryKey: ["/api/connections/me"],
    queryFn: async () => {
      const res = await fetch("/api/connections/me", { credentials: "include" });
      if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`);
      return res.json();
    },
  });

  // Find this patient in the provider's connections (we already filtered server-side,
  // so being in this list means the provider has access).
  const myPatientEntry = (connections as any[]).find(
    (c) => c.patient?.user?.id === patientId || c.patient?.id === patientId
  );
  const patient = myPatientEntry?.patient;
  const patientProfileId = patient?.id;

  const { data: entries = [], isLoading } = useQuery({
    queryKey: [`/api/health-journal/patient/${patientProfileId}`],
    queryFn: async () => {
      const res = await fetch(`/api/health-journal/patient/${patientProfileId}`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`);
      return res.json();
    },
    enabled: !!patientProfileId,
  });

  if (!user) return null;

  if (!myPatientEntry) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-cream via-soft-yellow to-warm-orange-light">
        <Navigation />
        <div className="max-w-4xl mx-auto px-4 py-12">
          <Card className="bg-white rounded-3xl shadow-lg border-0">
            <CardContent className="p-8 text-center">
              <Heart className="w-12 h-12 text-warm-brown/30 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-golden-dark mb-2">
                Not connected to this patient
              </h2>
              <p className="text-warm-brown mb-6">
                You can only view readings from patients who have an active care relationship with you.
              </p>
              <Link href="/provider-dashboard">
                <Button className="bg-golden hover:bg-golden-dark text-white">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to dashboard
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const sortedEntries = [...(entries as HealthEntry[])].sort(
    (a, b) => new Date(a.entryDate).getTime() - new Date(b.entryDate).getTime()
  );

  // Build chart data points
  const chartData = sortedEntries.map((e) => ({
    date: format(new Date(e.entryDate), "MMM dd"),
    systolic: e.bloodPressureSystolic,
    diastolic: e.bloodPressureDiastolic,
    glucose: e.bloodGlucose,
    weight: e.weight,
  }));

  const hasBp = chartData.some((d) => d.systolic != null || d.diastolic != null);
  const hasGlucose = chartData.some((d) => d.glucose != null);
  const hasWeight = chartData.some((d) => d.weight != null);

  const patientName = patient?.user
    ? `${patient.user.firstName} ${patient.user.lastName}`
    : "Patient";

  return (
    <div className="min-h-screen bg-gradient-to-br from-cream via-soft-yellow to-warm-orange-light">
      <Navigation />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-6">
          <Link href="/provider-dashboard">
            <Button variant="ghost" size="sm" className="text-warm-brown mb-3 hover:text-golden">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to dashboard
            </Button>
          </Link>
          <h1 className="text-4xl font-bold text-golden-dark flex items-center gap-3">
            <Heart className="w-8 h-8" />
            {patientName}'s Health Trends
          </h1>
          <p className="text-xl text-warm-brown mt-2">
            Track biometric readings and wellness data over time.
          </p>
          {patient?.culturalBackground && (
            <div className="flex gap-2 mt-3">
              <Badge className="bg-vitality/10 text-vitality border-0">
                {patient.culturalBackground}
              </Badge>
              {patient.primaryLanguage && (
                <Badge className="bg-golden/10 text-golden-dark border-0">
                  Speaks {patient.primaryLanguage}
                </Badge>
              )}
            </div>
          )}
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 bg-white rounded-2xl p-1">
            <TabsTrigger
              value="trends"
              className="rounded-xl data-[state=active]:bg-golden data-[state=active]:text-white"
            >
              Trends
            </TabsTrigger>
            <TabsTrigger
              value="entries"
              className="rounded-xl data-[state=active]:bg-golden data-[state=active]:text-white"
            >
              Entries ({sortedEntries.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="trends">
            {isLoading ? (
              <Card className="bg-white rounded-3xl shadow-lg border-0">
                <CardContent className="py-20 text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-golden mx-auto mb-4"></div>
                  <p className="text-warm-brown">Loading readings...</p>
                </CardContent>
              </Card>
            ) : sortedEntries.length === 0 ? (
              <Card className="bg-white rounded-3xl shadow-lg border-0">
                <CardContent className="py-20 text-center">
                  <Activity className="w-16 h-16 text-warm-brown/30 mx-auto mb-4" />
                  <h3 className="text-2xl font-bold text-golden-dark mb-2">
                    No readings yet
                  </h3>
                  <p className="text-warm-brown">
                    {patientName} hasn't logged any health entries yet.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-6">
                {hasBp && (
                  <Card className="bg-white rounded-3xl shadow-lg border-0">
                    <CardHeader>
                      <CardTitle className="text-xl font-bold text-golden-dark flex items-center gap-2">
                        <Heart className="w-5 h-5" />
                        Blood Pressure
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={250}>
                        <LineChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                          <XAxis dataKey="date" stroke="#7c5e3c" fontSize={12} />
                          <YAxis stroke="#7c5e3c" fontSize={12} />
                          <Tooltip />
                          <Legend />
                          <Line
                            type="monotone"
                            dataKey="systolic"
                            stroke="#dc2626"
                            strokeWidth={2}
                            name="Systolic"
                            dot={{ r: 4 }}
                          />
                          <Line
                            type="monotone"
                            dataKey="diastolic"
                            stroke="#2563eb"
                            strokeWidth={2}
                            name="Diastolic"
                            dot={{ r: 4 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                )}

                {hasGlucose && (
                  <Card className="bg-white rounded-3xl shadow-lg border-0">
                    <CardHeader>
                      <CardTitle className="text-xl font-bold text-golden-dark flex items-center gap-2">
                        <Droplet className="w-5 h-5" />
                        Blood Glucose (mg/dL)
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={250}>
                        <LineChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                          <XAxis dataKey="date" stroke="#7c5e3c" fontSize={12} />
                          <YAxis stroke="#7c5e3c" fontSize={12} />
                          <Tooltip />
                          <Line
                            type="monotone"
                            dataKey="glucose"
                            stroke="#0891b2"
                            strokeWidth={2}
                            name="Glucose"
                            dot={{ r: 4 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                )}

                {hasWeight && (
                  <Card className="bg-white rounded-3xl shadow-lg border-0">
                    <CardHeader>
                      <CardTitle className="text-xl font-bold text-golden-dark flex items-center gap-2">
                        <TrendingUp className="w-5 h-5" />
                        Weight ({sortedEntries.find((e) => e.weightUnit)?.weightUnit || "lbs"})
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={250}>
                        <LineChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                          <XAxis dataKey="date" stroke="#7c5e3c" fontSize={12} />
                          <YAxis stroke="#7c5e3c" fontSize={12} />
                          <Tooltip />
                          <Line
                            type="monotone"
                            dataKey="weight"
                            stroke="#7c3aed"
                            strokeWidth={2}
                            name="Weight"
                            dot={{ r: 4 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </TabsContent>

          <TabsContent value="entries">
            {sortedEntries.length === 0 ? (
              <Card className="bg-white rounded-3xl shadow-lg border-0">
                <CardContent className="py-12 text-center text-warm-brown">
                  No entries yet.
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {[...sortedEntries].reverse().map((entry) => (
                  <Card
                    key={entry.id}
                    className="bg-white rounded-2xl shadow-lg border-0"
                  >
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2 text-golden-dark font-medium">
                          <Calendar className="w-4 h-4" />
                          {format(new Date(entry.entryDate), "MMM dd, yyyy")}
                        </div>
                        {entry.mood && <span className="text-2xl">{moodEmoji(entry.mood)}</span>}
                      </div>
                      <div className="grid md:grid-cols-4 gap-4 text-sm">
                        {(entry.bloodPressureSystolic || entry.bloodPressureDiastolic) && (
                          <div className="bg-cream rounded-xl p-3">
                            <div className="text-xs text-warm-brown mb-1">Blood Pressure</div>
                            <div className="font-semibold text-golden-dark">
                              {entry.bloodPressureSystolic || "—"}/{entry.bloodPressureDiastolic || "—"}
                            </div>
                          </div>
                        )}
                        {entry.bloodGlucose && (
                          <div className="bg-cream rounded-xl p-3">
                            <div className="text-xs text-warm-brown mb-1">Glucose</div>
                            <div className="font-semibold text-golden-dark">
                              {entry.bloodGlucose} mg/dL
                            </div>
                          </div>
                        )}
                        {entry.weight && (
                          <div className="bg-cream rounded-xl p-3">
                            <div className="text-xs text-warm-brown mb-1">Weight</div>
                            <div className="font-semibold text-golden-dark">
                              {entry.weight} {entry.weightUnit}
                            </div>
                          </div>
                        )}
                        {entry.sleepHours && (
                          <div className="bg-cream rounded-xl p-3">
                            <div className="text-xs text-warm-brown mb-1">Sleep</div>
                            <div className="font-semibold text-golden-dark">
                              {entry.sleepHours}h
                            </div>
                          </div>
                        )}
                      </div>
                      {entry.physicalActivity && (
                        <div className="mt-3 text-sm text-warm-brown">
                          <span className="font-medium">Activity:</span> {entry.physicalActivity}
                        </div>
                      )}
                      {entry.notes && (
                        <div className="mt-3 text-sm text-warm-brown bg-cream rounded-xl p-3">
                          {entry.notes}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
