import { ALL_CATEGORIES, Category, Subscription, Transaction, TransactionType } from '../types';
import { isValidISODate } from './dates';
import { createId } from './format';

export interface CSVImportResult {
  importedTransactions: Transaction[];
  importedCount: number;
  skippedCount: number;
  rejectedCount: number;
  errors: { row: number; reason: string; raw: string }[];
}

function escapeCSVField(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerDownload(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportTransactionsToCSV(transactions: Transaction[], dateStamp: string): void {
  const header = 'date,type,category,amount,note';
  const sorted = [...transactions].sort((a, b) => b.date.localeCompare(a.date));
  const rows = sorted.map((tx) =>
    [
      escapeCSVField(tx.date),
      escapeCSVField(tx.type),
      escapeCSVField(tx.category),
      escapeCSVField(tx.amount),
      escapeCSVField(tx.note),
    ].join(',')
  );
  triggerDownload(`bachat-transactions-${dateStamp}.csv`, [header, ...rows].join('\n'));
}

export function exportSubscriptionsToCSV(subscriptions: Subscription[], dateStamp: string): void {
  const header = 'name,amount,billingCycle,category,nextRenewalDate,status';
  const rows = subscriptions.map((sub) =>
    [
      escapeCSVField(sub.name),
      escapeCSVField(sub.amount),
      escapeCSVField(sub.billingCycle),
      escapeCSVField(sub.category),
      escapeCSVField(sub.nextRenewalDate),
      escapeCSVField(sub.status),
    ].join(',')
  );
  triggerDownload(`bachat-subscriptions-${dateStamp}.csv`, [header, ...rows].join('\n'));
}

/** RFC-4180 compliant single-pass CSV parser handling quoted fields and escaped quotes. */
function parseCSVRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  const text = csvText.replace(/^\uFEFF/, '');

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field);
        field = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

function makeDuplicateKey(
  date: string,
  type: TransactionType,
  category: Category,
  amount: number,
  note: string
): string {
  return `${date}|${type}|${category}|${amount.toFixed(2)}|${note.trim().toLowerCase()}`;
}

export function importTransactionsFromCSV(
  csvText: string,
  existingTransactions: Transaction[]
): CSVImportResult {
  const rows = parseCSVRows(csvText);
  if (rows.length === 0) {
    return {
      importedTransactions: [],
      importedCount: 0,
      skippedCount: 0,
      rejectedCount: 0,
      errors: [{ row: 0, reason: 'CSV file is empty.', raw: '' }],
    };
  }

  // Detect header row
  const firstRowNormalized = rows[0].map((c) => c.trim().toLowerCase());
  const expectedHeaders = ['date', 'type', 'category', 'amount', 'note'];
  const hasHeader =
    firstRowNormalized[0] === 'date' &&
    firstRowNormalized.includes('type') &&
    firstRowNormalized.includes('amount');

  const columnMap = new Map<string, number>();
  if (hasHeader) {
    firstRowNormalized.forEach((col, idx) => columnMap.set(col, idx));
  } else {
    expectedHeaders.forEach((col, idx) => columnMap.set(col, idx));
  }

  const startIndex = hasHeader ? 1 : 0;
  const existingKeys = new Set<string>(
    existingTransactions.map((tx) =>
      makeDuplicateKey(tx.date, tx.type, tx.category, tx.amount, tx.note)
    )
  );

  const categoryLookup = new Map<string, Category>(
    ALL_CATEGORIES.map((c) => [c.toLowerCase(), c])
  );

  const importedTransactions: Transaction[] = [];
  const errors: { row: number; reason: string; raw: string }[] = [];
  let skippedCount = 0;

  for (let i = startIndex; i < rows.length; i++) {
    const r = rows[i];
    const rowNum = i + 1;
    const rawLine = r.join(',');

    const dateIdx = columnMap.get('date') ?? 0;
    const typeIdx = columnMap.get('type') ?? 1;
    const catIdx = columnMap.get('category') ?? 2;
    const amtIdx = columnMap.get('amount') ?? 3;
    const noteIdx = columnMap.get('note') ?? 4;

    if (r.length < 4) {
      errors.push({
        row: rowNum,
        reason: 'Missing required columns (expected date,type,category,amount,note).',
        raw: rawLine,
      });
      continue;
    }

    const rawDate = (r[dateIdx] ?? '').trim();
    const rawType = (r[typeIdx] ?? '').trim().toLowerCase();
    const rawCategory = (r[catIdx] ?? '').trim();
    const rawAmount = (r[amtIdx] ?? '').trim().replace(/[₹,\s]/g, '');
    const rawNote = (r[noteIdx] ?? '').trim();

    if (!isValidISODate(rawDate)) {
      errors.push({
        row: rowNum,
        reason: `Invalid date "${rawDate}". Use YYYY-MM-DD.`,
        raw: rawLine,
      });
      continue;
    }

    if (rawType !== 'expense' && rawType !== 'income') {
      errors.push({
        row: rowNum,
        reason: `Invalid type "${rawType}". Must be "expense" or "income".`,
        raw: rawLine,
      });
      continue;
    }

    const amount = Number(rawAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      errors.push({
        row: rowNum,
        reason: `Invalid amount "${r[amtIdx] ?? ''}". Must be greater than 0.`,
        raw: rawLine,
      });
      continue;
    }

    let resolvedCategory: Category | undefined;
    if (rawType === 'income' && (rawCategory === '' || rawCategory.toLowerCase() === 'income')) {
      resolvedCategory = 'Income';
    } else {
      resolvedCategory = categoryLookup.get(rawCategory.toLowerCase());
    }

    if (!resolvedCategory) {
      errors.push({
        row: rowNum,
        reason: `Invalid category "${rawCategory}". Allowed: ${ALL_CATEGORIES.join(', ')}.`,
        raw: rawLine,
      });
      continue;
    }

    if (rawType === 'expense' && resolvedCategory === 'Income') {
      errors.push({
        row: rowNum,
        reason: 'Expense transactions cannot use the Income category.',
        raw: rawLine,
      });
      continue;
    }

    const roundedAmount = Math.round(amount * 100) / 100;
    const note = rawNote || `${resolvedCategory} entry`;
    const dupKey = makeDuplicateKey(rawDate, rawType, resolvedCategory, roundedAmount, note);

    if (existingKeys.has(dupKey)) {
      skippedCount++;
      continue;
    }

    existingKeys.add(dupKey);
    importedTransactions.push({
      id: createId('tx'),
      date: rawDate,
      type: rawType,
      category: resolvedCategory,
      amount: roundedAmount,
      note,
      isRecurring: rawType === 'expense' && resolvedCategory === 'Rent',
    });
  }

  return {
    importedTransactions,
    importedCount: importedTransactions.length,
    skippedCount,
    rejectedCount: errors.length,
    errors,
  };
}
