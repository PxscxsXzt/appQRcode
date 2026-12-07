import React, { useState } from 'react';
import {
  Boxes,
  Edit2,
  PlusCircle,
  Trash2,
  X,
} from 'lucide-react';
import type { AppSettings, StockBatch } from '../types/vaccine';
import { evaluateExpiry } from '../utils/qrParser';

interface StockOverviewProps {
  batches: StockBatch[];
  settings: AppSettings;
  onAddOrUpdateBatch: (input: {
    vaccineName: string;
    lotNumber: string;
    expiryDate: string;
    initialQty: number;
    unitLabel: string;
    manufacturer?: string;
  }) => void;
  onDeleteBatch: (batchKey: string) => void;
}

export const StockOverview: React.FC<StockOverviewProps> = ({
  batches,
  settings,
  onAddOrUpdateBatch,
  onDeleteBatch,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [vaccineName, setVaccineName] = useState('');
  const [lotNumber, setLotNumber] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [initialQty, setInitialQty] = useState<number>(10);
  const [unitLabel, setUnitLabel] = useState(settings.unitLabel);

  const openEdit = (batch: StockBatch) => {
    setVaccineName(batch.vaccineName);
    setLotNumber(batch.lotNumber);
    setExpiryDate(batch.expiryDate);
    setInitialQty(batch.initialQty);
    setUnitLabel(batch.unitLabel);
    setShowAddForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vaccineName.trim()) return;
    onAddOrUpdateBatch({
      vaccineName: vaccineName.trim(),
      lotNumber: lotNumber.trim() || 'NO-LOT',
      expiryDate: expiryDate.trim(),
      initialQty: Math.max(0, initialQty),
      unitLabel: unitLabel.trim() || settings.unitLabel,
    });
    setShowAddForm(false);
    setVaccineName('');
    setLotNumber('');
    setExpiryDate('');
    setInitialQty(10);
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
            <Boxes className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              สต็อควัคซีนแยกตาม Lot
            </h2>
            <p className="text-xs text-slate-500">
              สร้างอัตโนมัติเมื่อสแกน หรือเพิ่มยอดตั้งต้นเองได้อย่างยืดหยุ่น
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setVaccineName('');
            setLotNumber('');
            setExpiryDate('');
            setInitialQty(10);
            setUnitLabel(settings.unitLabel);
            setShowAddForm((v) => !v);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
        >
          {showAddForm ? (
            <>
              <X className="h-3.5 w-3.5" />
              ปิดฟอร์ม
            </>
          ) : (
            <>
              <PlusCircle className="h-3.5 w-3.5" />
              ตั้งยอดสต็อค Lot
            </>
          )}
        </button>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleSubmit}
          className="mb-4 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:grid-cols-5"
        >
          <div className="sm:col-span-2">
            <label className="mb-1 block text-[11px] font-medium text-slate-600">
              ชื่อวัคซีน *
            </label>
            <input
              type="text"
              required
              value={vaccineName}
              onChange={(e) => setVaccineName(e.target.value)}
              placeholder="เช่น Pfizer Comirnaty"
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-teal-500 focus:outline-none"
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
              placeholder="LOT2401"
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs focus:border-teal-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-600">
              วันหมดอายุ
            </label>
            <input
              type="text"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              placeholder="2027-06-30"
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs focus:border-teal-500 focus:outline-none"
            />
          </div>
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                ยอดตั้งต้น ({unitLabel})
              </label>
              <input
                type="number"
                min={0}
                value={initialQty}
                onChange={(e) => setInitialQty(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs focus:border-teal-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-500"
            >
              บันทึก
            </button>
          </div>
        </form>
      )}

      {batches.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-xs text-slate-400">
          ยังไม่มีรายการสต็อค — จะถูกสร้างอัตโนมัติเมื่อคุณสแกนและตัดสต็อค หรือกด "ตั้งยอดสต็อค Lot"
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] font-semibold text-slate-600">
              <tr>
                <th className="px-3 py-2.5">วัคซีน</th>
                <th className="px-3 py-2.5">Lot</th>
                <th className="px-3 py-2.5">วันหมดอายุ</th>
                <th className="px-3 py-2.5 text-right">ตั้งต้น</th>
                <th className="px-3 py-2.5 text-right">ตัดไปแล้ว</th>
                <th className="px-3 py-2.5 text-right">คงเหลือ</th>
                <th className="px-3 py-2.5 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {batches.map((b) => {
                const exp = evaluateExpiry(b.expiryDate, settings.expiringSoonDays);
                return (
                  <tr key={b.batchKey} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 font-medium text-slate-900">
                      {b.vaccineName}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-slate-700">
                      {b.lotNumber}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`font-mono ${
                          exp.status === 'expired'
                            ? 'font-semibold text-rose-600'
                            : exp.status === 'expiring-soon'
                              ? 'font-semibold text-amber-700'
                              : 'text-slate-600'
                        }`}
                      >
                        {b.expiryDate || '-'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-slate-600">
                      {b.initialQty}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-amber-700">
                      -{b.deductedQty}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <span
                        className={`inline-block rounded-md px-2 py-0.5 font-mono font-semibold ${
                          b.remainingQty < 0
                            ? 'bg-rose-50 text-rose-700'
                            : b.remainingQty === 0
                              ? 'bg-slate-100 text-slate-500'
                              : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {b.remainingQty} {b.unitLabel}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(b)}
                          title="แก้ไขยอดตั้งต้น"
                          className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteBatch(b.batchKey)}
                          title="ลบ Lot นี้"
                          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
