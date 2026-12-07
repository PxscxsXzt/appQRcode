import type {
  AppSettings,
  CanonicalFieldKey,
  ExpiryStatus,
  ParsedVaccineData,
  QrEntry,
  QrFormatType,
} from '../types/vaccine';

export const DEFAULT_FIELD_ALIASES: Record<CanonicalFieldKey, string[]> = {
  vaccineName: [
    'vaccinename',
    'vaccine',
    'name',
    'product',
    'productname',
    'item',
    'title',
    'vac',
    'ชื่อวัคซีน',
    'วัคซีน',
  ],
  lotNumber: [
    'lotnumber',
    'lotno',
    'lot',
    'batch',
    'batchno',
    'batchnumber',
    'ล็อต',
    'รุ่นการผลิต',
  ],
  expiryDate: [
    'expirydate',
    'expdate',
    'expiry',
    'exp',
    'expired',
    'bestbefore',
    'bb',
    'วันหมดอายุ',
    'หมดอายุ',
  ],
  dosesInQr: [
    'doses',
    'dose',
    'qty',
    'quantity',
    'amount',
    'count',
    'units',
    'จำนวน',
    'โดส',
  ],
  manufacturer: [
    'manufacturer',
    'mfg',
    'maker',
    'brand',
    'company',
    'vendor',
    'ผู้ผลิต',
    'ยี่ห้อ',
  ],
  gtin: ['gtin', 'ndc', 'code', 'barcode', 'ean', '01'],
  serialNumber: ['serialnumber', 'serial', 'sn', 's/n', '21'],
  storageTemp: [
    'storagetemp',
    'temp',
    'temperature',
    'storage',
    'อุณหภูมิ',
    'การจัดเก็บ',
  ],
};

export const DEFAULT_POSITIONAL_ORDER: CanonicalFieldKey[] = [
  'vaccineName',
  'lotNumber',
  'expiryDate',
  'dosesInQr',
  'manufacturer',
];

function normalizeKey(key: string): string {
  return key
    .trim()
    .toLowerCase()
    .replace(/[\s_\-./()]/g, '');
}

function resolveCanonicalField(
  rawKey: string,
  aliases: Record<CanonicalFieldKey, string[]>
): CanonicalFieldKey | undefined {
  const normalized = normalizeKey(rawKey);
  if (!normalized) return undefined;

  for (const [canonical, aliasList] of Object.entries(aliases) as Array<
    [CanonicalFieldKey, string[]]
  >) {
    for (const alias of aliasList) {
      if (normalizeKey(alias) === normalized) {
        return canonical;
      }
    }
  }
  return undefined;
}

export function parseDateFlexible(rawDate?: string): Date | null {
  if (!rawDate) return null;
  const cleaned = rawDate.trim();
  if (!cleaned) return null;

  // ISO YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = cleaned.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    const d = new Date(year, month, day, 23, 59, 59);
    if (!Number.isNaN(d.getTime()) && d.getMonth() === month) return d;
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = cleaned.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]) - 1;
    const year = Number(dmyMatch[3]);
    const d = new Date(year, month, day, 23, 59, 59);
    if (!Number.isNaN(d.getTime()) && d.getMonth() === month) return d;
  }

  // MM/YYYY or YYYY-MM
  const myMatch = cleaned.match(/^(\d{1,2})[-/](\d{4})$/);
  if (myMatch) {
    const month = Number(myMatch[1]);
    const year = Number(myMatch[2]);
    // End of that month
    return new Date(year, month, 0, 23, 59, 59);
  }
  const ymMatch = cleaned.match(/^(\d{4})[-/](\d{1,2})$/);
  if (ymMatch) {
    const year = Number(ymMatch[1]);
    const month = Number(ymMatch[2]);
    return new Date(year, month, 0, 23, 59, 59);
  }

  // GS1 YYMMDD (e.g. 270630 -> 2027-06-30; day 00 means end of month)
  const gs1Match = cleaned.match(/^(\d{2})(\d{2})(\d{2})$/);
  if (gs1Match) {
    const year = 2000 + Number(gs1Match[1]);
    const month = Number(gs1Match[2]);
    const day = Number(gs1Match[3]);
    if (month >= 1 && month <= 12) {
      if (day === 0) {
        return new Date(year, month, 0, 23, 59, 59);
      }
      const d = new Date(year, month - 1, day, 23, 59, 59);
      if (!Number.isNaN(d.getTime())) return d;
    }
  }

  const fallback = new Date(cleaned);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

