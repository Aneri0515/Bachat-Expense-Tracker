import React, { useEffect, useState } from 'react';
import {
  Category,
  EXPENSE_CATEGORIES,
  Transaction,
  TransactionType,
} from '../types';
import { isValidISODate } from '../utils/dates';
import { Modal } from './Modal';

interface TransactionModalProps {
  open: boolean;
  appDate: string;
  editing: Transaction | null;
  onClose: () => void;
  onSave: (data: Omit<Transaction, 'id'>, editId?: string) => void;
}

export function TransactionModal({
  open,
  appDate,
  editing,
  onClose,
  onSave,
}: TransactionModalProps) {
  const [type, setType] = useState<TransactionType>('expense');
  const [date, setDate] = useState(appDate);
  const [category, setCategory] = useState<Category>('Food');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editing) {
      setType(editing.type);
      setDate(editing.date);
      setCategory(editing.category);
      setAmount(String(editing.amount));
      setNote(editing.note);
      setIsRecurring(Boolean(editing.isRecurring));
    } else {
      setType('expense');
      setDate(appDate);
      setCategory('Food');
      setAmount('');
      setNote('');
      setIsRecurring(false);
    }
  }, [open, editing, appDate]);

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    if (nextType === 'income') {
      setCategory('Income');
      setIsRecurring(false);
    } else if (category === 'Income') {
      setCategory('Food');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);

    if (!isValidISODate(date)) {
      setError('Please enter a valid date (YYYY-MM-DD).');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Amount must be greater than ₹0.');
      return;
    }
    const trimmedNote = note.trim();
    if (!trimmedNote) {
      setError('Please enter a short note describing this transaction.');
      return;
    }
    const finalCategory: Category = type === 'income' ? 'Income' : category;

    onSave(
      {
        date,
        type,
        category: finalCategory,
        amount: Math.round(numericAmount * 100) / 100,
        note: trimmedNote,
        isRecurring: type === 'expense' ? isRecurring || finalCategory === 'Rent' : false,
      },
      editing?.id
    );
    onClose();
  };

  return (
    <Modal
      open={open}
      title={editing ? 'Edit Transaction' : 'Add Transaction'}
      subtitle={editing ? 'Updates recalculate budgets and carry-over automatically.' : 'Log an expense or pocket money income.'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Type segmented control */}
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1.5">
            Type
          </label>
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => handleTypeChange('expense')}
              className={`py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                type === 'expense'
                  ? 'bg-white text-red-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('income')}
              className={`py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                type === 'income'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Income
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="tx-amount" className="block text-xs font-medium text-slate-600 mb-1.5">
              Amount (₹)
            </label>
            <input
              id="tx-amount"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="e.g. 250"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              required
            />
          </div>

          <div>
            <label htmlFor="tx-date" className="block text-xs font-medium text-slate-600 mb-1.5">
              Date
            </label>
            <input
              id="tx-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              required
            />
          </div>
        </div>

        <div>
          <label htmlFor="tx-category" className="block text-xs font-medium text-slate-600 mb-1.5">
            Category
          </label>
          <select
            id="tx-category"
            value={type === 'income' ? 'Income' : category}
            onChange={(e) => {
              const next = e.target.value as Category;
              setCategory(next);
              if (next === 'Rent') setIsRecurring(true);
            }}
            disabled={type === 'income'}
            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 disabled:bg-slate-100 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
          >
            {type === 'income' ? (
              <option value="Income">Income</option>
            ) : (
              EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))
            )}
          </select>
        </div>

        <div>
          <label htmlFor="tx-note" className="block text-xs font-medium text-slate-600 mb-1.5">
            Note
          </label>
          <input
            id="tx-note"
            type="text"
            maxLength={120}
            placeholder={type === 'income' ? 'e.g. Monthly pocket money' : 'e.g. Canteen lunch with friends'}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
            required
          />
        </div>

        {type === 'expense' && (
          <label className="flex items-start gap-2.5 pt-1 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isRecurring || category === 'Rent'}
              disabled={category === 'Rent'}
              onChange={(e) => setIsRecurring(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
            />
            <span className="text-xs text-slate-600 leading-snug">
              <span className="font-medium text-slate-800">Recurring monthly expense</span>
              {' '}— counted once in month-end forecast instead of scaled daily (e.g. PG rent, fixed Wi-Fi bill).
            </span>
          </label>
        )}

        {error && (
          <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            {editing ? 'Save Changes' : 'Add Transaction'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
