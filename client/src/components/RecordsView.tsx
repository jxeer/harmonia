import {ChangeEvent, FormEvent, useMemo, useRef, useState} from 'react';
import {Download, FileText, Lock, Plus, Search, Upload, X} from 'lucide-react';
import {MedicalRecord} from '../types/harmonia';

interface RecordsViewProps {
  records: MedicalRecord[];
  onAddRecord: (record: MedicalRecord) => void;
}

export function RecordsView({records, onAddRecord}: RecordsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | MedicalRecord['category']>('All');
  const [selectedRecord, setSelectedRecord] = useState<MedicalRecord | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<MedicalRecord['category']>('Lab Result');
  const [providerName, setProviderName] = useState('Dr. Priya Sharma');
  const [summary, setSummary] = useState('');
  const [attachedFileName, setAttachedFileName] = useState('');
  const [attachedFileSize, setAttachedFileSize] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((rec) => {
      if (categoryFilter !== 'All' && rec.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        rec.title.toLowerCase().includes(q) ||
        rec.providerName.toLowerCase().includes(q) ||
        rec.summary.toLowerCase().includes(q)
      );
    });
  }, [records, searchQuery, categoryFilter]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAttachedFileName(file.name);
    const kb = Math.max(12, Math.round(file.size / 1024));
    setAttachedFileSize(`${kb} KB`);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '));
    }
  };

  const handleCreateRecord = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const today = new Date().toISOString().slice(0, 10);
    onAddRecord({
      id: `rec-${Date.now()}`,
      title: title.trim(),
      category,
      date: today,
      providerName: providerName.trim() || 'Patient Uploaded',
      facility: 'Patient Portal Upload',
      summary: summary.trim() || 'Uploaded clinical document.',
      fileName: attachedFileName || `${title.trim().toLowerCase().replace(/\s+/g, '_')}.pdf`,
      fileSize: attachedFileSize || '240 KB',
      keyFindings: summary.trim() ? [summary.trim()] : undefined,
    });
    setTitle('');
    setSummary('');
    setAttachedFileName('');
    setAttachedFileSize('');
    setShowAddModal(false);
  };

  const handleDownloadSummary = (rec: MedicalRecord) => {
    const content = [
      `HARMONIA MEDICAL RECORD SUMMARY`,
      `Title: ${rec.title}`,
      `Category: ${rec.category}`,
      `Date: ${rec.date}`,
      `Clinician: ${rec.providerName}`,
      `Facility: ${rec.facility}`,
      ``,
      `Summary:`,
      rec.summary,
      ``,
      ...(rec.keyFindings ? ['Key Findings:', ...rec.keyFindings.map((f) => `- ${f}`)] : []),
    ].join('\n');
    const blob = new Blob([content], {type: 'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${rec.title.toLowerCase().replace(/\s+/g, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Search & Add Record Bar */}
      <div className="bg-[#FFFCF9] border border-[#E4D9CF] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search
              className="w-4 h-4 text-[#5C5053] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search lab results, prescriptions, care plans..."
              aria-label="Search medical records"
              className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#F4EDE6] border border-[#E4D9CF] rounded-lg focus:outline-none focus:border-[#6E2B42]"
            />
          </div>

          <select
            aria-label="Filter by record type"
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as 'All' | MedicalRecord['category'])
            }
            className="px-3.5 py-2.5 text-sm bg-[#F4EDE6] border border-[#E4D9CF] rounded-lg focus:outline-none focus:border-[#6E2B42]"
          >
            <option value="All">All Record Types</option>
            <option value="Lab Result">Lab Results</option>
            <option value="Care Plan">Care Plans</option>
            <option value="Prescription">Prescriptions</option>
            <option value="Visit Summary">Visit Summaries</option>
            <option value="Immunization">Immunizations</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[42px] text-sm font-semibold text-white bg-[#6E2B42] hover:bg-[#562033] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Add Record
        </button>
      </div>

      {/* Records List */}
      {filteredRecords.length === 0 ? (
        <div className="bg-[#FFFCF9] border border-[#E4D9CF] rounded-xl p-10 text-center">
          <FileText className="w-8 h-8 text-[#6E2B42] mx-auto mb-3" aria-hidden="true" />
          <p className="text-base font-semibold text-[#1F181A]">No matching medical records</p>
          <p className="text-sm text-[#5C5053] mt-1 mb-5">
            Add a lab report, immunization card, or nutrition plan to keep your history organized.
          </p>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2.5 min-h-[42px] text-sm font-semibold text-white bg-[#6E2B42] hover:bg-[#562033] rounded-lg cursor-pointer"
          >
            Add First Record
          </button>
        </div>
      ) : (
        <div className="bg-[#FFFCF9] border border-[#E4D9CF] rounded-xl divide-y divide-[#EFE7DF]">
          {filteredRecords.map((rec) => (
            <article
              key={rec.id}
              className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#F4EDE6]/70 transition-colors"
            >
              <div className="space-y-1.5 min-w-0">
                <p className="text-xs font-medium text-[#562033] tabular-nums">
                  {rec.category} · {rec.date} · {rec.providerName}
                </p>
                <h3 className="text-base font-semibold text-[#1F181A]">{rec.title}</h3>
                <p className="text-sm text-[#5C5053] max-w-2xl">{rec.summary}</p>
                <p className="text-xs text-[#7A6C6F] tabular-nums">
                  {rec.fileName} ({rec.fileSize}) · {rec.facility}
                </p>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedRecord(rec)}
                  className="px-3.5 py-2 min-h-[40px] text-xs font-semibold text-[#1F181A] bg-[#F4EDE6] hover:bg-[#ECE2D7] border border-[#E4D9CF] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  View Details
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadSummary(rec)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-[#562033] bg-[#F4E7EB] hover:bg-[#EAD5DC] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Download
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Privacy Notice */}
      <section className="bg-[#ECE2D7] border border-[#E4D9CF] rounded-xl p-5 flex items-start gap-3">
        <Lock className="w-5 h-5 text-[#6E2B42] shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <h3 className="text-sm font-semibold text-[#1F181A]">Your Privacy is Protected</h3>
          <p className="text-xs sm:text-sm text-[#5C5053] mt-1 leading-relaxed">
            Medical records on Harmonia are encrypted in transit and at rest under HIPAA-aligned
            safeguards. Only you and the providers on your care team can access your uploaded
            documents.
          </p>
        </div>
      </section>

      {/* Record Detail Modal */}
      {selectedRecord && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F181A]/45 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="record-detail-title"
        >
          <div className="bg-[#FFFCF9] border border-[#E4D9CF] rounded-2xl w-full max-w-lg shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E4D9CF] flex items-center justify-between">
              <h2 id="record-detail-title" className="text-base font-semibold text-[#1F181A]">
                {selectedRecord.title}
              </h2>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                aria-label="Close document preview"
                className="p-2 text-[#5C5053] hover:text-[#1F181A] rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-sm">
              <p className="text-xs font-medium text-[#562033] tabular-nums">
                {selectedRecord.category} · {selectedRecord.date} · {selectedRecord.providerName}
              </p>
              <p className="text-[#5C5053] leading-relaxed">{selectedRecord.summary}</p>
              {selectedRecord.keyFindings && selectedRecord.keyFindings.length > 0 && (
                <div className="bg-[#F4EDE6] border border-[#E4D9CF] rounded-xl p-4 space-y-2">
                  <p className="text-xs font-semibold text-[#1F181A]">Key Clinical Notes</p>
                  <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-[#1F181A]">
                    {selectedRecord.keyFindings.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
              <p className="text-xs text-[#5C5053] tabular-nums">
                Document: {selectedRecord.fileName} ({selectedRecord.fileSize})
              </p>
            </div>
            <div className="px-6 py-4 border-t border-[#E4D9CF] bg-[#F4EDE6] flex justify-end gap-3">
              <button
                type="button"
                onClick={() => handleDownloadSummary(selectedRecord)}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#6E2B42] hover:bg-[#562033] rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Download Summary
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Record Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F181A]/45 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-record-title"
        >
          <div className="bg-[#FFFCF9] border border-[#E4D9CF] rounded-2xl w-full max-w-lg shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E4D9CF] flex items-center justify-between">
              <h2 id="add-record-title" className="text-lg font-semibold text-[#1F181A]">
                Add Medical Record
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Close modal"
                className="p-2 text-[#5C5053] hover:text-[#1F181A] rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateRecord} className="p-6 space-y-4">
              <div>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.txt,.csv"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="w-full py-4 px-4 border border-dashed border-[#6E2B42]/50 bg-[#F4EDE6] hover:bg-[#ECE2D7] rounded-xl text-sm text-[#1F181A] flex flex-col items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-5 h-5 text-[#6E2B42]" aria-hidden="true" />
                  <span className="font-semibold">
                    {attachedFileName ? `Selected: ${attachedFileName}` : 'Choose PDF, image, or lab file'}
                  </span>
                  <span className="text-xs text-[#5C5053]">
                    {attachedFileSize ? `Size: ${attachedFileSize}` : 'Optional — or enter details manually below'}
                  </span>
                </button>
              </div>

              <div>
                <label
                  htmlFor="rec-title"
                  className="block text-xs font-semibold text-[#1F181A] mb-1.5"
                >
                  Document Title
                </label>
                <input
                  id="rec-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Fasting Lipid & Glucose Lab Report"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F4EDE6] border border-[#E4D9CF] rounded-lg focus:outline-none focus:border-[#6E2B42]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="rec-cat"
                    className="block text-xs font-semibold text-[#1F181A] mb-1.5"
                  >
                    Record Type
                  </label>
                  <select
                    id="rec-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as MedicalRecord['category'])}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F4EDE6] border border-[#E4D9CF] rounded-lg focus:outline-none focus:border-[#6E2B42]"
                  >
                    <option value="Lab Result">Lab Result</option>
                    <option value="Care Plan">Care Plan</option>
                    <option value="Prescription">Prescription</option>
                    <option value="Visit Summary">Visit Summary</option>
                    <option value="Immunization">Immunization</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="rec-provider"
                    className="block text-xs font-semibold text-[#1F181A] mb-1.5"
                  >
                    Clinician / Source
                  </label>
                  <input
                    id="rec-provider"
                    type="text"
                    value={providerName}
                    onChange={(e) => setProviderName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F4EDE6] border border-[#E4D9CF] rounded-lg focus:outline-none focus:border-[#6E2B42]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="rec-summary"
                  className="block text-xs font-semibold text-[#1F181A] mb-1.5"
                >
                  Summary / Notes
                </label>
                <textarea
                  id="rec-summary"
                  rows={2}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Key results or notes for your care team..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F4EDE6] border border-[#E4D9CF] rounded-lg focus:outline-none focus:border-[#6E2B42]"
                />
              </div>

              <div className="pt-3 border-t border-[#E4D9CF] flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2.5 min-h-[42px] text-sm font-medium text-[#5C5053] hover:text-[#1F181A] rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 min-h-[42px] text-sm font-semibold text-white bg-[#6E2B42] hover:bg-[#562033] rounded-lg cursor-pointer"
                >
                  Save Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
