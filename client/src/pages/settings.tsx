import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest } from "@/lib/queryClient";
import { ArrowLeft, CheckCircle2, Save } from "lucide-react";

interface PatientProfile {
  id: string;
  userId: string;
  dateOfBirth: string | null;
  gender: string | null;
  culturalBackground: string | null;
  primaryLanguage: string | null;
  secondaryLanguages: string[] | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  medicalConditions: string[] | null;
  medications: string[] | null;
  allergies: string[] | null;
  culturalPractices: string | null;
  dietaryRestrictions: string | null;
  insuranceProvider: string | null;
  insurancePolicyNumber: string | null;
}

const CULTURAL_BACKGROUNDS = [
  "African American",
  "Arab / Middle Eastern",
  "Asian American",
  "Caribbean",
  "East African",
  "Hispanic / Latino",
  "Indigenous / Native American",
  "Jewish",
  "Mediterranean",
  "Nigerian",
  "South Asian",
  "West African",
];

const LANGUAGES = [
  "English",
  "Spanish",
  "Mandarin",
  "Cantonese",
  "Hindi",
  "Punjabi",
  "Arabic",
  "Yoruba",
  "French",
  "Portuguese",
  "Tagalog",
  "Vietnamese",
  "Korean",
  "Japanese",
  "Russian",
  "German",
  "Italian",
];

const GENDERS = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
  { value: "non-binary", label: "Non-binary" },
  { value: "prefer-not-to-say", label: "Prefer not to say" },
];

