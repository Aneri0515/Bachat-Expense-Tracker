import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ALL_CATEGORIES,
  Category,
  Transaction,
  TransactionType,
} from '../types';
import {
  CSVImportResult,
  exportTransactionsToCSV,
  importTransactionsFromCSV,
} from '../utils/csv';
import { formatReadableDate } from '../utils/dates';
import { formatINR } from '../utils/format';

interface TransactionsViewProps {
  transactions: Transaction[];
  appDate: string;
  onAdd: () => void;
  onEdit: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => void;
  onImportTransactions: (newTxs: Transaction[]) => void;
}

export function TransactionsView({
  transactions,
  appDate,
  onAdd,
  onEdit,
  onDelete,
  onImportTransactions,
}: TransactionsViewProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | Category>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [importSummary, setImportSummary] = useState<CSVImportResult | null>(null);
  const [showErrors, setShowErrors] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const hasActiveFilters =
    search.trim() !== '' ||
    typeFilter !== 'all' ||
    categoryFilter !== 'all' ||
    dateFrom !== '' ||
    dateTo !== '';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...transactions]
      .filter((tx) => {
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
        if (dateFrom && tx.date < dateFrom) return false;
        if (dateTo && tx.date > dateTo) return false;
        if (q && !tx.note.toLowerCase().includes(q) && !tx.category.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  }, [transactions, search, typeFilter, categoryFilter, dateFrom, dateTo]);

  const filteredTotals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of filtered) {
      if (tx.type === 'income') income += tx.amount;
      else expense += tx.amount;
    }
    return { income, expense };
  }, [filtered]);

  const handleResetFilters = () => {
    setSearch('');
    setTypeFilter('all');
    setCategoryFilter('all');
    setDateFrom('');
    setDateTo('');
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
      setShowErrors(result.rejectedCount > 0 && result.importedCount === 0);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onAdd}
            className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Transaction
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            Import CSV
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={handleFileChange}
          />
          <button
            type="button"
            onClick={() => exportTransactionsToCSV(transactions, appDate)}
            disabled={transactions.length === 0}
            className="px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>

        <p className="text-xs text-slate-500 tabular-nums">
          CSV format: <span className="font-mono text-slate-700">date,type,category,amount,note</span>
        </p>
      </div>

      {/* CSV Import Summary Banner */}
      {importSummary && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            importSummary.rejectedCount > 0 && importSummary.importedCount === 0
              ? 'bg-red-50 border-red-200 text-red-900'
              : importSummary.rejectedCount > 0
                ? 'bg-amber-50 border-amber-200 text-amber-950'
                : 'bg-emerald-50 border-emerald-200 text-emerald-950'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-medium tabular-nums">
              CSV Import Summary: Imported {importSummary.importedCount}, skipped{' '}
              {importSummary.skippedCount} duplicate{importSummary.skippedCount === 1 ? '' : 's'},
              rejected {importSummary.rejectedCount} invalid row{importSummary.rejectedCount === 1 ? '' : 's'}.
            </p>
            <div className="flex items-center gap-3">
              {importSummary.errors.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowErrors((prev) => !prev)}
                  className="text-xs font-semibold inline-flex items-center gap-1 hover:underline"
                >
                  {showErrors ? 'Hide details' : 'View errors'}
                  {showErrors ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => setImportSummary(null)}
                className="text-xs font-medium opacity-75 hover:opacity-100"
              >
                Dismiss
              </button>
            </div>
          </div>
          {showErrors && importSummary.errors.length > 0 && (
            <ul className="mt-2.5 pt-2.5 border-t border-current/15 space-y-1 text-xs font-mono max-h-40 overflow-y-auto">
              {importSummary.errors.map((err, idx) => (
                <li key={idx}>
                  Row {err.row}: {err.reason}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Search & Filter Panel */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Search input */}
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by note..."
              aria-label="Search transactions by note"
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
            />
          </div>

          {/* Type segmented filter */}
          <div className="md:col-span-3 flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['all', 'expense', 'income'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap ${
                  typeFilter === t
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {/* Category filter */}
          <div className="md:col-span-4">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'all' | Category)}
              aria-label="Filter by category"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
            >
              <option value="all">All categories</option>
              {ALL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <label className="inline-flex items-center gap-1.5">
              <span>From</span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900"
              />
            </label>
            <label className="inline-flex items-center gap-1.5">
              <span>To</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900"
              />
            </label>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-xs font-medium text-slate-700 hover:text-slate-900 underline ml-1"
              >
                Reset filters
              </button>
            )}
          </div>

          <div className="text-xs text-slate-600 tabular-nums">
            Showing <span className="font-medium text-slate-900">{filtered.length}</span> entries
            <span className="mx-1.5 text-slate-300">·</span>
            <span className="text-emerald-700 font-mono">+{formatINR(filteredTotals.income)}</span>
            <span className="mx-1.5 text-slate-300">·</span>
            <span className="text-slate-900 font-mono">-{formatINR(filteredTotals.expense)}</span>
          </div>
        </div>
      </div>

      {/* Transactions List */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              {transactions.length === 0
                ? 'No transactions recorded yet'
                : 'No transactions match your filters'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {transactions.length === 0
                ? 'Add an expense or income, or import a CSV file to get started.'
                : 'Try adjusting your search query, category, or date range.'}
            </p>
            {transactions.length === 0 ? (
              <button
                type="button"
                onClick={onAdd}
                className="mt-4 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
              >
                Add First Transaction
              </button>
            ) : (
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-4 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Note</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filtered.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 text-slate-600 tabular-nums whitespace-nowrap">
                        {formatReadableDate(tx.date)}
                      </td>
                      <td className="py-3 px-4 text-slate-900 font-medium max-w-xs truncate">
                        {tx.note}
                        {tx.isRecurring && (
                          <span className="ml-2 text-xs font-normal text-slate-400">
                            · Recurring
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                        {tx.category}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`text-xs font-medium ${
                            tx.type === 'income' ? 'text-emerald-700' : 'text-red-600'
                          }`}
                        >
                          {tx.type === 'income' ? 'Income' : 'Expense'}
                        </span>
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                          tx.type === 'income' ? 'text-emerald-700' : 'text-slate-900'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'}
                        {formatINR(tx.amount)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEdit(tx)}
                            aria-label={`Edit ${tx.note}`}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(tx)}
                            aria-label={`Delete ${tx.note}`}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked List */}
            <div className="md:hidden divide-y divide-slate-100">
              {filtered.map((tx) => (
                <div key={tx.id} className="p-4 flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 leading-snug">
                        {tx.note}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {tx.category}
                        <span aria-hidden="true"> · </span>
                        {formatReadableDate(tx.date)}
                        {tx.isRecurring ? ' · Recurring' : ''}
                      </p>
                    </div>
                    <p
                      className={`text-sm font-mono tabular-nums font-semibold shrink-0 ${
                        tx.type === 'income' ? 'text-emerald-700' : 'text-slate-900'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {formatINR(tx.amount)}
                    </p>
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => onEdit(tx)}
                      className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 inline-flex items-center gap-1"
                    >
                      <Pencil className="w-3 h-3" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(tx)}
                      className="px-2.5 py-1 text-xs font-medium text-red-700 bg-red-50 rounded-md hover:bg-red-100 inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
