import {ChangeEvent, useMemo, useRef, useState} from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Plus,
  Search,
  Upload,
} from 'lucide-react';
import {useToast} from '@/hooks/use-toast';
import {SAMPLE_GLUCOMETER_CSV} from '../data/mockClinicalData';
import {BiometricCategory, BiometricReading, BiometricStatus} from '../types/harmonia';

interface BiometricsViewProps {
  readings: BiometricReading[];
  onOpenLogModal: () => void;
  onImportReadings: (imported: BiometricReading[]) => void;
  onToggleShare: (readingId: string) => void;
}

function StatusBadge({status}: {status: BiometricStatus}) {
  if (status === 'In Target') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D]">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        In Target
      </span>
    );
  }
  if (status === 'Monitor') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B45309]">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        Monitor
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B91C1C]">
      <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      Elevated
    </span>
  );
}

function parseCsvBiometrics(csvText: string): BiometricReading[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const imported: BiometricReading[] = [];

  lines.forEach((line, idx) => {
    if (idx === 0 && line.toLowerCase().includes('category')) {
      return;
    }
    const parts = line.split(',').map((p) => p.trim());
    if (parts.length < 4) return;

    const [dateStr, timeStr, catRaw, valueRaw, timingRaw = '', ...noteParts] = parts;
    const note = noteParts.join(', ') || 'Imported from biometric CSV upload';
    const ts = `${dateStr}T${timeStr.length === 5 ? timeStr : '08:00'}:00`;
    const dateObj = new Date(ts);
    const dateLabel = Number.isNaN(dateObj.getTime())
      ? dateStr
      : dateObj.toLocaleDateString('en-US', {month: 'short', day: 'numeric'});
    const timeLabel = timeStr || '8:00 AM';

    if (catRaw.toLowerCase().includes('glucose') || catRaw.toLowerCase().includes('sugar')) {
      const mgdl = parseInt(valueRaw, 10);
      if (Number.isNaN(mgdl)) return;
      const timing =
        timingRaw === 'Fasting' ||
        timingRaw === 'Before Meal' ||
        timingRaw === '2 hrs Post-Meal' ||
        timingRaw === 'Bedtime'
          ? timingRaw
          : '2 hrs Post-Meal';
      let status: BiometricStatus = 'In Target';
      if (timing === 'Fasting') {
        if (mgdl > 130) status = mgdl > 155 ? 'Elevated' : 'Monitor';
      } else {
        if (mgdl > 160) status = 'Elevated';
        else if (mgdl > 140) status = 'Monitor';
      }
      imported.push({
        id: `csv-${Date.now()}-${idx}`,
        category: 'glucose',
        timestamp: ts,
        dateLabel,
        timeLabel,
        glucoseMgDl: mgdl,
        glucoseTiming: timing,
        note,
        source: 'Glucometer CSV',
        sharedWithTeam: true,
        status,
      });
    } else if (catRaw.toLowerCase().includes('pressure') || valueRaw.includes('/')) {
      const [sysStr, diaStr] = valueRaw.split('/');
      const systolic = parseInt(sysStr, 10);
      const diastolic = parseInt(diaStr, 10);
      if (Number.isNaN(systolic) || Number.isNaN(diastolic)) return;
      let status: BiometricStatus = 'In Target';
      if (systolic >= 140 || diastolic >= 90) status = 'Elevated';
      else if (systolic >= 125 || diastolic >= 82) status = 'Monitor';
      imported.push({
        id: `csv-${Date.now()}-${idx}`,
        category: 'blood_pressure',
        timestamp: ts,
        dateLabel,
        timeLabel,
        systolic,
        diastolic,
        heartRate: 70,
        note,
        source: 'Glucometer CSV',
        sharedWithTeam: true,
        status,
      });
    }
  });

  return imported;
}

