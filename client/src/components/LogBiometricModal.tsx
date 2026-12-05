import {FormEvent, useEffect, useState} from 'react';
import {X} from 'lucide-react';
import {BiometricCategory, BiometricReading, BiometricStatus} from '../types/harmonia';

interface LogBiometricModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (reading: BiometricReading) => void;
}

export function LogBiometricModal({open, onClose, onSave}: LogBiometricModalProps) {
  const [category, setCategory] = useState<BiometricCategory>('glucose');
  const [glucoseVal, setGlucoseVal] = useState('114');
  const [glucoseTiming, setGlucoseTiming] = useState<
    'Fasting' | 'Before Meal' | '2 hrs Post-Meal' | 'Bedtime'
  >('Fasting');
  const [systolic, setSystolic] = useState('120');
  const [diastolic, setDiastolic] = useState('78');
  const [heartRate, setHeartRate] = useState('70');
  const [a1c, setA1c] = useState('6.4');
  const [weight, setWeight] = useState('154');
  const [moodLabel, setMoodLabel] = useState<'Calm' | 'Balanced' | 'Fatigued' | 'Stressed'>(
    'Calm'
  );
  const [energyScore, setEnergyScore] = useState('8');
  const [note, setNote] = useState('');
  const [sharedWithTeam, setSharedWithTeam] = useState(true);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const now = new Date();
    const dateLabel = now.toLocaleDateString('en-US', {month: 'short', day: 'numeric'});
    const timeLabel = now.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    });

    let status: BiometricStatus = 'In Target';
    const base: BiometricReading = {
      id: `bio-${Date.now()}`,
      category,
      timestamp: now.toISOString(),
      dateLabel,
      timeLabel,
      note: note.trim() || 'Logged from Patient Portal',
      source: 'Manual Entry',
      sharedWithTeam,
      status: 'In Target',
    };

    if (category === 'glucose') {
      const val = Math.max(40, Math.min(500, parseInt(glucoseVal, 10) || 110));
      if (glucoseTiming === 'Fasting') {
        if (val > 150) status = 'Elevated';
        else if (val > 130) status = 'Monitor';
      } else {
        if (val > 165) status = 'Elevated';
        else if (val > 140) status = 'Monitor';
      }
      base.glucoseMgDl = val;
      base.glucoseTiming = glucoseTiming;
      base.status = status;
    } else if (category === 'blood_pressure') {
      const sys = parseInt(systolic, 10) || 120;
      const dia = parseInt(diastolic, 10) || 78;
      const hr = parseInt(heartRate, 10) || 70;
      if (sys >= 140 || dia >= 90) status = 'Elevated';
      else if (sys >= 125 || dia >= 82) status = 'Monitor';
      base.systolic = sys;
      base.diastolic = dia;
      base.heartRate = hr;
      base.status = status;
    } else if (category === 'a1c') {
      const val = parseFloat(a1c) || 6.4;
      if (val >= 7.5) status = 'Elevated';
      else if (val >= 6.8) status = 'Monitor';
      base.a1cPercent = val;
      base.status = status;
    } else if (category === 'weight') {
      base.weightLbs = parseFloat(weight) || 154;
      base.status = 'In Target';
    } else {
      base.moodLabel = moodLabel;
      base.energyScore = parseInt(energyScore, 10) || 7;
      base.status = moodLabel === 'Stressed' ? 'Monitor' : 'In Target';
    }

    onSave(base);
    setNote('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F181A]/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="log-biometric-title"
    >
      <div className="bg-[#FFFCF9] border border-[#E4D9CF] rounded-2xl w-full max-w-lg shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E4D9CF] flex items-center justify-between">
          <h2 id="log-biometric-title" className="text-lg font-semibold text-[#1F181A]">
            Log Daily Biometric Reading
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-2 text-[#5C5053] hover:text-[#1F181A] rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-[#5C5053] mb-2">
              Reading Type
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 bg-[#ECE2D7] p-1 rounded-lg border border-[#E4D9CF]">
              {(
                [
                  {id: 'glucose', label: 'Glucose'},
                  {id: 'blood_pressure', label: 'BP'},
                  {id: 'a1c', label: 'A1C'},
                  {id: 'weight', label: 'Weight'},
                  {id: 'mood', label: 'Mood'},
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCategory(item.id)}
                  className={`py-2 px-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    category === item.id
                      ? 'bg-[#FFFCF9] text-[#1F181A] shadow-xs'
                      : 'text-[#5C5053] hover:text-[#1F181A]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {category === 'glucose' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="glucose-input"
                  className="block text-xs font-semibold text-[#1F181A] mb-1.5"
                >
                  Blood Glucose (mg/dL)
                </label>
                <input
                  id="glucose-input"
                  type="number"
                  min={40}
                  max={500}
                  required
                  value={glucoseVal}
                  onChange={(e) => setGlucoseVal(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-mono-data bg-[#F4EDE6] border border-[#E4D9CF] rounded-lg focus:outline-none focus:border-[#6E2B42]"
                />
              </div>
              <div>
                <label
                  htmlFor="glucose-timing"
                  className="block text-xs font-semibold text-[#1F181A] mb-1.5"
                >
                  Meal Timing
                </label>
                <select
                  id="glucose-timing"
                  value={glucoseTiming}
                  onChange={(e) =>
                    setGlucoseTiming(
                      e.target.value as 'Fasting' | 'Before Meal' | '2 hrs Post-Meal' | 'Bedtime'
                    )
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F4EDE6] border border-[#E4D9CF] rounded-lg focus:outline-none focus:border-[#6E2B42]"
                >
                  <option value="Fasting">Fasting</option>
                  <option value="Before Meal">Before Meal</option>
                  <option value="2 hrs Post-Meal">2 hrs Post-Meal</option>
                  <option value="Bedtime">Bedtime</option>
                </select>
              </div>
            </div>
          )}

          {category === 'blood_pressure' && (
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="bp-sys"
                  className="block text-xs font-semibold text-[#1F181A] mb-1.5"
                >
                  Systolic (mmHg)
                </label>
                <input
                  id="bp-sys"
                  type="number"
                  min={70}
                  max={240}
                  required
                  value={systolic}
                  onChange={(e) => setSystolic(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm font-mono-data bg-[#F4EDE6] border border-[#E4D9CF] rounded-lg focus:outline-none focus:border-[#6E2B42]"
                />
              </div>
              <div>
                <label
                  htmlFor="bp-dia"
                  className="block text-xs font-semibold text-[#1F181A] mb-1.5"
                >
                  Diastolic (mmHg)
                </label>
                <input
                  id="bp-dia"
                  type="number"
                  min={40}
                  max={140}
                  required
                  value={diastolic}
                  onChange={(e) => setDiastolic(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm font-mono-data bg-[#F4EDE6] border border-[#E4D9CF] rounded-lg focus:outline-none focus:border-[#6E2B42]"
                />
              </div>
              <div>
                <label
                  htmlFor="bp-hr"
                  className="block text-xs font-semibold text-[#1F181A] mb-1.5"
                >
                  Pulse (bpm)
                </label>
                <input
                  id="bp-hr"
                  type="number"
                  min={35}
                  max={200}
                  value={heartRate}
                  onChange={(e) => setHeartRate(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm font-mono-data bg-[#F4EDE6] border border-[#E4D9CF] rounded-lg focus:outline-none focus:border-[#6E2B42]"
                />
              </div>
            </div>
          )}

          {category === 'a1c' && (
            <div>
              <label
                htmlFor="a1c-input"
                className="block text-xs font-semibold text-[#1F181A] mb-1.5"
              >
                Hemoglobin A1C (%)
              </label>
              <input
                id="a1c-input"
                type="number"
                step="0.1"
                min={4.0}
                max={15.0}
                required
                value={a1c}
                onChange={(e) => setA1c(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono-data bg-[#F4EDE6] border border-[#E4D9CF] rounded-lg focus:outline-none focus:border-[#6E2B42]"
              />
            </div>
          )}

          {category === 'weight' && (
            <div>
              <label
                htmlFor="weight-input"
                className="block text-xs font-semibold text-[#1F181A] mb-1.5"
              >
                Weight (lbs)
              </label>
              <input
                id="weight-input"
                type="number"
                step="0.1"
                min={50}
                max={600}
                required
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono-data bg-[#F4EDE6] border border-[#E4D9CF] rounded-lg focus:outline-none focus:border-[#6E2B42]"
              />
            </div>
          )}

          {category === 'mood' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="mood-select"
                  className="block text-xs font-semibold text-[#1F181A] mb-1.5"
                >
                  How are you feeling?
                </label>
                <select
                  id="mood-select"
                  value={moodLabel}
                  onChange={(e) =>
                    setMoodLabel(
                      e.target.value as 'Calm' | 'Balanced' | 'Fatigued' | 'Stressed'
                    )
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F4EDE6] border border-[#E4D9CF] rounded-lg focus:outline-none focus:border-[#6E2B42]"
                >
                  <option value="Calm">Calm</option>
                  <option value="Balanced">Balanced</option>
                  <option value="Fatigued">Fatigued</option>
                  <option value="Stressed">Stressed</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="energy-range"
                  className="block text-xs font-semibold text-[#1F181A] mb-1.5"
                >
                  Energy Level ({energyScore}/10)
                </label>
                <input
                  id="energy-range"
                  type="range"
                  min={1}
                  max={10}
                  value={energyScore}
                  onChange={(e) => setEnergyScore(e.target.value)}
                  className="w-full mt-2 accent-[#6E2B42]"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="bio-note" className="block text-xs font-semibold text-[#1F181A] mb-1.5">
              Meal, Activity, or Cultural Context Note
            </label>
            <textarea
              id="bio-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., 2 hrs after dal & brown rice dinner, walked 15 minutes..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#F4EDE6] border border-[#E4D9CF] rounded-lg focus:outline-none focus:border-[#6E2B42]"
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm text-[#1F181A] cursor-pointer">
            <input
              type="checkbox"
              checked={sharedWithTeam}
              onChange={(e) => setSharedWithTeam(e.target.checked)}
              className="w-4 h-4 accent-[#6E2B42]"
            />
            Share this reading immediately with my connected care team
          </label>

          <div className="pt-3 border-t border-[#E4D9CF] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 min-h-[42px] text-sm font-medium text-[#5C5053] hover:text-[#1F181A] rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 min-h-[42px] text-sm font-semibold text-white bg-[#6E2B42] hover:bg-[#562033] rounded-lg transition-colors cursor-pointer"
            >
              Save Reading
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
