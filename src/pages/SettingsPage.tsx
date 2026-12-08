import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  Keyboard,
  Sparkles,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { useAppData } from '../context/AppContext';
import type { AppData } from '../types';
import { formatDuration } from '../utils/calculations';
import { getTodayDateString } from '../utils/date';
import { validateImportPayload } from '../utils/storage';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';

export function SettingsPage() {
  const {
    data,
    updateSettings,
    importAppData,
    clearAllData,
    loadSampleData,
    notify,
  } = useAppData();

  const [displayName, setDisplayName] = useState(data.settings.displayName);
  const [goalHours, setGoalHours] = useState(
    String(Math.floor(data.settings.dailyStudyGoalMinutes / 60))
  );
  const [goalMinutes, setGoalMinutes] = useState(
    String(data.settings.dailyStudyGoalMinutes % 60)
  );
  const [profileError, setProfileError] = useState('');

  // Import state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState('');
  const [pendingImportRaw, setPendingImportRaw] = useState<unknown>(null);
  const [pendingImportPreview, setPendingImportPreview] = useState<AppData | null>(null);

  // Confirm dialogs
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [sampleConfirmOpen, setSampleConfirmOpen] = useState(false);

  // Keep form synced when data is imported or cleared
  useEffect(() => {
    setDisplayName(data.settings.displayName);
    setGoalHours(String(Math.floor(data.settings.dailyStudyGoalMinutes / 60)));
    setGoalMinutes(String(data.settings.dailyStudyGoalMinutes % 60));
  }, [data.settings.displayName, data.settings.dailyStudyGoalMinutes]);

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = displayName.trim();
    if (!trimmedName) {
      setProfileError('Display name cannot be empty.');
      return;
    }

    const h = Number(goalHours || 0);
    const m = Number(goalMinutes || 0);
    if (!Number.isInteger(h) || h < 0 || h > 24 || !Number.isInteger(m) || m < 0 || m > 59) {
      setProfileError('Enter valid hours (0–24) and minutes (0–59).');
      return;
    }
    const totalMinutes = h * 60 + m;
    if (totalMinutes < 15 || totalMinutes > 1440) {
      setProfileError('Daily study goal must be between 15 minutes and 24 hours.');
      return;
    }

    setProfileError('');
    updateSettings({
      displayName: trimmedName,
      dailyStudyGoalMinutes: totalMinutes,
    });
  };

  const handleExportJson = () => {
    try {
      const jsonText = JSON.stringify(data, null, 2);
      const blob = new Blob([jsonText], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `classpulse-backup-${getTodayDateString()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      notify('success', 'Backup JSON downloaded');
    } catch {
      notify('error', 'Failed to export application data.');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError('');
    setPendingImportRaw(null);
    setPendingImportPreview(null);

    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        setImportError('Selected file is not valid JSON.');
        return;
      }

      const validation = validateImportPayload(parsed);
      if (!validation.ok) {
        setImportError(validation.error);
        return;
      }

      setPendingImportRaw(parsed);
      setPendingImportPreview(validation.data);
    } catch {
      setImportError('Could not read the selected file.');
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const confirmImport = () => {
    if (!pendingImportRaw) return;
    const res = importAppData(pendingImportRaw);
    if (res.ok) {
      setPendingImportRaw(null);
      setPendingImportPreview(null);
      setImportError('');
    } else {
      setImportError(res.error);
    }
  };

  const hasExistingData =
    data.tasks.length > 0 ||
    data.subjects.length > 0 ||
    data.studySessions.length > 0 ||
    data.attendance.length > 0 ||
    data.exams.length > 0;

  return (
    <div className="space-y-6 max-w-4xl animate-fade-slide-up">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Settings</h1>
        <p className="text-sm text-slate-500 mt-1">
          Personalize your profile, adjust daily goals, and manage LocalStorage backups.
        </p>
      </div>

      {/* Profile & Study Goal */}
      <section className="bg-white rounded-2xl p-6 border border-[#E8E4EF] shadow-xs">
        <div className="flex items-center gap-2.5 mb-5">
          <div className="w-9 h-9 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center">
            <User className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Profile &amp; Daily Goal</h2>
            <p className="text-xs text-slate-500">
              Changes persist across page reloads automatically.
            </p>
          </div>
        </div>

        <form onSubmit={handleProfileSave} className="space-y-4">
          {profileError && (
            <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
              {profileError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="settings-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Display Name <span className="text-rose-500">*</span>
              </label>
              <input
                id="settings-name"
                type="text"
                maxLength={60}
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  if (profileError) setProfileError('');
                }}
                placeholder="Your name"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E8E4EF] rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/40"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                Daily Study Goal (currently {formatDuration(data.settings.dailyStudyGoalMinutes)})
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="relative">
                  <input
                    id="settings-goal-hours"
                    aria-label="Daily study goal hours"
                    type="number"
                    min="0"
                    max="24"
                    value={goalHours}
                    onChange={(e) => {
                      setGoalHours(e.target.value);
                      if (profileError) setProfileError('');
                    }}
                    className="w-full px-3 py-2.5 pr-10 text-sm bg-[#FAF8F5] border border-[#E8E4EF] rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                    hrs
                  </span>
                </div>
                <div className="relative">
                  <input
                    id="settings-goal-mins"
                    aria-label="Daily study goal minutes"
                    type="number"
                    min="0"
                    max="59"
                    value={goalMinutes}
                    onChange={(e) => {
                      setGoalMinutes(e.target.value);
                      if (profileError) setProfileError('');
                    }}
                    className="w-full px-3 py-2.5 pr-11 text-sm bg-[#FAF8F5] border border-[#E8E4EF] rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                    mins
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-700 rounded-xl shadow-sm shadow-violet-600/20 cursor-pointer"
            >
              Save Settings
            </button>
          </div>
        </form>
      </section>

      {/* Data Backup, Import & Reset */}
      <section className="bg-white rounded-2xl p-6 border border-[#E8E4EF] shadow-xs space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#4F6DF5] flex items-center justify-center">
            <Database className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Data Management &amp; Backups</h2>
            <p className="text-xs text-slate-500">
              Currently stored: {data.tasks.length} tasks, {data.subjects.length} subjects,{' '}
              {data.studySessions.length} sessions, {data.attendance.length} attendance records,{' '}
              {data.exams.length} exams.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Export */}
          <div className="p-4 rounded-xl border border-[#EFEBF5] bg-[#FAF8F5] flex flex-col justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Export Data as JSON</h3>
              <p className="text-xs text-slate-500 mt-1">
                Download a complete snapshot of your tasks, study logs, attendance, exams, and settings.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-violet-700 bg-white border border-violet-200 hover:bg-violet-50 rounded-xl transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export JSON Backup</span>
            </button>
          </div>

          {/* Import */}
          <div className="p-4 rounded-xl border border-[#EFEBF5] bg-[#FAF8F5] flex flex-col justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Import JSON Backup</h3>
              <p className="text-xs text-slate-500 mt-1">
                Restore from a previously exported ClassPulse `.json` file with schema validation.
              </p>
            </div>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                aria-label="Choose JSON backup file to import"
                className="hidden"
                id="import-json-input"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>Select JSON File</span>
              </button>
            </div>
          </div>
        </div>

        {importError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700"
          >
            Import failed: {importError}
          </div>
        )}

        {pendingImportPreview && (
          <div className="p-4 rounded-xl bg-violet-50 border border-violet-200 space-y-3">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-violet-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-violet-950">
                  Valid ClassPulse backup detected
                </p>
                <p className="text-xs text-violet-800 mt-0.5">
                  Contains {pendingImportPreview.tasks.length} tasks,{' '}
                  {pendingImportPreview.subjects.length} subjects,{' '}
                  {pendingImportPreview.studySessions.length} study sessions,{' '}
                  {pendingImportPreview.attendance.length} attendance records, and{' '}
                  {pendingImportPreview.exams.length} exams for &quot;
                  {pendingImportPreview.settings.displayName}&quot;.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setPendingImportRaw(null);
                  setPendingImportPreview(null);
                }}
                className="px-3.5 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmImport}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-700 rounded-lg cursor-pointer"
              >
                Confirm &amp; Restore Data
              </button>
            </div>
          </div>
        )}

        {/* Optional Sample Data & Clear All */}
        <div className="pt-4 border-t border-[#EFEBF5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={() => {
                if (hasExistingData) {
                  setSampleConfirmOpen(true);
                } else {
                  loadSampleData();
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-violet-700 bg-[#F3EEFF] hover:bg-violet-100 rounded-xl transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Load Optional Sample Data</span>
            </button>
            <span className="text-xs text-slate-400">
              Preview with realistic student entries (optional)
            </span>
          </div>

          <button
            type="button"
            onClick={() => setClearConfirmOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear All Data</span>
          </button>
        </div>
      </section>

      {/* Keyboard Shortcuts Reference */}
      <section className="bg-white rounded-2xl p-6 border border-[#E8E4EF] shadow-xs">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-9 h-9 rounded-xl bg-[#F3EEFF] text-violet-600 flex items-center justify-center">
            <Keyboard className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Keyboard Shortcuts</h2>
            <p className="text-xs text-slate-500">Navigate ClassPulse quickly without leaving the keyboard.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {[
            { keys: 'Ctrl / Cmd + K', desc: 'Open global search across tasks, subjects & exams' },
            { keys: 'Escape', desc: 'Close active modal, search palette, or menu' },
            { keys: 'Enter', desc: 'Submit active form or open selected search result' },
            { keys: 'Tab / Shift + Tab', desc: 'Move focus between interactive controls' },
          ].map((shortcut) => (
            <div
              key={shortcut.keys}
              className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#FAF8F5] border border-[#EFEBF5]"
            >
              <span className="text-slate-600">{shortcut.desc}</span>
              <kbd className="shrink-0 px-2 py-1 font-semibold text-slate-700 bg-white border border-slate-200 rounded-md">
                {shortcut.keys}
              </kbd>
            </div>
          ))}
        </div>
      </section>

      {/* Clear All Data Confirmation */}
      <ConfirmDialog
        isOpen={clearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        onConfirm={clearAllData}
        title="Clear All Application Data"
        message="This will permanently erase all tasks, subjects, study sessions, attendance records, exams, and reset your settings to defaults. Export a JSON backup first if you want to keep a copy."
        confirmLabel="Yes, Clear Everything"
      />

      {/* Load Sample Data Confirmation */}
      <ConfirmDialog
        isOpen={sampleConfirmOpen}
        onClose={() => setSampleConfirmOpen(false)}
        onConfirm={loadSampleData}
        title="Replace Existing Data with Sample Data?"
        message="You already have saved data. Loading optional sample data will replace your current records to avoid mixing sample and personal data."
        confirmLabel="Replace with Sample Data"
        variant="warning"
      />
    </div>
  );
}
