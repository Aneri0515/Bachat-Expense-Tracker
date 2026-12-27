import React, { useEffect, useState } from 'react';
import {
  BillingCycle,
  EXPENSE_CATEGORIES,
  ExpenseCategory,
  Subscription,
  SubscriptionStatus,
} from '../types';
import { addDaysISO, isValidISODate } from '../utils/dates';
import { formatINR } from '../utils/format';
import { Modal } from './Modal';

interface SubscriptionModalProps {
  open: boolean;
  appDate: string;
  editing: Subscription | null;
  onClose: () => void;
  onSave: (data: Omit<Subscription, 'id'>, editId?: string) => void;
}

export function SubscriptionModal({
  open,
  appDate,
  editing,
  onClose,
  onSave,
}: SubscriptionModalProps) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('Monthly');
  const [category, setCategory] = useState<ExpenseCategory>('Bills');
  const [nextRenewalDate, setNextRenewalDate] = useState(addDaysISO(appDate, 15));
  const [status, setStatus] = useState<SubscriptionStatus>('Active');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editing) {
      setName(editing.name);
      setAmount(String(editing.amount));
      setBillingCycle(editing.billingCycle);
      setCategory(editing.category);
      setNextRenewalDate(editing.nextRenewalDate);
      setStatus(editing.status);
    } else {
      setName('');
      setAmount('');
      setBillingCycle('Monthly');
      setCategory('Bills');
      setNextRenewalDate(addDaysISO(appDate, 15));
      setStatus('Active');
    }
  }, [open, editing, appDate]);

  const parsedAmount = Number(amount);
  const monthlyEquivalent =
    Number.isFinite(parsedAmount) && parsedAmount > 0
      ? billingCycle === 'Yearly'
        ? parsedAmount / 12
        : parsedAmount
      : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Subscription name is required.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Amount must be greater than ₹0.');
      return;
    }
    if (!isValidISODate(nextRenewalDate)) {
      setError('Please enter a valid renewal date.');
      return;
    }

    onSave(
      {
        name: trimmedName,
        amount: Math.round(parsedAmount * 100) / 100,
        billingCycle,
        category,
        nextRenewalDate,
        status,
      },
      editing?.id
    );
    onClose();
  };

  return (
    <Modal
      open={open}
      title={editing ? 'Edit Subscription' : 'Add Subscription'}
      subtitle="Yearly plans count as amount ÷ 12 in your Monthly Subscription Burn."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="sub-name" className="block text-xs font-medium text-slate-600 mb-1.5">
            Service Name
          </label>
          <input
            id="sub-name"
            type="text"
            maxLength={80}
            placeholder="e.g. Spotify Student, Campus Gym, Netflix"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="sub-amount" className="block text-xs font-medium text-slate-600 mb-1.5">
              Amount (₹)
            </label>
            <input
              id="sub-amount"
              type="number"
              step="0.01"
              min="0.01"
              placeholder={billingCycle === 'Yearly' ? 'e.g. 749' : 'e.g. 149'}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              Billing Cycle
            </label>
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
              {(['Monthly', 'Yearly'] as BillingCycle[]).map((cycle) => (
                <button
                  key={cycle}
                  type="button"
                  onClick={() => setBillingCycle(cycle)}
                  className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    billingCycle === cycle
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cycle}
                </button>
              ))}
            </div>
          </div>
        </div>

        {monthlyEquivalent > 0 && billingCycle === 'Yearly' && (
          <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 tabular-nums">
            Equivalent monthly burn: <span className="font-mono font-medium text-slate-900">{formatINR(monthlyEquivalent)}/month</span>
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="sub-category" className="block text-xs font-medium text-slate-600 mb-1.5">
              Category
            </label>
            <select
              id="sub-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="sub-renewal" className="block text-xs font-medium text-slate-600 mb-1.5">
              Next Renewal Date
            </label>
            <input
              id="sub-renewal"
              type="date"
              value={nextRenewalDate}
              onChange={(e) => setNextRenewalDate(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1.5">
            Status
          </label>
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
            {(['Active', 'Paused'] as SubscriptionStatus[]).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatus(st)}
                className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  status === st
                    ? st === 'Active'
                      ? 'bg-white text-emerald-700 shadow-xs'
                      : 'bg-white text-slate-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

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
            {editing ? 'Save Changes' : 'Add Subscription'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
