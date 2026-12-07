import type {
  AppSettings,
  DeductionRecord,
  StockBatch,
} from '../types/vaccine';
import {
  DEFAULT_FIELD_ALIASES,
  DEFAULT_POSITIONAL_ORDER,
} from './qrParser';

const STORAGE_KEYS = {
  SETTINGS: 'vaccine_qr_settings_v1',
  BATCHES: 'vaccine_qr_batches_v1',
  HISTORY: 'vaccine_qr_history_v1',
} as const;

export const DEFAULT_SETTINGS: AppSettings = {
  autoDeduct: false,
  defaultDeductQty: 1,
  preferQrQty: false,
  unitLabel: 'โดส',
  preventDuplicateScanSeconds: 3,
  autoCreateStock: true,
  allowNegativeStock: true,
  expiringSoonDays: 30,
  soundOnScan: true,
  fieldAliases: DEFAULT_FIELD_ALIASES,
  positionalOrder: DEFAULT_POSITIONAL_ORDER,
};

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      fieldAliases: {
        ...DEFAULT_FIELD_ALIASES,
        ...(parsed.fieldAliases ?? {}),
      },
      positionalOrder:
        parsed.positionalOrder && parsed.positionalOrder.length > 0
          ? parsed.positionalOrder
          : DEFAULT_POSITIONAL_ORDER,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
}

export function loadBatches(): StockBatch[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.BATCHES);
    if (!raw) return [];
    return JSON.parse(raw) as StockBatch[];
  } catch {
    return [];
  }
}

export function saveBatches(batches: StockBatch[]): void {
  localStorage.setItem(STORAGE_KEYS.BATCHES, JSON.stringify(batches));
}

export function loadHistory(): DeductionRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.HISTORY);
    if (!raw) return [];
    return JSON.parse(raw) as DeductionRecord[];
  } catch {
    return [];
  }
}

export function saveHistory(history: DeductionRecord[]): void {
  localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history));
}

export function makeBatchKey(vaccineName: string, lotNumber: string): string {
  const normVac = vaccineName.trim().toLowerCase();
  const normLot = lotNumber.trim().toLowerCase();
  return `${normVac}::${normLot}`;
}

export function exportHistoryToCsv(records: DeductionRecord[]): string {
  const headers = [
    'ID',
    'Timestamp',
    'Vaccine Name',
    'Lot Number',
    'Expiry Date',
    'Deducted Qty',
    'Unit',
    'Status',
    'Note',
    'QR Format',
    'Raw QR Data',
  ];

  const escapeCsv = (val: string | number | boolean | undefined) => {
    const s = String(val ?? '');
    if (s.includes('"') || s.includes(',') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const rows = records.map((r) =>
    [
      r.id,
      r.timestamp,
      r.vaccineName,
      r.lotNumber,
      r.expiryDate,
      r.deductedQty,
      r.unitLabel,
      r.undone ? 'UNDONE' : 'DEDUCTED',
      r.note ?? '',
      r.format,
      r.rawQr,
    ]
      .map(escapeCsv)
      .join(',')
  );

  // Add UTF-8 BOM for proper Thai rendering in Excel
  return '\uFEFF' + [headers.join(','), ...rows].join('\n');
}

export function triggerFileDownload(
  content: string,
  filename: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
