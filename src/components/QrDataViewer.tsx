import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Edit3,
  Minus,
  PackageMinus,
  Plus,
  QrCode,
  ShieldAlert,
  Tag,
} from 'lucide-react';
import type {
  AppSettings,
  ExpiryStatus,
  ParsedVaccineData,
  QrFormatType,
  StockBatch,
} from '../types/vaccine';
import { evaluateExpiry } from '../utils/qrParser';

interface QrDataViewerProps {
  parsedData: ParsedVaccineData | null;
  settings: AppSettings;
  matchedBatch?: StockBatch;
  lastDeductedFeedback?: string | null;
  onConfirmDeduct: (payload: {
    vaccineName: string;
    lotNumber: string;
    expiryDate: string;
    deductQty: number;
    note: string;
    parsedData: ParsedVaccineData;
  }) => void;
  onClearCurrent: () => void;
}

const FORMAT_LABELS: Record<QrFormatType, string> = {
  json: 'JSON',
  gs1: 'GS1 Barcode',
  'url-params': 'URL Query',
  'key-value': 'Key-Value',
  positional: 'Delimited',
  raw: 'Raw Text',
};

function ExpiryBadge({
  status,
  daysUntilExpiry,
}: {
  status: ExpiryStatus;
  daysUntilExpiry?: number;
}) {
  if (status === 'expired') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
        <ShieldAlert className="h-3.5 w-3.5" />
        หมดอายุแล้ว ({Math.abs(daysUntilExpiry ?? 0)} วัน)
      </span>
    );
  }
  if (status === 'expiring-soon') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
        <AlertTriangle className="h-3.5 w-3.5" />
        ใกล้หมดอายุ (อีก {daysUntilExpiry} วัน)
      </span>
    );
  }
  if (status === 'valid') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
        <CheckCircle2 className="h-3.5 w-3.5" />
        ยังไม่หมดอายุ (อีก {daysUntilExpiry} วัน)
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
      ไม่พบวันหมดอายุ
    </span>
  );
}

