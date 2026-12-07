import React, { useMemo, useState } from 'react';
import {
  Download,
  Eye,
  FileJson,
  History,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import type { DeductionRecord } from '../types/vaccine';
import { exportHistoryToCsv, triggerFileDownload } from '../utils/storage';

interface DeductionHistoryProps {
  records: DeductionRecord[];
  onInspectRecord: (record: DeductionRecord) => void;
  onUndoRecord: (recordId: string) => void;
  onClearHistory: () => void;
}

export const DeductionHistory: React.FC<DeductionHistoryProps> = ({
  records,
  onInspectRecord,
  onUndoRecord,
  onClearHistory,
}) => {
  const [query, setQuery] = useState('');
  const [showUndone, setShowUndone] = useState(true);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records.filter((r) => {
      if (!showUndone && r.undone) return false;
      if (!q) return true;
      return (
        r.vaccineName.toLowerCase().includes(q) ||
        r.lotNumber.toLowerCase().includes(q) ||
        (r.note ?? '').toLowerCase().includes(q) ||
        r.rawQr.toLowerCase().includes(q)
      );
    });
  }, [records, query, showUndone]);

  const handleExportCsv = () => {
    const csv = exportHistoryToCsv(records);
    const stamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(csv, `vaccine-deduction-log-${stamp}.csv`, 'text/csv;charset=utf-8;');
  };

  const handleExportJson = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(
      JSON.stringify(records, null, 2),
      `vaccine-deduction-log-${stamp}.json`,
      'application/json'
    );
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
            <History className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              ประวัติการสแกน & ตัดสต็อค
            </h2>
            <p className="text-xs text-slate-500">
              ทั้งหมด {records.length} รายการ (กดดูข้อมูล QR ย้อนหลังหรือยกเลิกได้)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={records.length === 0}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
          <button
            type="button"
            disabled={records.length === 0}
            onClick={handleExportJson}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <FileJson className="h-3.5 w-3.5" />
            JSON
          </button>
          {records.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              ล้างประวัติ
            </button>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาชื่อวัคซีน, Lot, หมายเหตุ..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none"
          />
        </div>
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-600">
          <input
            type="checkbox"
            checked={showUndone}
            onChange={(e) => setShowUndone(e.target.checked)}
            className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
          />
          แสดงรายการที่ยกเลิกแล้ว
        </label>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-xs text-slate-400">
          {records.length === 0
            ? 'ยังไม่มีประวัติการตัดสต็อควัคซีน'
            : 'ไม่พบรายการที่ตรงกับคำค้นหา'}
        </div>
      ) : (
        <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
          {filtered.map((record) => {
            const timeLabel = new Date(record.timestamp).toLocaleString('th-TH', {
              dateStyle: 'short',
              timeStyle: 'short',
            });

            return (
              <div
                key={record.id}
                className={`flex flex-col gap-2 p-3 transition sm:flex-row sm:items-center sm:justify-between ${
                  record.undone ? 'bg-slate-50/70 opacity-65' : 'hover:bg-slate-50'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-sm font-semibold ${
                        record.undone
                          ? 'text-slate-500 line-through'
                          : 'text-slate-900'
                      }`}
                    >
                      {record.vaccineName}
                    </span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-700">
                      Lot: {record.lotNumber}
                    </span>
                    {record.expiryDate && (
                      <span className="font-mono text-[11px] text-slate-500">
                        EXP: {record.expiryDate}
                      </span>
                    )}
                    {record.undone && (
                      <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                        ยกเลิกแล้ว
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                    <span>{timeLabel}</span>
                    {record.note && (
                      <span className="text-slate-600">• {record.note}</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 sm:justify-end">
                  <span
                    className={`rounded-lg px-2.5 py-1 font-mono text-xs font-semibold ${
                      record.undone
                        ? 'bg-slate-200 text-slate-500'
                        : 'bg-teal-50 text-teal-800'
                    }`}
                  >
                    -{record.deductedQty} {record.unitLabel}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onInspectRecord(record)}
                      title="ดูข้อมูลใน QR"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      ดู QR
                    </button>
                    {!record.undone && (
                      <button
                        type="button"
                        onClick={() => onUndoRecord(record.id)}
                        title="ยกเลิกการตัดสต็อคนี้"
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        ยกเลิก
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
