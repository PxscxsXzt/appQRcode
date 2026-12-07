import React, { useState } from 'react';
import { RotateCcw, Sliders, X } from 'lucide-react';
import type { AppSettings, CanonicalFieldKey } from '../types/vaccine';
import { DEFAULT_SETTINGS } from '../utils/storage';

interface SettingsModalProps {
  isOpen: boolean;
  settings: AppSettings;
  onSave: (next: AppSettings) => void;
  onClose: () => void;
}

const FIELD_LABELS: Record<CanonicalFieldKey, string> = {
  vaccineName: 'ชื่อวัคซีน (vaccineName)',
  lotNumber: 'เลข Lot (lotNumber)',
  expiryDate: 'วันหมดอายุ (expiryDate)',
  dosesInQr: 'จำนวนโดสใน QR (dosesInQr)',
  manufacturer: 'ผู้ผลิต (manufacturer)',
  gtin: 'รหัส GTIN/Barcode (gtin)',
  serialNumber: 'Serial Number (serialNumber)',
  storageTemp: 'อุณหภูมิจัดเก็บ (storageTemp)',
};

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  settings,
  onSave,
  onClose,
}) => {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [aliasText, setAliasText] = useState<Record<CanonicalFieldKey, string>>(
    () => {
      const obj = {} as Record<CanonicalFieldKey, string>;
      (Object.keys(settings.fieldAliases) as CanonicalFieldKey[]).forEach(
        (key) => {
          obj[key] = settings.fieldAliases[key].join(', ');
        }
      );
      return obj;
    }
  );
  const [positionalText, setPositionalText] = useState<string>(
    settings.positionalOrder.join(', ')
  );

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const nextAliases = { ...draft.fieldAliases };
    (Object.keys(aliasText) as CanonicalFieldKey[]).forEach((key) => {
      nextAliases[key] = aliasText[key]
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    });

    const validCanonicalKeys = new Set(Object.keys(FIELD_LABELS));
    const parsedPositional = positionalText
      .split(',')
      .map((s) => s.trim())
      .filter((s): s is CanonicalFieldKey => validCanonicalKeys.has(s));

    onSave({
      ...draft,
      fieldAliases: nextAliases,
      positionalOrder:
        parsedPositional.length > 0
          ? parsedPositional
          : DEFAULT_SETTINGS.positionalOrder,
    });
    onClose();
  };

  const handleResetDefaults = () => {
    setDraft(DEFAULT_SETTINGS);
    const obj = {} as Record<CanonicalFieldKey, string>;
    (Object.keys(DEFAULT_SETTINGS.fieldAliases) as CanonicalFieldKey[]).forEach(
      (key) => {
        obj[key] = DEFAULT_SETTINGS.fieldAliases[key].join(', ');
      }
    );
    setAliasText(obj);
    setPositionalText(DEFAULT_SETTINGS.positionalOrder.join(', '));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <Sliders className="h-5 w-5 text-teal-600" />
            <h3 className="text-base font-bold text-slate-900">
              ตั้งค่าความยืดหยุ่น (Flexibility Settings)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Workflow Options */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              พฤติกรรมการสแกนและตัดสต็อค
            </h4>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={draft.autoDeduct}
                  onChange={(e) =>
                    setDraft({ ...draft, autoDeduct: e.target.checked })
                  }
                  className="mt-0.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                />
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    ตัดสต็อคอัตโนมัติทันทีที่สแกน
                  </div>
                  <div className="text-[11px] text-slate-500">
                    เหมาะสำหรับยิงต่อเนื่องเร็วๆ (ปิดไว้เพื่อตรวจสอบก่อนตัด)
                  </div>
                </div>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={draft.preferQrQty}
                  onChange={(e) =>
                    setDraft({ ...draft, preferQrQty: e.target.checked })
                  }
                  className="mt-0.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                />
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    ใช้จำนวนโดสจากใน QR เป็นค่าตั้งต้น
                  </div>
                  <div className="text-[11px] text-slate-500">
                    หาก QR ระบุจำนวนโดส ระบบจะดึงค่านั้นมาใส่ช่องตัดสต็อคให้
                  </div>
                </div>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={draft.autoCreateStock}
                  onChange={(e) =>
                    setDraft({ ...draft, autoCreateStock: e.target.checked })
                  }
                  className="mt-0.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                />
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    สร้าง Lot ในตารางสต็อคอัตโนมัติ
                  </div>
                  <div className="text-[11px] text-slate-500">
                    แม้ยังไม่ได้ตั้งยอดตั้งต้น ก็สามารถสแกนตัดสต็อคได้ทันที
                  </div>
                </div>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={draft.soundOnScan}
                  onChange={(e) =>
                    setDraft({ ...draft, soundOnScan: e.target.checked })
                  }
                  className="mt-0.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                />
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    ส่งเสียง Beep เมื่อสแกนสำเร็จ
                  </div>
                  <div className="text-[11px] text-slate-500">
                    ช่วยแจ้งเตือนเมื่อใช้กล้องหรือเครื่องสแกน
                  </div>
                </div>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  จำนวนตัดเริ่มต้น
                </label>
                <input
                  type="number"
                  min={1}
                  value={draft.defaultDeductQty}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      defaultDeductQty: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  หน่วยนับ (Unit)
                </label>
                <input
                  type="text"
                  value={draft.unitLabel}
                  onChange={(e) =>
                    setDraft({ ...draft, unitLabel: e.target.value })
                  }
                  placeholder="โดส / ขวด"
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  กันสแกนซ้ำ (วินาที)
                </label>
                <input
                  type="number"
                  min={0}
                  value={draft.preventDuplicateScanSeconds}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      preventDuplicateScanSeconds: Math.max(
                        0,
                        Number(e.target.value) || 0
                      ),
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  เตือนใกล้หมดอายุ (วัน)
                </label>
                <input
                  type="number"
                  min={1}
                  value={draft.expiringSoonDays}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      expiringSoonDays: Math.max(1, Number(e.target.value) || 30),
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono text-xs"
                />
              </div>
            </div>
          </div>

          {/* Field Mapping */}
          <div className="space-y-3 border-t border-slate-200 pt-4">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                ปรับแต่งการจับคู่ชื่อฟิลด์ใน QR (Field Mapping)
              </h4>
              <p className="mt-0.5 text-[11px] text-slate-500">
                รองรับชื่อ Key ที่แตกต่างกันในแต่ละโรงพยาบาลหรือผู้ผลิต คั่นด้วยเครื่องหมายจุลภาค (,)
              </p>
            </div>

            <div className="space-y-2.5">
              {(Object.keys(FIELD_LABELS) as CanonicalFieldKey[]).map((key) => (
                <div key={key}>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                    {FIELD_LABELS[key]}
                  </label>
                  <input
                    type="text"
                    value={aliasText[key]}
                    onChange={(e) =>
                      setAliasText({ ...aliasText, [key]: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono text-xs text-slate-800 focus:border-teal-500 focus:outline-none"
                  />
                </div>
              ))}
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                ลำดับฟิลด์สำหรับ QR แบบไม่มี Key (เช่น <code className="font-mono">Pfizer|LOT123|2027-06-30|6</code>)
              </label>
              <input
                type="text"
                value={positionalText}
                onChange={(e) => setPositionalText(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono text-xs text-slate-800 focus:border-teal-500 focus:outline-none"
              />
            </div>
          </div>
        </form>

        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            คืนค่าเริ่มต้น
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200/70"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="rounded-lg bg-teal-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-teal-500"
            >
              บันทึกการตั้งค่า
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
