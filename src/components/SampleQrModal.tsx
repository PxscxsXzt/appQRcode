import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Play, QrCode, X } from 'lucide-react';

interface SamplePreset {
  id: string;
  label: string;
  description: string;
  payload: string;
}

const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'json',
    label: '1. รูปแบบ JSON (มาตรฐานเว็บ/API)',
    description: 'เก็บข้อมูลครบถ้วนทั้งชื่อวัคซีน Lot วันหมดอายุ จำนวนโดส ผู้ผลิต อุณหภูมิ',
    payload: JSON.stringify({
      vaccineName: 'Comirnaty (Pfizer-BioNTech)',
      lotNumber: 'PFZ2609A',
      expiryDate: '2027-08-31',
      doses: 6,
      manufacturer: 'Pfizer',
      storageTemp: '2°C to 8°C',
    }),
  },
  {
    id: 'kv',
    label: '2. รูปแบบ Key-Value (คั่นด้วย | )',
    description: 'นิยมใช้ในระบบคลินิก/HIS เพราะขนาด QR เล็กและสแกนไว',
    payload: 'VAC:Influenza Quadrivalent|LOT:FLU-2026-88|EXP:2027-03-15|QTY:1|MFG:Sanofi',
  },
  {
    id: 'gs1',
    label: '3. รูปแบบ GS1 Barcode (มาตรฐานยา)',
    description: 'รหัส GS1 เช่น (01)GTIN (17)YYMMDD (10)LOT (21)Serial',
    payload: '(01)08851234567890(17)270630(10)MDN-7742(21)SN00491',
  },
  {
    id: 'positional',
    label: '4. รูปแบบย่อ (คั่นด้วย | ไม่มี Key)',
    description: 'เรียงลำดับ ชื่อวัคซีน|Lot|วันหมดอายุ|จำนวนโดส',
    payload: 'HPV 9-Valent (Gardasil 9)|G9-2611|2027-11-30|1|MSD',
  },
];

interface SampleQrModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSimulateScan: (payload: string) => void;
}

export const SampleQrModal: React.FC<SampleQrModalProps> = ({
  isOpen,
  onClose,
  onSimulateScan,
}) => {
  const [selectedId, setSelectedId] = useState<string>('json');
  const [customPayload, setCustomPayload] = useState<string>(
    SAMPLE_PRESETS[0].payload
  );
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    if (!isOpen || !customPayload.trim()) return;
    let active = true;
    QRCode.toDataURL(customPayload, {
      width: 240,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [isOpen, customPayload]);

  if (!isOpen) return null;

  const handleSelectPreset = (preset: SamplePreset) => {
    setSelectedId(preset.id);
    setCustomPayload(preset.payload);
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `sample-vaccine-qr-${selectedId}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-teal-600" />
            <h3 className="text-base font-bold text-slate-900">
              สร้างและทดสอบ QR Code ตัวอย่าง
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

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {SAMPLE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset)}
                className={`rounded-xl border p-3 text-left transition ${
                  selectedId === preset.id
                    ? 'border-teal-500 bg-teal-50/70'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="text-xs font-semibold text-slate-900">
                  {preset.label}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  {preset.description}
                </div>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-[200px_1fr]">
            <div className="flex flex-col items-center justify-center gap-2 rounded-xl bg-white p-3 shadow-xs">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="Sample Vaccine QR Code"
                  className="h-44 w-44 object-contain"
                />
              ) : (
                <div className="flex h-44 w-44 items-center justify-center text-xs text-slate-400">
                  ไม่สามารถสร้าง QR
                </div>
              )}
              <button
                type="button"
                onClick={handleDownloadQr}
                disabled={!qrDataUrl}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                ดาวน์โหลดรูป QR
              </button>
            </div>

            <div className="flex flex-col justify-between gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  แก้ไขข้อความใน QR เพื่อทดสอบความยืดหยุ่น:
                </label>
                <textarea
                  rows={5}
                  value={customPayload}
                  onChange={(e) => {
                    setSelectedId('custom');
                    setCustomPayload(e.target.value);
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white p-2.5 font-mono text-xs text-slate-800 focus:border-teal-500 focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!customPayload.trim()) return;
                  onSimulateScan(customPayload);
                  onClose();
                }}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-teal-500"
              >
                <Play className="h-4 w-4" />
                จำลองการสแกน QR นี้ทันที
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