export function BiometricsView({
  readings,
  onOpenLogModal,
  onImportReadings,
  onToggleShare,
}: BiometricsViewProps) {
  const [chartMode, setChartMode] = useState<'glucose' | 'blood_pressure'>('glucose');
  const [filterCategory, setFilterCategory] = useState<'all' | BiometricCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activePointId, setActivePointId] = useState<string | null>(null);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const {toast} = useToast();

  const glucoseSeries = useMemo(
    () =>
      readings
        .filter((r) => r.category === 'glucose' && typeof r.glucoseMgDl === 'number')
        .slice()
        .sort((a, b) => a.timestamp.localeCompare(b.timestamp)),
    [readings]
  );

  const bpSeries = useMemo(
    () =>
      readings
        .filter((r) => r.category === 'blood_pressure' && typeof r.systolic === 'number')
        .slice()
        .sort((a, b) => a.timestamp.localeCompare(b.timestamp)),
    [readings]
  );

  const filteredReadings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return readings.filter((r) => {
      if (filterCategory !== 'all' && r.category !== filterCategory) return false;
      if (!q) return true;
      return (
        r.note.toLowerCase().includes(q) ||
        r.dateLabel.toLowerCase().includes(q) ||
        r.source.toLowerCase().includes(q) ||
        (r.glucoseTiming ?? '').toLowerCase().includes(q)
      );
    });
  }, [readings, filterCategory, searchQuery]);

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      let parsed: BiometricReading[] = [];

      if (file.name.endsWith('.json')) {
        try {
          const json = JSON.parse(text);
          if (Array.isArray(json)) {
            parsed = json
              .filter((item) => item && item.category)
              .map((item, idx) => ({
                id: `json-${Date.now()}-${idx}`,
                category: item.category,
                timestamp: item.timestamp || new Date().toISOString(),
                dateLabel: item.dateLabel || 'Today',
                timeLabel: item.timeLabel || '8:00 AM',
                glucoseMgDl: item.glucoseMgDl,
                glucoseTiming: item.glucoseTiming,
                systolic: item.systolic,
                diastolic: item.diastolic,
                heartRate: item.heartRate,
                note: item.note || 'Imported JSON biometric entry',
                source: 'Glucometer CSV',
                sharedWithTeam: true,
                status: item.status || 'In Target',
              }));
          }
        } catch {
          setImportFeedback('Could not parse JSON file. Please use valid CSV or JSON format.');
          return;
        }
      } else {
        parsed = parseCsvBiometrics(text);
      }

      if (parsed.length === 0) {
        setImportFeedback(
          'No valid glucose or blood pressure rows found. Try our sample CSV format.'
        );
      } else {
        onImportReadings(parsed);
        setImportFeedback(
          `Uploaded ${parsed.length} reading${parsed.length > 1 ? 's' : ''} from ${file.name} and shared with your care team.`
        );
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleLoadSampleCsv = () => {
    const parsed = parseCsvBiometrics(SAMPLE_GLUCOMETER_CSV);
    onImportReadings(parsed);
    setImportFeedback(
      `Imported ${parsed.length} sample glucometer & blood pressure readings from today.`
    );
  };

  const handleExportServerCsv = async () => {
    // Fetch the server-generated CSV. The server already filters to the
    // current patient's own journal entries (no cross-tenant access).
    try {
      const res = await fetch("/api/health-journal/export.csv", {
        credentials: "include",
      });
      if (!res.ok) {
        toast({ title: "Export failed", variant: "destructive" });
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const cd = res.headers.get("Content-Disposition") ?? "";
      const match = cd.match(/filename="?([^";]+)"?/);
      a.download = match?.[1] ?? "harmonia-health-journal.csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast({ title: "Export downloaded" });
    } catch (error) {
      console.error("Export failed", error);
      toast({ title: "Export failed", variant: "destructive" });
    }
  };

  const handleExportCsv = () => {
    const header = 'date,time,category,value,timing_or_detail,status,note';
    const rows = readings.map((r) => {
      const val =
        r.category === 'glucose'
          ? `${r.glucoseMgDl}`
          : r.category === 'blood_pressure'
            ? `${r.systolic}/${r.diastolic}`
            : r.category === 'a1c'
              ? `${r.a1cPercent}%`
              : r.category === 'weight'
                ? `${r.weightLbs}`
                : `${r.moodLabel}`;
      const detail = r.glucoseTiming || (r.heartRate ? `${r.heartRate} bpm` : r.category);
      const safeNote = `"${r.note.replace(/"/g, '""')}"`;
      return `${r.dateLabel},${r.timeLabel},${r.category},${val},${detail},${r.status},${safeNote}`;
    });
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], {type: 'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'harmonia_biometric_journal.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const chartWidth = 680;
  const chartHeight = 220;
  const padX = 44;
  const padY = 24;

  const activeSeries = chartMode === 'glucose' ? glucoseSeries : bpSeries;
  const minVal = chartMode === 'glucose' ? 60 : 55;
  const maxVal = chartMode === 'glucose' ? 200 : 165;

  const getX = (index: number, count: number) => {
    if (count <= 1) return chartWidth / 2;
    return padX + (index / (count - 1)) * (chartWidth - padX * 2);
  };

  const getY = (val: number) => {
    const clamped = Math.max(minVal, Math.min(maxVal, val));
    const ratio = (clamped - minVal) / (maxVal - minVal);
    return chartHeight - padY - ratio * (chartHeight - padY * 2);
  };

  const activePoint =
    activeSeries.find((r) => r.id === activePointId) ||
    activeSeries[activeSeries.length - 1];

  return (
    <div className="space-y-6">
      {/* Top Upload & Action Toolbar */}
      <div className="bg-[#FFFCF9] border border-[#E4D9CF] rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-[#1F181A]">
            Day-to-Day Biometric Uploading
          </h2>
          <p className="text-sm text-[#5C5053] mt-0.5">
            Log individual diabetes/blood pressure checks or upload a CSV export from your meter.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.json,.txt"
            onChange={handleFileUpload}
            className="hidden"
            aria-label="Upload biometric CSV or JSON file"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[42px] text-xs sm:text-sm font-semibold text-[#1F181A] bg-[#F4EDE6] hover:bg-[#ECE2D7] border border-[#E4D9CF] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Upload className="w-4 h-4 text-[#6E2B42]" aria-hidden="true" />
            Upload CSV / JSON
          </button>
          <button
            type="button"
            onClick={handleExportServerCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[42px] text-xs sm:text-sm font-medium text-[#562033] bg-[#F4E7EB] hover:bg-[#EAD5DC] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleLoadSampleCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[42px] text-xs sm:text-sm font-medium text-[#562033] bg-[#F4E7EB] hover:bg-[#EAD5DC] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
            Import Sample Glucometer CSV
          </button>
          <button
            type="button"
            onClick={onOpenLogModal}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] text-xs sm:text-sm font-semibold text-white bg-[#6E2B42] hover:bg-[#562033] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Log Reading
          </button>
        </div>
      </div>

      {importFeedback && (
        <div
          role="status"
          className="bg-[#F4E7EB] border border-[#6E2B42]/30 text-[#1F181A] px-4 py-3 rounded-lg flex items-center justify-between gap-4 text-sm"
        >
          <span className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-[#6E2B42] shrink-0" aria-hidden="true" />
            {importFeedback}
          </span>
          <button
            type="button"
            onClick={() => setImportFeedback(null)}
            className="text-xs font-semibold text-[#6E2B42] hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Interactive Trend Chart */}
      <section
        aria-labelledby="trend-chart-heading"
        className="bg-[#FFFCF9] border border-[#E4D9CF] rounded-xl p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h3 id="trend-chart-heading" className="text-base font-semibold text-[#1F181A]">
              {chartMode === 'glucose'
                ? 'Blood Glucose Trend (mg/dL)'
                : 'Blood Pressure Trend (mmHg)'}
            </h3>
            <p className="text-xs text-[#5C5053] mt-0.5">
              {chartMode === 'glucose'
                ? 'Shaded band shows fasting target range (80–130 mg/dL). Select any point for meal context.'
                : 'Showing systolic & diastolic readings against nominal target (<120/80 mmHg).'}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Chart metric"
            className="inline-flex p-1 bg-[#ECE2D7] rounded-lg border border-[#E4D9CF]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={chartMode === 'glucose'}
              onClick={() => {
                setChartMode('glucose');
                setActivePointId(null);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                chartMode === 'glucose'
                  ? 'bg-[#FFFCF9] text-[#1F181A] shadow-xs'
                  : 'text-[#5C5053] hover:text-[#1F181A]'
              }`}
            >
              Blood Sugar
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={chartMode === 'blood_pressure'}
              onClick={() => {
                setChartMode('blood_pressure');
                setActivePointId(null);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                chartMode === 'blood_pressure'
                  ? 'bg-[#FFFCF9] text-[#1F181A] shadow-xs'
                  : 'text-[#5C5053] hover:text-[#1F181A]'
              }`}
            >
              Blood Pressure
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 overflow-x-auto">
            {activeSeries.length === 0 ? (
              <div className="h-[220px] flex items-center justify-center text-sm text-[#5C5053]">
                No readings logged for this chart yet.
              </div>
            ) : (
              <svg
                viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                className="w-full min-w-[480px] h-[220px]"
                role="img"
                aria-label={`${chartMode === 'glucose' ? 'Blood glucose' : 'Blood pressure'} trend chart`}
              >
                {/* Safe Target Band */}
                {chartMode === 'glucose' ? (
                  <rect
                    x={padX}
                    y={getY(130)}
                    width={chartWidth - padX * 2}
                    height={getY(80) - getY(130)}
                    fill="#F3E9EC"
                    rx="4"
                  />
                ) : (
                  <rect
                    x={padX}
                    y={getY(125)}
                    width={chartWidth - padX * 2}
                    height={getY(70) - getY(125)}
                    fill="#F3E9EC"
                    rx="4"
                  />
                )}

                {/* Horizontal Grid Lines & Y-axis labels */}
                {(chartMode === 'glucose' ? [80, 120, 160, 190] : [70, 90, 120, 150]).map(
                  (tick) => (
                    <g key={tick}>
                      <line
                        x1={padX}
                        y1={getY(tick)}
                        x2={chartWidth - padX}
                        y2={getY(tick)}
                        stroke="#E4D9CF"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={padX - 8}
                        y={getY(tick) + 4}
                        textAnchor="end"
                        className="fill-[#5C5053] text-[11px]"
                        style={{fontFamily: 'var(--font-mono)'}}
                      >
                        {tick}
                      </text>
                    </g>
                  )
                )}

                {/* Data Lines */}
                {chartMode === 'glucose' ? (
                  <>
                    <polyline
                      fill="none"
                      stroke="#6E2B42"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={activeSeries
                        .map(
                          (pt, i) =>
                            `${getX(i, activeSeries.length)},${getY(pt.glucoseMgDl ?? 100)}`
                        )
                        .join(' ')}
                    />
                    {activeSeries.map((pt, i) => {
                      const cx = getX(i, activeSeries.length);
                      const cy = getY(pt.glucoseMgDl ?? 100);
                      const isSelected = activePoint?.id === pt.id;
                      return (
                        <g key={pt.id}>
                          <circle
                            cx={cx}
                            cy={cy}
                            r={isSelected ? 7 : 5}
                            fill={
                              pt.status === 'Elevated'
                                ? '#B91C1C'
                                : pt.status === 'Monitor'
                                  ? '#D97706'
                                  : '#15803D'
                            }
                            stroke="#FFFFFF"
                            strokeWidth="2"
                            className="cursor-pointer"
                            onClick={() => setActivePointId(pt.id)}
                            onMouseEnter={() => setActivePointId(pt.id)}
                          />
                          <text
                            x={cx}
                            y={chartHeight - 4}
                            textAnchor="middle"
                            className="fill-[#5C5053] text-[10px]"
                          >
                            {pt.dateLabel}
                          </text>
                        </g>
                      );
                    })}
                  </>
                ) : (
                  <>
                    <polyline
                      fill="none"
                      stroke="#6E2B42"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={activeSeries
                        .map(
                          (pt, i) =>
                            `${getX(i, activeSeries.length)},${getY(pt.systolic ?? 120)}`
                        )
                        .join(' ')}
                    />
                    <polyline
                      fill="none"
                      stroke="#5C5053"
                      strokeWidth="2"
                      strokeDasharray="4 3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={activeSeries
                        .map(
                          (pt, i) =>
                            `${getX(i, activeSeries.length)},${getY(pt.diastolic ?? 80)}`
                        )
                        .join(' ')}
                    />
                    {activeSeries.map((pt, i) => {
                      const cx = getX(i, activeSeries.length);
                      const cySys = getY(pt.systolic ?? 120);
                      const cyDia = getY(pt.diastolic ?? 80);
                      const isSelected = activePoint?.id === pt.id;
                      return (
                        <g key={pt.id}>
                          <circle
                            cx={cx}
                            cy={cySys}
                            r={isSelected ? 7 : 5}
                            fill="#6E2B42"
                            stroke="#FFFFFF"
                            strokeWidth="2"
                            className="cursor-pointer"
                            onClick={() => setActivePointId(pt.id)}
                            onMouseEnter={() => setActivePointId(pt.id)}
                          />
                          <circle
                            cx={cx}
                            cy={cyDia}
                            r={4}
                            fill="#5C5053"
                            stroke="#FFFFFF"
                            strokeWidth="1.5"
                            className="cursor-pointer"
                            onClick={() => setActivePointId(pt.id)}
                          />
                          <text
                            x={cx}
                            y={chartHeight - 4}
                            textAnchor="middle"
                            className="fill-[#5C5053] text-[10px]"
                          >
                            {pt.dateLabel}
                          </text>
                        </g>
                      );
                    })}
                  </>
                )}
              </svg>
            )}
          </div>

          {/* Selected Reading Context Panel */}
          <div className="lg:col-span-4 bg-[#F4EDE6] border border-[#E4D9CF] rounded-xl p-5">
            {activePoint ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#5C5053] tabular-nums">
                    {activePoint.dateLabel} · {activePoint.timeLabel}
                  </span>
                  <StatusBadge status={activePoint.status} />
                </div>

                <div>
                  <p className="font-mono-data text-2xl font-semibold text-[#1F181A] tabular-nums">
                    {activePoint.category === 'glucose'
                      ? `${activePoint.glucoseMgDl} mg/dL`
                      : `${activePoint.systolic}/${activePoint.diastolic} mmHg`}
                  </p>
                  <p className="text-xs font-medium text-[#562033] mt-0.5">
                    {activePoint.category === 'glucose'
                      ? activePoint.glucoseTiming
                      : `Pulse ${activePoint.heartRate ?? '--'} bpm`}
                  </p>
                </div>

                <p className="text-sm text-[#5C5053] leading-relaxed border-t border-[#E4D9CF] pt-3">
                  {activePoint.note}
                </p>

                <p className="text-xs text-[#5C5053]">Source: {activePoint.source}</p>
              </div>
            ) : (
              <p className="text-sm text-[#5C5053]">Select a point to inspect reading details.</p>
            )}
          </div>
        </div>
      </section>

      {/* Biometric Log History Table */}
      <section
        aria-labelledby="biometric-history-heading"
        className="bg-[#FFFCF9] border border-[#E4D9CF] rounded-xl overflow-hidden"
      >
        <div className="p-5 border-b border-[#E4D9CF] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5 bg-[#ECE2D7] p-1 rounded-lg border border-[#E4D9CF]">
            {(
              [
                {id: 'all', label: 'All Logs'},
                {id: 'glucose', label: 'Blood Glucose'},
                {id: 'blood_pressure', label: 'Blood Pressure'},
                {id: 'a1c', label: 'A1C'},
                {id: 'mood', label: 'Mood'},
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterCategory(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  filterCategory === tab.id
                    ? 'bg-[#FFFCF9] text-[#1F181A] shadow-xs'
                    : 'text-[#5C5053] hover:text-[#1F181A]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative flex-1 md:w-60">
              <Search
                className="w-4 h-4 text-[#5C5053] absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search meals or notes..."
                aria-label="Search biometric notes"
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#F4EDE6] border border-[#E4D9CF] rounded-lg focus:outline-none focus:border-[#6E2B42]"
              />
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-semibold text-[#1F181A] bg-[#F4EDE6] hover:bg-[#ECE2D7] border border-[#E4D9CF] rounded-lg whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#6E2B42]" aria-hidden="true" />
              Export CSV
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E4D9CF] bg-[#F4EDE6] text-xs font-semibold text-[#5C5053]">
                <th className="py-3 px-5">Date &amp; Time</th>
                <th className="py-3 px-4">Metric</th>
                <th className="py-3 px-4">Reading</th>
                <th className="py-3 px-4">Context &amp; Meal Notes</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-5 text-right">Share with Team</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE7DF] text-sm">
              {filteredReadings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#5C5053]">
                    No biometric readings match your filter. Try clearing search or log a new
                    reading.
                  </td>
                </tr>
              ) : (
                filteredReadings.map((r) => {
                  const metricTitle =
                    r.category === 'glucose'
                      ? `Blood Glucose (${r.glucoseTiming ?? 'Check'})`
                      : r.category === 'blood_pressure'
                        ? 'Blood Pressure'
                        : r.category === 'a1c'
                          ? 'Hemoglobin A1C'
                          : r.category === 'weight'
                            ? 'Body Weight'
                            : 'Daily Mood & Energy';

                  const displayValue =
                    r.category === 'glucose'
                      ? `${r.glucoseMgDl} mg/dL`
                      : r.category === 'blood_pressure'
                        ? `${r.systolic}/${r.diastolic} mmHg`
                        : r.category === 'a1c'
                          ? `${r.a1cPercent}%`
                          : r.category === 'weight'
                            ? `${r.weightLbs} lbs`
                            : `${r.moodLabel} (${r.energyScore}/10)`;

                  return (
                    <tr key={r.id} className="hover:bg-[#F4EDE6]/80 transition-colors">
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <span className="font-medium text-[#1F181A] tabular-nums">
                          {r.dateLabel}
                        </span>
                        <span className="text-xs text-[#5C5053] ml-2 tabular-nums">
                          {r.timeLabel}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-[#1F181A] font-medium">
                        {metricTitle}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap font-mono-data font-semibold text-[#1F181A] tabular-nums">
                        {displayValue}
                      </td>
                      <td className="py-3.5 px-4 text-[#5C5053] max-w-md">
                        <p className="line-clamp-2">{r.note}</p>
                        <span className="text-xs text-[#7A6C6F]">{r.source}</span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusBadge status={r.status} />
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onToggleShare(r.id)}
                          role="switch"
                          aria-checked={r.sharedWithTeam}
                          aria-label={`Share ${metricTitle} from ${r.dateLabel} with care team`}
                          className={`inline-flex items-center px-3 py-1 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                            r.sharedWithTeam
                              ? 'bg-[#F4E7EB] text-[#562033] border-[#6E2B42]/30'
                              : 'bg-[#F4EDE6] text-[#5C5053] border-[#E4D9CF]'
                          }`}
                        >
                          {r.sharedWithTeam ? 'Shared' : 'Private'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
