import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  History,
  Settings,
  Share,
  Syringe,
  WifiOff,
  X,
} from 'lucide-react';
import { DeductionHistory } from './components/DeductionHistory';
import { QrDataViewer } from './components/QrDataViewer';
import { QrScannerPanel } from './components/QrScannerPanel';
import { SampleQrModal } from './components/SampleQrModal';
import { SettingsModal } from './components/SettingsModal';
import type {
  AppSettings,
  DeductionRecord,
  ParsedVaccineData,
} from './types/vaccine';
import { parseVaccineQr } from './utils/qrParser';
import { playBeep } from './utils/sound';
import {
  loadHistory,
  loadSettings,
  makeBatchKey,
  saveHistory,
  saveSettings,
} from './utils/storage';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function App() {
  const [settings, setSettings] = useState<AppSettings>(() => ({
    ...loadSettings(),
    autoDeduct: false,
  }));
  const [history, setHistory] = useState<DeductionRecord[]>(() => loadHistory());

  const [currentParsed, setCurrentParsed] = useState<ParsedVaccineData | null>(
    null
  );
  const [lastFeedback, setLastFeedback] = useState<string | null>(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isSampleOpen, setIsSampleOpen] = useState(false);

  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  const lastScanRef = useRef<{ raw: string; at: number } | null>(null);

  const isIos = useMemo(() => {
    if (typeof navigator === 'undefined') return false;
    return /iphone|ipad|ipod/i.test(navigator.userAgent);
  }, []);

  const isStandalone = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone ===
        true
    );
  }, []);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => setInstallPrompt(null);
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const handleInstallApp = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setInstallPrompt(null);
      }
      return;
    }
    if (isIos && !isStandalone) {
      setShowIosGuide(true);
    }
  };

  const handleScan = (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed) return;

    const now = Date.now();
    const cooldownMs = settings.preventDuplicateScanSeconds * 1000;
    if (
      cooldownMs > 0 &&
      lastScanRef.current &&
      lastScanRef.current.raw === trimmed &&
      now - lastScanRef.current.at < cooldownMs
    ) {
      return;
    }
    lastScanRef.current = { raw: trimmed, at: now };

    const parsed = parseVaccineQr(trimmed, settings);
    setCurrentParsed(parsed);
    setLastFeedback(null);

    if (settings.soundOnScan) {
      playBeep(parsed.expiryStatus === 'expired' ? 'warning' : 'success');
    }
  };

  const handleConfirmDeduct = (payload: {
    vaccineName: string;
    lotNumber: string;
    expiryDate: string;
    deductQty: number;
    note: string;
    parsedData: ParsedVaccineData;
  }) => {
    const { vaccineName, lotNumber, expiryDate, deductQty, note, parsedData } =
      payload;
    const batchKey = makeBatchKey(vaccineName, lotNumber);
    const record: DeductionRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      batchKey,
      vaccineName,
      lotNumber,
      expiryDate,
      deductedQty: deductQty,
      unitLabel: settings.unitLabel,
      note: note || undefined,
      rawQr: parsedData.raw,
      format: parsedData.format,
      allEntries: parsedData.allEntries,
      undone: false,
    };

    setHistory((prev) => [record, ...prev]);
    setLastFeedback(
      `ตัดสต็อคแล้ว: ${vaccineName} (Lot: ${lotNumber}) -${deductQty} ${settings.unitLabel}`
    );
  };

  const handleUndoRecord = (recordId: string) => {
    setHistory((prev) =>
      prev.map((r) => (r.id === recordId ? { ...r, undone: true } : r))
    );
  };

  const handleInspectRecord = (record: DeductionRecord) => {
    const parsed = parseVaccineQr(record.rawQr, settings);
    setCurrentParsed(parsed);
    setLastFeedback(null);
    setIsHistoryOpen(false);
  };

  const activeCount = useMemo(
    () => history.filter((r) => !r.undone).length,
    [history]
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Compact Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white shadow-xs">
              <Syringe className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900">
                สแกน QR ตัดสต็อควัคซีน
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {isOffline && (
              <span className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800">
                <WifiOff className="h-3.5 w-3.5" />
                ออฟไลน์
              </span>
            )}

            {(installPrompt || (isIos && !isStandalone)) && (
              <button
                type="button"
                onClick={() => void handleInstallApp()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-500"
              >
                <Download className="h-3.5 w-3.5" />
                ติดตั้งแอป
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsHistoryOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <History className="h-3.5 w-3.5" />
              <span>ประวัติ ({activeCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              title="ตั้งค่า"
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Focused Main Workspace: Scan + Vaccine Info & Deduct Button */}
      <main className="mx-auto max-w-5xl px-4 py-5 sm:px-6">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <QrScannerPanel
              onScan={handleScan}
              onOpenSampleModal={() => setIsSampleOpen(true)}
            />
          </div>

          <div className="lg:col-span-7">
            <QrDataViewer
              parsedData={currentParsed}
              settings={settings}
              lastDeductedFeedback={lastFeedback}
              onConfirmDeduct={handleConfirmDeduct}
              onClearCurrent={() => {
                setCurrentParsed(null);
                setLastFeedback(null);
              }}
            />
          </div>
        </div>
      </main>

      {/* History Modal */}
      {isHistoryOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-slate-50 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-3.5">
              <span className="text-sm font-bold text-slate-900">
                ประวัติการตัดสต็อค
              </span>
              <button
                type="button"
                onClick={() => setIsHistoryOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-4">
              <DeductionHistory
                records={history}
                onInspectRecord={handleInspectRecord}
                onUndoRecord={handleUndoRecord}
                onClearHistory={() => {
                  setHistory([]);
                  setLastFeedback(null);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      <SettingsModal
        key={isSettingsOpen ? 'settings-open' : 'settings-closed'}
        isOpen={isSettingsOpen}
        settings={settings}
        onSave={setSettings}
        onClose={() => setIsSettingsOpen(false)}
      />

      {/* Sample QR Modal */}
      <SampleQrModal
        isOpen={isSampleOpen}
        onClose={() => setIsSampleOpen(false)}
        onSimulateScan={handleScan}
      />

      {/* iOS Install Guide */}
      {showIosGuide && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-4 sm:items-center">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                ติดตั้งแอปบน iPhone / iPad
              </h3>
              <button
                type="button"
                onClick={() => setShowIosGuide(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ol className="space-y-2 text-xs text-slate-600">
              <li className="flex items-center gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-50 font-semibold text-teal-700">
                  1
                </span>
                <span>
                  กดปุ่ม{' '}
                  <Share className="inline h-3.5 w-3.5 text-teal-600" />{' '}
                  <strong>แชร์ (Share)</strong> ที่แถบด้านล่างของ Safari
                </span>
              </li>
              <li className="flex items-center gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-50 font-semibold text-teal-700">
                  2
                </span>
                <span>
                  เลื่อนลงแล้วเลือก{' '}
                  <strong>เพิ่มไปยังหน้าจอโฮม (Add to Home Screen)</strong>
                </span>
              </li>
              <li className="flex items-center gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-50 font-semibold text-teal-700">
                  3
                </span>
                <span>
                  กด <strong>เพิ่ม (Add)</strong> เพื่อใช้งานเป็นแอปเต็มหน้าจอ
                </span>
              </li>
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
