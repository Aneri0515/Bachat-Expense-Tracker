import React, { useRef, useState } from 'react';
import {
  Calendar,
  Database,
  Download,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { Subscription, Transaction } from '../types';
import {
  CSVImportResult,
  exportSubscriptionsToCSV,
  exportTransactionsToCSV,
  importTransactionsFromCSV,
} from '../utils/csv';
import { formatReadableDate, getRealTodayISO, isValidISODate } from '../utils/dates';

interface SettingsViewProps {
  appDate: string;
  transactions: Transaction[];
  subscriptions: Subscription[];
  onChangeAppDate: (date: string) => void;
  onLoadDemo: () => void;
  onRequestClearAll: () => void;
  onImportTransactions: (txs: Transaction[]) => void;
}

export function SettingsView({
  appDate,
  transactions,
  subscriptions,
  onChangeAppDate,
  onLoadDemo,
  onRequestClearAll,
  onImportTransactions,
}: SettingsViewProps) {
  const realToday = getRealTodayISO();
  const [importSummary, setImportSummary] = useState<CSVImportResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (isValidISODate(val)) {
      onChangeAppDate(val);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = importTransactionsFromCSV(text, transactions);
      if (result.importedTransactions.length > 0) {
        onImportTransactions(result.importedTransactions);
      }
      setImportSummary(result);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 max-w-3xl">
      {/* App Date Control */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex items-start gap-3">
          <Calendar className="w-5 h-5 text-slate-700 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              App Date (Today&apos;s Date for Testing)
            </h2>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Every calculation — subscription 7-day renewal alerts, Safe to Spend Today, monthly carry-over, Month-End Forecast, and the 6-month analytics window — uses this date.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
          <input
            type="date"
            value={appDate}
            onChange={handleDateChange}
            aria-label="Set app testing date"
            className="px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
          />
          <button
            type="button"
            onClick={() => onChangeAppDate(realToday)}
            disabled={appDate === realToday}
            className="px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            Reset to real today ({formatReadableDate(realToday)})
          </button>
        </div>
      </section>

      {/* CSV Import & Export */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">CSV Backup &amp; Import</h2>
          <p className="text-xs text-slate-500 mt-1">
            Export your transactions or subscriptions in one click. Import expects columns{' '}
            <span className="font-mono text-slate-700">date,type,category,amount,note</span>{' '}
            (YYYY-MM-DD, expense/income, amount &gt; 0). Duplicates are skipped and invalid rows are rejected.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => exportTransactionsToCSV(transactions, appDate)}
            disabled={transactions.length === 0}
            className="px-4 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Export Transactions ({transactions.length})
          </button>
          <button
            type="button"
            onClick={() => exportSubscriptionsToCSV(subscriptions, appDate)}
            disabled={subscriptions.length === 0}
            className="px-4 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Export Subscriptions ({subscriptions.length})
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            Import Transactions CSV
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>

        {importSummary && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-800 tabular-nums">
            <span className="font-semibold">Import summary:</span>{' '}
            Imported {importSummary.importedCount}, skipped {importSummary.skippedCount}, rejected{' '}
            {importSummary.rejectedCount}.
          </div>
        )}
      </section>

      {/* Demo Data & Reset */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex items-start gap-3">
          <Database className="w-5 h-5 text-slate-700 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-base font-semibold text-slate-900">Demo Data &amp; Storage</h2>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Load realistic Indian student data across the last 3 months (pocket money, mess, Swiggy, metro, PG rent, Spotify, Netflix, gym — including renewals within 7 days of the selected app date). Everything persists automatically in browser localStorage.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="button"
            onClick={onLoadDemo}
            className="px-4 py-2 text-sm font-medium text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 transition-colors whitespace-nowrap"
          >
            Load Demo Data
          </button>
          <button
            type="button"
            onClick={onRequestClearAll}
            className="px-4 py-2 text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4" />
            Clear All Data
          </button>
        </div>

        <p className="text-xs text-slate-500 pt-2 border-t border-slate-100 tabular-nums">
          Currently stored: {transactions.length} transaction{transactions.length === 1 ? '' : 's'} ·{' '}
          {subscriptions.length} subscription{subscriptions.length === 1 ? '' : 's'}
        </p>
      </section>
    </div>
  );
}
