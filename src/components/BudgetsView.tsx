import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { Budgets, EXPENSE_CATEGORIES, ExpenseCategory } from '../types';
import { formatFullMonth } from '../utils/dates';
import { DashboardSummary } from '../utils/finance';
import { formatINR } from '../utils/format';

interface BudgetsViewProps {
  budgets: Budgets;
  summary: DashboardSummary;
  onSaveBudgets: (next: Budgets) => void;
}

export function BudgetsView({
  budgets,
  summary,
  onSaveBudgets,
}: BudgetsViewProps) {
  const [overallInput, setOverallInput] = useState(String(budgets.overallMonthlyBudget));
  const [catInputs, setCatInputs] = useState<Record<ExpenseCategory, string>>({
    Food: String(budgets.categoryBudgets.Food ?? 0),
    Travel: String(budgets.categoryBudgets.Travel ?? 0),
    Rent: String(budgets.categoryBudgets.Rent ?? 0),
    Shopping: String(budgets.categoryBudgets.Shopping ?? 0),
    Bills: String(budgets.categoryBudgets.Bills ?? 0),
    Other: String(budgets.categoryBudgets.Other ?? 0),
  });
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setOverallInput(String(budgets.overallMonthlyBudget));
    setCatInputs({
      Food: String(budgets.categoryBudgets.Food ?? 0),
      Travel: String(budgets.categoryBudgets.Travel ?? 0),
      Rent: String(budgets.categoryBudgets.Rent ?? 0),
      Shopping: String(budgets.categoryBudgets.Shopping ?? 0),
      Bills: String(budgets.categoryBudgets.Bills ?? 0),
      Other: String(budgets.categoryBudgets.Other ?? 0),
    });
  }, [budgets]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSavedNotice(false);

    const parsedOverall = Number(overallInput);
    if (!Number.isFinite(parsedOverall) || parsedOverall < 0) {
      setError('Overall monthly budget must be 0 or greater.');
      return;
    }

    const nextCats = {} as Record<ExpenseCategory, number>;
    for (const cat of EXPENSE_CATEGORIES) {
      const val = Number(catInputs[cat] || 0);
      if (!Number.isFinite(val) || val < 0) {
        setError(`${cat} budget must be 0 or greater.`);
        return;
      }
      nextCats[cat] = Math.round(val);
    }

    onSaveBudgets({
      overallMonthlyBudget: Math.round(parsedOverall),
      categoryBudgets: nextCats,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2600);
  };

  const overallBarWidth = Math.min(100, Math.max(0, summary.overallPercent));
  const overallBarColor =
    summary.overallStatus === 'exceeded'
      ? 'bg-red-600'
      : summary.overallStatus === 'warning'
        ? 'bg-amber-500'
        : summary.overallStatus === 'safe'
          ? 'bg-emerald-600'
          : 'bg-slate-300';

  const allocatedSum = EXPENSE_CATEGORIES.reduce(
    (acc, cat) => acc + (Number(catInputs[cat]) || 0),
    0
  );

  return (
    <div className="space-y-6">
      {/* Overall & Safe-to-Spend Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Overall Effective Budget · {formatFullMonth(summary.currentMonthKey)}
              </p>
              <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                {formatINR(summary.expenseThisMonth)}
                <span className="text-sm font-normal text-slate-500">
                  {' '}/ {formatINR(summary.effectiveBudget)}
                </span>
              </p>
            </div>
            <span
              className={`text-xs font-semibold px-2 py-1 rounded ${
                summary.overallStatus === 'exceeded'
                  ? 'bg-red-50 text-red-700 border border-red-200'
                  : summary.overallStatus === 'warning'
                    ? 'bg-amber-50 text-amber-800 border border-amber-200'
                    : summary.overallStatus === 'safe'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-slate-100 text-slate-600'
              }`}
            >
              {summary.overallStatus === 'exceeded'
                ? 'Exceeded (100%+)'
                : summary.overallStatus === 'warning'
                  ? `Warning (${Math.round(summary.overallPercent)}%)`
                  : summary.overallStatus === 'safe'
                    ? `Safe (${Math.round(summary.overallPercent)}%)`
                    : 'Not set'}
            </span>
          </div>

          <div className="mt-4 h-3 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${overallBarColor}`}
              style={{ width: `${summary.effectiveBudget > 0 ? overallBarWidth : 0}%` }}
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 tabular-nums">
            <span>
              Base budget <span className="font-mono text-slate-900">{formatINR(summary.baseBudget)}</span>
              {' '}{summary.carryOverIn >= 0 ? '+' : '−'}{' '}
              carry-over{' '}
              <span
                className={`font-mono font-medium ${
                  summary.carryOverIn > 0
                    ? 'text-emerald-700'
                    : summary.carryOverIn < 0
                      ? 'text-red-600'
                      : 'text-slate-900'
                }`}
              >
                {formatINR(Math.abs(summary.carryOverIn))}
              </span>
            </span>
            <span>
              {summary.remainingBudget >= 0
                ? `${formatINR(summary.remainingBudget)} remaining`
                : `Exceeded by ${formatINR(Math.abs(summary.remainingBudget))}`}
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Safe to Spend Today</p>
            <p
              className={`text-3xl font-bold font-mono tabular-nums mt-2 ${
                summary.overallStatus === 'exceeded'
                  ? 'text-red-600'
                  : summary.overallStatus === 'warning'
                    ? 'text-amber-600'
                    : 'text-emerald-700'
              }`}
            >
              {summary.baseBudget > 0 ? formatINR(summary.safeToSpendToday) : '—'}
            </p>
          </div>
          <p className="text-xs text-slate-500 mt-4 pt-3 border-t border-slate-100 tabular-nums leading-relaxed">
            {summary.baseBudget > 0
              ? summary.remainingBudget >= 0
                ? `${formatINR(summary.remainingBudget)} remaining ÷ ${summary.daysLeftInMonth} ${summary.daysLeftInMonth === 1 ? 'day' : 'days'} left (incl. today).`
                : `Budget exceeded by ${formatINR(Math.abs(summary.remainingBudget))}. Hold off on non-essential spends.`
              : 'Enter an overall monthly budget below to enable daily allowance tracking.'}
          </p>
        </div>
      </div>

      {/* Category Progress + Edit Form */}
      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Monthly Budget Targets</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Alerts appear automatically at 80% (amber warning) and 100% (red exceeded).
            </p>
          </div>
          <div className="flex items-center gap-3">
            {savedNotice && (
              <span className="text-xs font-medium text-emerald-700 inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Saved
              </span>
            )}
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              Save Budgets
            </button>
          </div>
        </div>

        {/* Overall Input */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50 rounded-lg border border-slate-200">
          <div>
            <label htmlFor="overall-budget" className="block text-sm font-semibold text-slate-900">
              Overall Monthly Budget (₹)
            </label>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Sum of category targets: <span className="font-mono">{formatINR(allocatedSum)}</span>
            </p>
          </div>
          <input
            id="overall-budget"
            type="number"
            min="0"
            step="100"
            value={overallInput}
            onChange={(e) => setOverallInput(e.target.value)}
            className="w-full sm:w-44 px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
          />
        </div>

        {/* Per-category inputs + live progress bars */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {summary.categoryBudgets.map((cb) => {
            const barWidth = Math.min(100, Math.max(0, cb.percent));
            const barColor =
              cb.status === 'exceeded'
                ? 'bg-red-600'
                : cb.status === 'warning'
                  ? 'bg-amber-500'
                  : cb.status === 'safe'
                    ? 'bg-emerald-600'
                    : 'bg-slate-300';

            return (
              <div key={cb.category} className="space-y-2 pb-4 border-b border-slate-100 last:border-b-0">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <label
                      htmlFor={`budget-${cb.category}`}
                      className="text-sm font-semibold text-slate-900"
                    >
                      {cb.category}
                    </label>
                    <p className="text-xs text-slate-500 tabular-nums">
                      Spent {formatINR(cb.spent)}
                      {cb.budget > 0 && ` · ${Math.round(cb.percent)}% used`}
                    </p>
                  </div>
                  <input
                    id={`budget-${cb.category}`}
                    type="number"
                    min="0"
                    step="50"
                    value={catInputs[cb.category]}
                    onChange={(e) =>
                      setCatInputs((prev) => ({
                        ...prev,
                        [cb.category]: e.target.value,
                      }))
                    }
                    aria-label={`${cb.category} monthly budget in rupees`}
                    className="w-32 px-3 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                  />
                </div>

                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                    style={{ width: `${cb.budget > 0 ? barWidth : 0}%` }}
                  />
                </div>

                {cb.status === 'exceeded' && (
                  <p className="text-xs font-medium text-red-600 flex items-center gap-1 tabular-nums">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    Exceeded by {formatINR(Math.abs(cb.remaining))}
                  </p>
                )}
                {cb.status === 'warning' && (
                  <p className="text-xs font-medium text-amber-700 flex items-center gap-1 tabular-nums">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    Approaching limit ({formatINR(cb.remaining)} left)
                  </p>
                )}
                {cb.status === 'safe' && (
                  <p className="text-xs text-emerald-700 tabular-nums">
                    Safe · {formatINR(cb.remaining)} left
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {error && (
          <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {error}
          </p>
        )}
      </form>

      {/* Month-by-Month Carry-Over Ledger */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Carry-Over History</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Unused budget rolls forward; overspending is deducted. Editing or deleting older transactions recalculates every later month live.
            </p>
          </div>
          <span className="text-xs text-slate-500 inline-flex items-center gap-1 shrink-0">
            <Info className="w-3.5 h-3.5" />
            Starts from first month with data
          </span>
        </div>

        {summary.carryOverHistory.length === 0 ? (
          <p className="p-6 text-sm text-slate-500 text-center">
            Set an overall monthly budget above to calculate monthly carry-over.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Month</th>
                  <th className="py-3 px-4 text-right">Base Budget</th>
                  <th className="py-3 px-4 text-right">Carry-In</th>
                  <th className="py-3 px-4 text-right">Effective</th>
                  <th className="py-3 px-4 text-right">Spent</th>
                  <th className="py-3 px-4 text-right">Carry-Out</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {summary.carryOverHistory.map((row) => (
                  <tr
                    key={row.monthKey}
                    className={row.isCurrent ? 'bg-slate-50/90 font-medium' : 'hover:bg-slate-50/50'}
                  >
                    <td className="py-3 px-4 text-slate-900 whitespace-nowrap">
                      {formatFullMonth(row.monthKey)}
                      {row.isCurrent && (
                        <span className="ml-2 text-xs font-normal text-slate-500">· Current</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-700 whitespace-nowrap">
                      {formatINR(row.baseBudget)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono whitespace-nowrap ${
                        row.carryIn > 0
                          ? 'text-emerald-700'
                          : row.carryIn < 0
                            ? 'text-red-600'
                            : 'text-slate-500'
                      }`}
                    >
                      {row.carryIn > 0 ? '+' : ''}
                      {formatINR(row.carryIn)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-900 whitespace-nowrap">
                      {formatINR(row.effectiveBudget)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-900 whitespace-nowrap">
                      {formatINR(row.spent)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono font-semibold whitespace-nowrap ${
                        row.carryOut > 0
                          ? 'text-emerald-700'
                          : row.carryOut < 0
                            ? 'text-red-600'
                            : 'text-slate-600'
                      }`}
                    >
                      {row.carryOut > 0 ? '+' : ''}
                      {formatINR(row.carryOut)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
