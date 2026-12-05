export type AppMode = 'landing' | 'portal';

export type PortalTab =
  | 'overview'
  | 'biometrics'
  | 'providers'
  | 'appointments'
  | 'messages'
  | 'records';

export type TextScale = 'standard' | 'large' | 'xlarge';

export interface AccessibilitySettings {
  textScale: TextScale;
  highContrast: boolean;
  reduceMotion: boolean;
  preferredLanguage: string;
}

export interface Provider {
  id: string;
  name: string;
  credentials: string;
  specialty: string;
  location: string;
  avatarUrl: string;
  rating: number;
  reviewCount: number;
  culturalBackgrounds: string[];
  languages: string[];
  visitFormats: ('Telehealth' | 'In-Person')[];
  bio: string;
  culturalApproach: string;
  education: string;
  nextAvailable: string;
  acceptsInsurance: string[];
  connected: boolean;
}

export type BiometricCategory = 'glucose' | 'blood_pressure' | 'weight' | 'a1c' | 'mood';

export type BiometricStatus = 'In Target' | 'Monitor' | 'Elevated';

export interface BiometricReading {
  id: string;
  category: BiometricCategory;
  timestamp: string;
  dateLabel: string;
  timeLabel: string;
  // Numeric values
  glucoseMgDl?: number;
  glucoseTiming?: 'Fasting' | 'Before Meal' | '2 hrs Post-Meal' | 'Bedtime';
  systolic?: number;
  diastolic?: number;
  heartRate?: number;
  weightLbs?: number;
  a1cPercent?: number;
  moodLabel?: 'Calm' | 'Balanced' | 'Fatigued' | 'Stressed';
  energyScore?: number;
  // Context & clinical status
  note: string;
  source: 'Manual Entry' | 'Glucometer CSV' | 'Wearable Sync';
  sharedWithTeam: boolean;
  status: BiometricStatus;
}

export interface Appointment {
  id: string;
  providerId: string;
  providerName: string;
  providerSpecialty: string;
  providerAvatar: string;
  date: string; // YYYY-MM-DD
  time: string;
  format: 'Telehealth' | 'In-Person';
  status: 'Upcoming' | 'Today' | 'Completed' | 'Cancelled';
  reason: string;
  languagePreference: string;
  notes?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'patient' | 'provider';
  senderName: string;
  timestamp: string;
  text: string;
  attachedBiometric?: {
    label: string;
    value: string;
    status: BiometricStatus;
    note?: string;
  };
}

export interface Conversation {
  id: string;
  providerId: string;
  providerName: string;
  providerSpecialty: string;
  providerAvatar: string;
  languages: string[];
  unreadCount: number;
  lastUpdated: string;
  messages: ChatMessage[];
}

export interface MedicalRecord {
  id: string;
  title: string;
  category: 'Lab Result' | 'Care Plan' | 'Prescription' | 'Visit Summary' | 'Immunization';
  date: string;
  providerName: string;
  facility: string;
  summary: string;
  fileName: string;
  fileSize: string;
  keyFindings?: string[];
}
