import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  Camera,
  CameraOff,
  ImagePlus,
  Keyboard,
  RefreshCw,
  ScanLine,
  Sparkles,
} from 'lucide-react';

type ScannerMode = 'camera' | 'upload' | 'manual';

interface CameraDevice {
  id: string;
  label: string;
}

interface QrScannerPanelProps {
  onScan: (rawText: string) => void;
  onOpenSampleModal: () => void;
}

export const QrScannerPanel: React.FC<QrScannerPanelProps> = ({
  onScan,
  onOpenSampleModal,
}) => {
  const [mode, setMode] = useState<ScannerMode>('camera');
  const [cameras, setCameras] = useState<CameraDevice[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const [isScanning, setIsScanning] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [manualInput, setManualInput] = useState('');
  const [keepFocus, setKeepFocus] = useState(true);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const manualInputRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  const stopCamera = async () => {
    const scanner = scannerRef.current;
    if (!scanner) return;
    try {
      if (scanner.isScanning) {
        await scanner.stop();
      }
      scanner.clear();
    } catch {
      // Ignore stop errors if already stopped
    } finally {
      scannerRef.current = null;
      setIsScanning(false);
    }
  };

  const startCamera = async (cameraId?: string) => {
    setCameraError(null);
    await stopCamera();

    try {
      const devices = await Html5Qrcode.getCameras();
      setCameras(devices);

      if (devices.length === 0) {
        setCameraError('ไม่พบกล้องในอุปกรณ์นี้ — คุณสามารถอัปโหลดรูป QR หรือใช้โหมดวางข้อความ/เครื่องสแกน USB ได้');
        return;
      }

      const preferred =
        cameraId ||
        selectedCameraId ||
        devices.find((d) => /back|rear|environment/i.test(d.label))?.id ||
        devices[0].id;

      setSelectedCameraId(preferred);

      const html5Qr = new Html5Qrcode('qr-reader');
      scannerRef.current = html5Qr;

      await html5Qr.start(
        preferred,
        {
          fps: 10,
          qrbox: { width: 240, height: 240 },
          aspectRatio: 1.0,
        },
        (decodedText) => {
          onScanRef.current(decodedText);
        },
        () => {
          // Per-frame scan misses are expected; ignore quietly
        }
      );

      setIsScanning(true);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'ไม่สามารถเปิดกล้องได้';
      setCameraError(
        `ไม่สามารถเปิดกล้องได้ (${message}) — กรุณาอนุญาตการใช้กล้อง หรือสลับไปใช้อัปโหลดรูป / วางข้อความ`
      );
      setIsScanning(false);
    }
  };

  useEffect(() => {
    return () => {
      void stopCamera();
    };
  }, []);

  useEffect(() => {
    if (mode !== 'camera') {
      void stopCamera();
    }
    if (mode === 'manual' && keepFocus) {
      manualInputRef.current?.focus();
    }
  }, [mode, keepFocus]);

  const handleFileUpload = async (file: File) => {
    setUploadError(null);
    const tempId = 'qr-file-reader-hidden';
    const scanner = new Html5Qrcode(tempId);
    try {
      const decoded = await scanner.scanFile(file, true);
      onScanRef.current(decoded);
    } catch {
      setUploadError('ไม่พบ QR Code ในรูปภาพนี้ กรุณาลองรูปที่ชัดขึ้น');
    } finally {
      try {
        scanner.clear();
      } catch {
        // ignore
      }
    }
  };

  const handleManualSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = manualInput.trim();
    if (!trimmed) return;
    onScanRef.current(trimmed);
    setManualInput('');
    if (keepFocus) {
      manualInputRef.current?.focus();
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <ScanLine className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              สแกน QR Code วัคซีน
            </h2>
            <p className="text-xs text-slate-500">
              รองรับกล้อง, รูปภาพ, และเครื่องสแกน USB/Bluetooth
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenSampleModal}
          className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50/70 px-3 py-1.5 text-xs font-medium text-teal-800 transition hover:bg-teal-100"
        >
          <Sparkles className="h-3.5 w-3.5" />
          QR ตัวอย่างสำหรับทดสอบ
        </button>
      </div>

      {/* Mode Switcher */}
      <div className="mb-4 grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => setMode('camera')}
          className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium transition sm:text-sm ${
            mode === 'camera'
              ? 'bg-white text-teal-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Camera className="h-4 w-4" />
          <span>กล้อง</span>
        </button>
        <button
          type="button"
          onClick={() => setMode('upload')}
          className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium transition sm:text-sm ${
            mode === 'upload'
              ? 'bg-white text-teal-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <ImagePlus className="h-4 w-4" />
          <span>อัปโหลดรูป</span>
        </button>
        <button
          type="button"
          onClick={() => setMode('manual')}
          className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium transition sm:text-sm ${
            mode === 'manual'
              ? 'bg-white text-teal-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Keyboard className="h-4 w-4" />
          <span>วาง / สแกน USB</span>
        </button>
      </div>

      {/* Camera Mode */}
      {mode === 'camera' && (
        <div className="space-y-3">
          <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-950">
            <div id="qr-reader" className="min-h-[260px] w-full" />
            {!isScanning && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-900/90 p-6 text-center text-white">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-teal-500/20 text-teal-300">
                  <Camera className="h-7 w-7" />
                </div>
                <div className="max-w-xs space-y-1">
                  <p className="text-sm font-medium">
                    กดปุ่มด้านล่างเพื่อเปิดกล้องสแกน QR
                  </p>
                  <p className="text-xs text-slate-400">
                    ส่อง QR Code บนกล่องหรือขวดวัคซีนให้อยู่ในกรอบ
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void startCamera()}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-teal-500"
                >
                  <Camera className="h-4 w-4" />
                  เริ่มสแกนด้วยกล้อง
                </button>
              </div>
            )}
          </div>

          {cameraError && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              {cameraError}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            {cameras.length > 1 && (
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-500">กล้อง:</label>
                <select
                  value={selectedCameraId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSelectedCameraId(nextId);
                    if (isScanning) {
                      void startCamera(nextId);
                    }
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
                >
                  {cameras.map((cam, idx) => (
                    <option key={cam.id} value={cam.id}>
                      {cam.label || `Camera ${idx + 1}`}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="ml-auto flex items-center gap-2">
              {isScanning ? (
                <>
                  <button
                    type="button"
                    onClick={() => void startCamera(selectedCameraId)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    รีสตาร์ทกล้อง
                  </button>
                  <button
                    type="button"
                    onClick={() => void stopCamera()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                  >
                    <CameraOff className="h-3.5 w-3.5" />
                    ปิดกล้อง
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => void startCamera()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-500"
                >
                  <Camera className="h-3.5 w-3.5" />
                  เปิดกล้อง
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Upload Image Mode */}
      {mode === 'upload' && (
        <div className="space-y-3">
          <div id="qr-file-reader-hidden" className="hidden" />
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const file = e.dataTransfer.files?.[0];
              if (file) void handleFileUpload(file);
            }}
            className="flex min-h-[220px] cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center transition hover:border-teal-400 hover:bg-teal-50/40"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-teal-600 shadow-sm">
              <ImagePlus className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-800">
                คลิกเลือกรูปภาพ QR Code หรือลากไฟล์มาวาง
              </p>
              <p className="mt-1 text-xs text-slate-500">
                รองรับไฟล์ PNG, JPG, WEBP
              </p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  void handleFileUpload(file);
                  e.target.value = '';
                }
              }}
            />
          </label>
          {uploadError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              {uploadError}
            </div>
          )}
        </div>
      )}

      {/* Manual / Hardware USB Scanner Mode */}
      {mode === 'manual' && (
        <form onSubmit={handleManualSubmit} className="space-y-3">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-medium text-slate-700">
                วางข้อมูลจาก QR หรือยิงด้วยเครื่องสแกน (กด Enter เพื่ออ่านข้อมูล)
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-slate-500">
                <input
                  type="checkbox"
                  checked={keepFocus}
                  onChange={(e) => setKeepFocus(e.target.checked)}
                  className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                />
                โฟกัสช่องรับค่าอัตโนมัติ
              </label>
            </div>
            <textarea
              ref={manualInputRef}
              rows={4}
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleManualSubmit();
                }
              }}
              placeholder={
                'ตัวอย่าง: {"vaccine":"Comirnaty","lot":"LOT2401","exp":"2027-06-30","doses":6}\nหรือ VAC:Flu|LOT:FL99|EXP:2027-03-15'
              }
              className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 font-mono text-xs text-slate-800 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-slate-400">
              Shift+Enter เพื่อขึ้นบรรทัดใหม่
            </span>
            <button
              type="submit"
              disabled={!manualInput.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-teal-500 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ScanLine className="h-4 w-4" />
              อ่านข้อมูล QR
            </button>
          </div>
        </form>
      )}
    </section>
  );
};