// Settings — patient profile editor. Editable in place; debounced save via
// the "Save changes" button. Fields drive the matching/care recommendations
// shown elsewhere in the app, so they're worth keeping up to date.
export default function Settings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: profile, isLoading } = useQuery<PatientProfile>({
    queryKey: ["/api/patient/profile"],
    queryFn: async () => {
      const res = await fetch("/api/patient/profile", { credentials: "include" });
      if (!res.ok) {
        if (res.status === 404) return null;
        throw new Error(`${res.status}: ${await res.text()}`);
      }
      return res.json();
    },
    enabled: !!user,
  });

  // Local form state, hydrated from server
  const [form, setForm] = useState<Partial<PatientProfile>>({});
  const [secondaryLangsText, setSecondaryLangsText] = useState("");
  const [medicalText, setMedicalText] = useState("");
  const [medicationsText, setMedicationsText] = useState("");
  const [allergiesText, setAllergiesText] = useState("");

  useEffect(() => {
    if (profile) {
      setForm(profile);
      setSecondaryLangsText((profile.secondaryLanguages ?? []).join(", "));
      setMedicalText((profile.medicalConditions ?? []).join(", "));
      setMedicationsText((profile.medications ?? []).join(", "));
      setAllergiesText((profile.allergies ?? []).join(", "));
    }
  }, [profile]);

  const update = (patch: Partial<PatientProfile>) =>
    setForm((prev) => ({ ...prev, ...patch }));

  const saveMutation = useMutation({
    mutationFn: async () => {
      const body: any = {
        ...form,
        secondaryLanguages: secondaryLangsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        medicalConditions: medicalText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        medications: medicationsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        allergies: allergiesText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      };
      // dateOfBirth comes back as ISO string from API; send as ISO too
      if (body.dateOfBirth && typeof body.dateOfBirth === "string") {
        body.dateOfBirth = new Date(body.dateOfBirth);
      }
      const res = await apiRequest("PUT", "/api/patient/profile", body);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Profile saved", description: "Your preferences are up to date." });
      queryClient.invalidateQueries({ queryKey: ["/api/patient/profile"] });
    },
    onError: (e: any) => {
      toast({
        title: "Couldn't save",
        description: e?.message ?? "Please try again.",
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-cream via-soft-yellow to-warm-orange-light flex items-center justify-center">
        <div className="text-warm-brown/60">Loading…</div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-cream via-soft-yellow to-warm-orange-light flex items-center justify-center">
        <Card className="bg-white rounded-3xl shadow-soft border border-black/[0.04] max-w-md">
          <CardContent className="p-8 text-center">
            <h2 className="text-xl font-bold text-warm-brown mb-2">No profile yet</h2>
            <p className="text-warm-brown/70 mb-6">
              You need to complete onboarding before editing your profile.
            </p>
            <Link href="/onboarding">
              <Button className="bg-golden-gradient text-white rounded-full px-6">
                Complete onboarding
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-cream via-soft-yellow to-warm-orange-light">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <Link href="/">
          <a className="inline-flex items-center gap-2 text-[13px] text-warm-brown/70 hover:text-golden-dark mb-6 transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Back to portal
          </a>
        </Link>

        <div className="mb-8">
          <h1 className="text-4xl font-bold text-warm-brown tracking-tight">
            Settings
          </h1>
          <p className="text-warm-brown/70 mt-1">
            Update your profile so we can match you with the right providers and
            personalize your care.
          </p>
        </div>

        <div className="space-y-6">
          {/* Account */}
          <Card className="bg-white rounded-3xl shadow-soft border border-black/[0.04]">
            <CardHeader className="border-b border-cream/60">
              <CardTitle className="text-lg">Account</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div>
                <Label className="text-[13px] font-semibold">Email</Label>
                <Input
                  value={user?.email ?? ""}
                  disabled
                  className="mt-1 bg-cream/40"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-[13px] font-semibold">First name</Label>
                  <Input
                    value={user?.firstName ?? ""}
                    disabled
                    className="mt-1 bg-cream/40"
                  />
                </div>
                <div>
                  <Label className="text-[13px] font-semibold">Last name</Label>
                  <Input
                    value={user?.lastName ?? ""}
                    disabled
                    className="mt-1 bg-cream/40"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Identity & language */}
          <Card className="bg-white rounded-3xl shadow-soft border border-black/[0.04]">
            <CardHeader className="border-b border-cream/60">
              <CardTitle className="text-lg">Identity &amp; language</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div>
                <Label className="text-[13px] font-semibold">Date of birth</Label>
                <Input
                  type="date"
                  value={form.dateOfBirth ? new Date(form.dateOfBirth).toISOString().slice(0, 10) : ""}
                  onChange={(e) => update({ dateOfBirth: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-[13px] font-semibold">Gender</Label>
                <Select
                  value={form.gender ?? ""}
                  onValueChange={(v) => update({ gender: v })}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    {GENDERS.map((g) => (
                      <SelectItem key={g.value} value={g.value}>
                        {g.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-[13px] font-semibold">Cultural background</Label>
                <Select
                  value={form.culturalBackground ?? ""}
                  onValueChange={(v) => update({ culturalBackground: v })}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    {CULTURAL_BACKGROUNDS.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-[12px] text-warm-brown/60 mt-1">
                  Used to match you with providers who share your heritage.
                </p>
              </div>
              <div>
                <Label className="text-[13px] font-semibold">Primary language</Label>
                <Select
                  value={form.primaryLanguage ?? ""}
                  onValueChange={(v) => update({ primaryLanguage: v })}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    {LANGUAGES.map((l) => (
                      <SelectItem key={l} value={l}>
                        {l}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-[13px] font-semibold">
                  Additional languages
                </Label>
                <Input
                  value={secondaryLangsText}
                  onChange={(e) => setSecondaryLangsText(e.target.value)}
                  placeholder="Spanish, French"
                  className="mt-1"
                />
                <p className="text-[12px] text-warm-brown/60 mt-1">
                  Comma-separated.
                </p>
              </div>
              <div>
                <Label className="text-[13px] font-semibold">
                  Cultural practices
                </Label>
                <Textarea
                  value={form.culturalPractices ?? ""}
                  onChange={(e) => update({ culturalPractices: e.target.value })}
                  placeholder="Anything that affects your care or communication preferences…"
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-[13px] font-semibold">
                  Dietary restrictions
                </Label>
                <Textarea
                  value={form.dietaryRestrictions ?? ""}
                  onChange={(e) => update({ dietaryRestrictions: e.target.value })}
                  placeholder="Halal, kosher, vegan, allergies…"
                  className="mt-1"
                />
              </div>
            </CardContent>
          </Card>

          {/* Health */}
          <Card className="bg-white rounded-3xl shadow-soft border border-black/[0.04]">
            <CardHeader className="border-b border-cream/60">
              <CardTitle className="text-lg">Health summary</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div>
                <Label className="text-[13px] font-semibold">
                  Current conditions
                </Label>
                <Input
                  value={medicalText}
                  onChange={(e) => setMedicalText(e.target.value)}
                  placeholder="Type 2 diabetes, hypertension"
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-[13px] font-semibold">Medications</Label>
                <Input
                  value={medicationsText}
                  onChange={(e) => setMedicationsText(e.target.value)}
                  placeholder="Metformin 500mg, Lisinopril 10mg"
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-[13px] font-semibold">Allergies</Label>
                <Input
                  value={allergiesText}
                  onChange={(e) => setAllergiesText(e.target.value)}
                  placeholder="Penicillin, shellfish"
                  className="mt-1"
                />
              </div>
            </CardContent>
          </Card>

          {/* Emergency + insurance */}
          <Card className="bg-white rounded-3xl shadow-soft border border-black/[0.04]">
            <CardHeader className="border-b border-cream/60">
              <CardTitle className="text-lg">Emergency &amp; insurance</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-[13px] font-semibold">
                    Emergency contact name
                  </Label>
                  <Input
                    value={form.emergencyContactName ?? ""}
                    onChange={(e) =>
                      update({ emergencyContactName: e.target.value })
                    }
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label className="text-[13px] font-semibold">
                    Emergency contact phone
                  </Label>
                  <Input
                    value={form.emergencyContactPhone ?? ""}
                    onChange={(e) =>
                      update({ emergencyContactPhone: e.target.value })
                    }
                    className="mt-1"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-[13px] font-semibold">
                    Insurance provider
                  </Label>
                  <Input
                    value={form.insuranceProvider ?? ""}
                    onChange={(e) =>
                      update({ insuranceProvider: e.target.value })
                    }
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label className="text-[13px] font-semibold">
                    Policy number
                  </Label>
                  <Input
                    value={form.insurancePolicyNumber ?? ""}
                    onChange={(e) =>
                      update({ insurancePolicyNumber: e.target.value })
                    }
                    className="mt-1"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Save */}
          <div className="flex items-center justify-between pt-2">
            <p className="text-[12px] text-warm-brown/60">
              Changes are saved when you click Save.
            </p>
            <Button
              onClick={() => saveMutation.mutate()}
              disabled={saveMutation.isPending}
              className="bg-golden-gradient hover:opacity-95 text-white rounded-full px-6 shadow-warm btn-press"
            >
              {saveMutation.isPending ? (
                "Saving…"
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Save changes
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