export const QrDataViewer: React.FC<QrDataViewerProps> = ({
  parsedData,
  settings,
  matchedBatch,
  lastDeductedFeedback,
  onConfirmDeduct,
  onClearCurrent,
}) => {
  const [vaccineName, setVaccineName] = useState('');
  const [lotNumber, setLotNumber] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [deductQty, setDeductQty] = useState<number>(settings.defaultDeductQty);
  const [note, setNote] = useState('');
  const [isEditingFields, setIsEditingFields] = useState(false);
  const [showRaw, setShowRaw] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!parsedData) return;
    setVaccineName(parsedData.vaccineName);
    setLotNumber(parsedData.lotNumber);
    setExpiryDate(parsedData.expiryDate);
    setDeductQty(
      settings.preferQrQty && parsedData.dosesInQr
        ? parsedData.dosesInQr
        : settings.defaultDeductQty
    );
    setNote('');
    setIsEditingFields(false);
  }, [parsedData, settings.defaultDeductQty, settings.preferQrQty]);

  if (!parsedData) {
    return (
      <section className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/70 p-8 text-center">
        <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
          <QrCode className="h-7 w-7" />
        </div>
        <h3 className="text-base font-semibold text-slate-800">
          รอรับข้อมูลจาก QR Code
        </h3>
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
          สแกน QR Code จากกล้อง อัปโหลดรูปภาพ หรือยิงจากเครื่องสแกน
          ระบบจะถอดข้อมูลภายใน QR แสดงรายละเอียดทั้งหมด
          และพร้อมให้คุณตรวจสอบก่อนตัดสต็อคทันที
        </p>
      </section>
    );
  }

  const liveExpiry = evaluateExpiry(expiryDate, settings.expiringSoonDays);

  const handleCopyRaw = async () => {
    try {
      await navigator.clipboard.writeText(parsedData.raw);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };

  const handleDeduct = () => {
    onConfirmDeduct({
      vaccineName: vaccineName.trim() || 'ไม่ระบุชื่อวัคซีน',
      lotNumber: lotNumber.trim() || 'NO-LOT',
      expiryDate: expiryDate.trim(),
      deductQty: Math.max(1, deductQty),
      note: note.trim(),
      parsedData,
    });
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-700">
              <Tag className="h-3 w-3" />
              รูปแบบ: {FORMAT_LABELS[parsedData.format]}
            </span>
            <ExpiryBadge
              status={liveExpiry.status}
              daysUntilExpiry={liveExpiry.daysUntilExpiry}
            />
          </div>
          <h2 className="mt-2 text-lg font-bold text-slate-900">
            {vaccineName || 'ไม่ระบุชื่อวัคซีน'}
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsEditingFields((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              isEditingFields
                ? 'border-teal-300 bg-teal-50 text-teal-700'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Edit3 className="h-3.5 w-3.5" />
            {isEditingFields ? 'เสร็จสิ้น' : 'แก้ไขข้อมูลก่อนตัด'}
          </button>
          <button
            type="button"
            onClick={onClearCurrent}
            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-700"
          >
            ล้าง
          </button>
        </div>
      </div>

      {/* Feedback Banner (just deducted) */}
      {lastDeductedFeedback && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{lastDeductedFeedback}</span>
          </div>
          <button
            type="button"
            onClick={onClearCurrent}
            className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-500"
          >
            สแกนรายการถัดไป
          </button>
        </div>
      )}

      {/* Expired Warning */}
      {liveExpiry.status === 'expired' && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <div>
            <p className="font-semibold">คำเตือน: วัคซีนล็อตนี้หมดอายุแล้ว</p>
            <p className="mt-0.5 text-rose-700">
              กรุณาตรวจสอบวันหมดอายุบนขวดจริงก่อนใช้งานหรือตัดสต็อค
            </p>
          </div>
        </div>
      )}

      {/* Primary Fields Grid */}
      {isEditingFields ? (
        <div className="mb-4 grid grid-cols-1 gap-3 rounded-xl border border-teal-100 bg-teal-50/30 p-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-600">
              ชื่อวัคซีน
            </label>
            <input
              type="text"
              value={vaccineName}
              onChange={(e) => setVaccineName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-600">
              Lot Number
            </label>
            <input
              type="text"
              value={lotNumber}
              onChange={(e) => setLotNumber(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-teal-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-600">
              วันหมดอายุ (เช่น YYYY-MM-DD)
            </label>
            <input
              type="text"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              placeholder="2027-06-30"
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-teal-500 focus:outline-none"
            />
          </div>
        </div>
      ) : (
        <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="text-[11px] text-slate-500">Lot / Batch</div>
            <div className="mt-0.5 truncate font-mono text-sm font-semibold text-slate-900">
              {lotNumber || '-'}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="text-[11px] text-slate-500">วันหมดอายุ (EXP)</div>
            <div className="mt-0.5 truncate font-mono text-sm font-semibold text-slate-900">
              {expiryDate || '-'}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="text-[11px] text-slate-500">ผู้ผลิต / แบรนด์</div>
            <div className="mt-0.5 truncate text-sm font-medium text-slate-900">
              {parsedData.manufacturer || '-'}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="text-[11px] text-slate-500">
              {matchedBatch ? 'คงเหลือในระบบ' : 'จำนวนใน QR'}
            </div>
            <div className="mt-0.5 text-sm font-semibold text-slate-900">
              {matchedBatch
                ? `${matchedBatch.remainingQty} ${matchedBatch.unitLabel}`
                : parsedData.dosesInQr
                  ? `${parsedData.dosesInQr} ${settings.unitLabel}`
                  : '-'}
            </div>
          </div>
        </div>
      )}

      {/* All Extracted Fields from QR */}
      <div className="mb-4 rounded-xl border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-3 py-2">
          <span className="text-xs font-semibold text-slate-700">
            ข้อมูลทั้งหมดใน QR Code ({parsedData.allEntries.length} รายการ)
          </span>
          <button
            type="button"
            onClick={() => setShowRaw((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 hover:underline"
          >
            {showRaw ? 'ซ่อน Raw' : 'ดู Raw QR'}
            {showRaw ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        <div className="max-h-48 divide-y divide-slate-100 overflow-y-auto">
          {parsedData.allEntries.map((entry, idx) => (
            <div
              key={`${entry.key}-${idx}`}
              className="flex items-start justify-between gap-3 px-3 py-2 text-xs"
            >
              <div className="flex items-center gap-1.5 text-slate-500">
                <span className="font-mono font-medium text-slate-700">
                  {entry.key}
                </span>
                {entry.mappedTo && (
                  <span className="rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-medium text-teal-700">
                    {entry.mappedTo}
                  </span>
                )}
              </div>
              <span className="break-all text-right font-mono text-slate-900">
                {entry.value}
              </span>
            </div>
          ))}
        </div>

        {showRaw && (
          <div className="border-t border-slate-200 bg-slate-900 p-3 text-slate-100">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-wider text-slate-400">
                Raw QR Payload
              </span>
              <button
                type="button"
                onClick={() => void handleCopyRaw()}
                className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-200 hover:bg-slate-700"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-400" />
                    คัดลอกแล้ว
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    คัดลอก
                  </>
                )}
              </button>
            </div>
            <pre className="max-h-28 overflow-auto whitespace-pre-wrap break-all font-mono text-[11px] text-slate-200">
              {parsedData.raw}
            </pre>
          </div>
        )}
      </div>

      {/* Stock Deduction Action Box */}
      <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-3.5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-slate-800">
                จำนวนที่ต้องการตัดสต็อค ({settings.unitLabel})
              </label>
              <div className="flex items-center gap-1">
                {[1, 2, 5, 10].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setDeductQty(preset)}
                    className={`rounded-md px-2 py-0.5 text-xs font-medium transition ${
                      deductQty === preset
                        ? 'bg-teal-600 text-white'
                        : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-xl border border-slate-300 bg-white">
                <button
                  type="button"
                  onClick={() => setDeductQty((q) => Math.max(1, q - 1))}
                  className="px-2.5 py-2 text-slate-600 hover:bg-slate-100"
                  aria-label="ลดจำนวน"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <input
                  type="number"
                  min={1}
                  value={deductQty}
                  onChange={(e) =>
                    setDeductQty(Math.max(1, Number(e.target.value) || 1))
                  }
                  className="w-16 border-x border-slate-200 py-1.5 text-center font-mono text-sm font-semibold text-slate-900 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setDeductQty((q) => q + 1)}
                  className="px-2.5 py-2 text-slate-600 hover:bg-slate-100"
                  aria-label="เพิ่มจำนวน"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="หมายเหตุ (เช่น ห้องฉีด 1, ผู้รับวัคซีน) — ไม่บังคับ"
                className="min-w-[180px] flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleDeduct}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-500 active:scale-[0.99]"
          >
            <PackageMinus className="h-4 w-4" />
            ตัดสต็อค ({deductQty} {settings.unitLabel})
          </button>
        </div>
      </div>
    </section>
  );
};
