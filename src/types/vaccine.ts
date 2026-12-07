export type QrFormatType =
  | 'json'
  | 'gs1'
  | 'url-params'
  | 'key-value'
  | 'positional'
  | 'raw';

export type CanonicalFieldKey =
  | 'vaccineName'
  | 'lotNumber'
  | 'expiryDate'
  | 'dosesInQr'
  | 'manufacturer'
  | 'gtin'
  | 'serialNumber'
  | 'storageTemp';

export type ExpiryStatus = 'valid' | 'expiring-soon' | 'expired' | 'unknown';

export interface QrEntry {
  key: string;
  value: string;
  mappedTo?: CanonicalFieldKey;
}

export interface ParsedVaccineData {
  raw: string;
  format: QrFormatType;
  vaccineName: string;
  lotNumber: string;
  expiryDate: string;
  dosesInQr?: number;
  manufacturer?: string;
  gtin?: string;
  serialNumber?: string;
  storageTemp?: string;
  allEntries: QrEntry[];
  expiryStatus: ExpiryStatus;
  daysUntilExpiry?: number;
}

export interface StockBatch {
  batchKey: string;
  vaccineName: string;
  lotNumber: string;
  expiryDate: string;
  manufacturer?: string;
  unitLabel: string;
  initialQty: number;
  deductedQty: number;
  remainingQty: number;
  updatedAt: string;
}

export interface DeductionRecord {
  id: string;
  timestamp: string;
  batchKey: string;
  vaccineName: string;
  lotNumber: string;
  expiryDate: string;
  deductedQty: number;
  unitLabel: string;
  note?: string;
  rawQr: string;
  format: QrFormatType;
  allEntries: QrEntry[];
  undone: boolean;
}

export interface AppSettings {
  autoDeduct: boolean;
  defaultDeductQty: number;
  preferQrQty: boolean;
  unitLabel: string;
  preventDuplicateScanSeconds: number;
  autoCreateStock: boolean;
  allowNegativeStock: boolean;
  expiringSoonDays: number;
  soundOnScan: boolean;
  fieldAliases: Record<CanonicalFieldKey, string[]>;
  positionalOrder: CanonicalFieldKey[];
}