export function formatGs1Date(yymmdd: string): string {
  const d = parseDateFlexible(yymmdd);
  if (!d) return yymmdd;
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function evaluateExpiry(
  expiryDate: string,
  expiringSoonDays: number
): { status: ExpiryStatus; daysUntilExpiry?: number } {
  const parsed = parseDateFlexible(expiryDate);
  if (!parsed) {
    return { status: 'unknown' };
  }

  const now = new Date();
  const diffMs = parsed.getTime() - now.getTime();
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (days < 0) {
    return { status: 'expired', daysUntilExpiry: days };
  }
  if (days <= expiringSoonDays) {
    return { status: 'expiring-soon', daysUntilExpiry: days };
  }
  return { status: 'valid', daysUntilExpiry: days };
}

function flattenObject(
  obj: Record<string, unknown>,
  prefix = ''
): Array<{ key: string; value: string }> {
  const result: Array<{ key: string; value: string }> = [];
  for (const [k, v] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${k}` : k;
    if (v === null || v === undefined) continue;
    if (typeof v === 'object' && !Array.isArray(v)) {
      result.push(...flattenObject(v as Record<string, unknown>, fullKey));
    } else if (Array.isArray(v)) {
      result.push({ key: fullKey, value: JSON.stringify(v) });
    } else {
      result.push({ key: fullKey, value: String(v) });
    }
  }
  return result;
}

function tryParseGs1(raw: string): Array<{ key: string; value: string }> | null {
  // Handle human-readable GS1 like (01)08851234567890(17)270630(10)LOT123(21)SN999
  const parenRegex = /\((\d{2,4})\)([^()]+)/g;
  const matches = [...raw.matchAll(parenRegex)];
  if (matches.length >= 2) {
    const entries: Array<{ key: string; value: string }> = [];
    for (const m of matches) {
      const ai = m[1];
      let val = m[2].trim();
      let label = `AI(${ai})`;
      if (ai === '01') label = 'gtin';
      else if (ai === '10') label = 'lotNumber';
      else if (ai === '17') {
        label = 'expiryDate';
        if (/^\d{6}$/.test(val)) val = formatGs1Date(val);
      } else if (ai === '21') label = 'serialNumber';
      else if (ai === '30' || ai === '37') label = 'dosesInQr';
      entries.push({ key: label, value: val });
    }
    return entries;
  }

  // Handle raw GS1 starting with 01 + 14 digits (GTIN) and optional FNC1 (\x1d)
  const clean = raw.replace(/\u001d/g, '|');
  if (/^01\d{14}/.test(clean)) {
    const entries: Array<{ key: string; value: string }> = [];
    let idx = 0;
    while (idx < clean.length) {
      if (clean[idx] === '|') {
        idx += 1;
        continue;
      }
      const ai = clean.slice(idx, idx + 2);
      if (ai === '01' && clean.length >= idx + 16) {
        entries.push({ key: 'gtin', value: clean.slice(idx + 2, idx + 16) });
        idx += 16;
      } else if (ai === '17' && clean.length >= idx + 8) {
        entries.push({
          key: 'expiryDate',
          value: formatGs1Date(clean.slice(idx + 2, idx + 8)),
        });
        idx += 8;
      } else if (ai === '10') {
        const nextPipe = clean.indexOf('|', idx + 2);
        const end = nextPipe === -1 ? clean.length : nextPipe;
        entries.push({ key: 'lotNumber', value: clean.slice(idx + 2, end) });
        idx = end + 1;
      } else if (ai === '21') {
        const nextPipe = clean.indexOf('|', idx + 2);
        const end = nextPipe === -1 ? clean.length : nextPipe;
        entries.push({ key: 'serialNumber', value: clean.slice(idx + 2, end) });
        idx = end + 1;
      } else {
        break;
      }
    }
    if (entries.length >= 2) return entries;
  }

  return null;
}

function tryParseUrlParams(
  raw: string
): Array<{ key: string; value: string }> | null {
  try {
    if (!/^https?:\/\//i.test(raw)) return null;
    const url = new URL(raw);
    const entries: Array<{ key: string; value: string }> = [];
    url.searchParams.forEach((value, key) => {
      entries.push({ key, value });
    });
    if (entries.length === 0) {
      entries.push({ key: 'url', value: raw });
    }
    return entries;
  } catch {
    return null;
  }
}

function tryParseKeyValue(
  raw: string
): Array<{ key: string; value: string }> | null {
  if (/^https?:\/\//i.test(raw)) return null;

  // Split by newline, pipe, semicolon, or comma (only if lines/segments look like key:value or key=value)
  const separator = raw.includes('\n')
    ? /\r?\n/
    : raw.includes('|')
      ? /\|/
      : raw.includes(';')
        ? /;/
        : raw.includes('&')
          ? /&/
          : /,/;

  const segments = raw
    .split(separator)
    .map((s) => s.trim())
    .filter(Boolean);

  if (segments.length === 0) return null;

  const kvRegex = /^([^:=]+?)\s*[:=]\s*(.+)$/;
  const parsed: Array<{ key: string; value: string }> = [];
  let matchCount = 0;

  for (const seg of segments) {
    const m = seg.match(kvRegex);
    if (m) {
      const key = m[1].trim();
      const val = m[2].trim();
      const wordCount = key.split(/\s+/).length;
      // Avoid misclassifying long natural-language sentences containing a colon
      const validKeyLength = segments.length === 1 ? wordCount === 1 : wordCount <= 3;
      if (validKeyLength && key.length <= 40) {
        matchCount += 1;
        parsed.push({ key, value: val });
      }
    }
  }

  // Require at least 1 clear match and majority of segments to be key:value
  if (matchCount >= 1 && matchCount >= Math.ceil(segments.length * 0.6)) {
    return parsed;
  }

  return null;
}

function tryParsePositional(
  raw: string,
  positionalOrder: CanonicalFieldKey[]
): Array<{ key: string; value: string }> | null {
  const separator = raw.includes('|')
    ? '|'
    : raw.includes(';')
      ? ';'
      : raw.includes('\t')
        ? '\t'
        : raw.includes(',')
          ? ','
          : null;

  if (!separator) return null;

  const parts = raw.split(separator).map((s) => s.trim());
  if (parts.length < 2) return null;

  return parts
    .map((val, index) => {
      const mappedKey = positionalOrder[index] ?? `field_${index + 1}`;
      return { key: mappedKey, value: val };
    })
    .filter((entry) => entry.value !== '');
}

export function parseVaccineQr(
  rawInput: string,
  settings: AppSettings
): ParsedVaccineData {
  const raw = rawInput.trim();
  let format: QrFormatType = 'raw';
  let rawEntries: Array<{ key: string; value: string }> = [];

  // 1. JSON
  if (raw.startsWith('{') && raw.endsWith('}')) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        format = 'json';
        rawEntries = flattenObject(parsed as Record<string, unknown>);
      }
    } catch {
      // fall through
    }
  }

  // 2. GS1
  if (rawEntries.length === 0) {
    const gs1 = tryParseGs1(raw);
    if (gs1) {
      format = 'gs1';
      rawEntries = gs1;
    }
  }

  // 3. URL Params
  if (rawEntries.length === 0) {
    const urlEntries = tryParseUrlParams(raw);
    if (urlEntries && urlEntries.length > 0 && !urlEntries.every((e) => e.key === 'url')) {
      format = 'url-params';
      rawEntries = urlEntries;
    }
  }

  // 4. Key-Value
  if (rawEntries.length === 0) {
    const kv = tryParseKeyValue(raw);
    if (kv) {
      format = 'key-value';
      rawEntries = kv;
    }
  }

  // 5. Positional Delimited
  if (rawEntries.length === 0) {
    const pos = tryParsePositional(raw, settings.positionalOrder);
    if (pos) {
      format = 'positional';
      rawEntries = pos;
    }
  }

  // 6. Raw fallback
  if (rawEntries.length === 0) {
    format = 'raw';
    rawEntries = [{ key: 'rawText', value: raw }];
  }

  const allEntries: QrEntry[] = rawEntries.map((entry) => ({
    key: entry.key,
    value: entry.value,
    mappedTo: resolveCanonicalField(entry.key, settings.fieldAliases),
  }));

  const extracted: Partial<Record<CanonicalFieldKey, string>> = {};
  for (const entry of allEntries) {
    if (entry.mappedTo && !extracted[entry.mappedTo]) {
      extracted[entry.mappedTo] = entry.value;
    }
  }

  // Lightweight fallback heuristics for raw text
  if (format === 'raw') {
    const dateMatch = raw.match(/\b(\d{4}[-/]\d{2}[-/]\d{2})\b/);
    if (dateMatch && !extracted.expiryDate) {
      extracted.expiryDate = dateMatch[1];
    }
    const lotMatch = raw.match(/\bLOT[:\s#-]*([A-Z0-9-]+)\b/i);
    if (lotMatch && !extracted.lotNumber) {
      extracted.lotNumber = lotMatch[1];
    }
  }

  const vaccineName =
    extracted.vaccineName?.trim() ||
    (format === 'raw' ? raw.slice(0, 60) : 'ไม่ระบุชื่อวัคซีน');
  const lotNumber = extracted.lotNumber?.trim() || 'NO-LOT';
  const expiryDate = extracted.expiryDate?.trim() || '';

  let dosesInQr: number | undefined;
  if (extracted.dosesInQr) {
    const num = Number(extracted.dosesInQr.replace(/[^\d.]/g, ''));
    if (!Number.isNaN(num) && num > 0) {
      dosesInQr = num;
    }
  }

  const expiry = evaluateExpiry(expiryDate, settings.expiringSoonDays);

  return {
    raw,
    format,
    vaccineName,
    lotNumber,
    expiryDate,
    dosesInQr,
    manufacturer: extracted.manufacturer?.trim(),
    gtin: extracted.gtin?.trim(),
    serialNumber: extracted.serialNumber?.trim(),
    storageTemp: extracted.storageTemp?.trim(),
    allEntries,
    expiryStatus: expiry.status,
    daysUntilExpiry: expiry.daysUntilExpiry,
  };
}
