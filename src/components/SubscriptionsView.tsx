import {
  AlertTriangle,
  Download,
  Pause,
  Pencil,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { Subscription } from '../types';
import { exportSubscriptionsToCSV } from '../utils/csv';
import { daysBetweenISO, formatReadableDate } from '../utils/dates';
import {
  DashboardSummary,
  getMonthlyBurnForSubscription,
} from '../utils/finance';
import { formatINR } from '../utils/format';

interface SubscriptionsViewProps {
  subscriptions: Subscription[];
  summary: DashboardSummary;
  appDate: string;
  onAdd: () => void;
  onEdit: (sub: Subscription) => void;
  onDelete: (sub: Subscription) => void;
  onToggleStatus: (sub: Subscription) => void;
}

export function SubscriptionsView({
  subscriptions,
  summary,
  appDate,
  onAdd,
  onEdit,
  onDelete,
  onToggleStatus,
}: SubscriptionsViewProps) {
  const sorted = [...subscriptions].sort((a, b) => {
    if (a.status !== b.status) return a.status === 'Active' ? -1 : 1;
    return a.nextRenewalDate.localeCompare(b.nextRenewalDate);
  });

  const pausedCount = subscriptions.filter((s) => s.status === 'Paused').length;

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onAdd}
            className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Subscription
          </button>
          <button
            type="button"
            onClick={() => exportSubscriptionsToCSV(subscriptions, appDate)}
            disabled={subscriptions.length === 0}
            className="px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
        <p className="text-xs text-slate-500">
          Highlighting renewals within 7 days of {formatReadableDate(appDate)}
        </p>
      </div>

      {/* Burn Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Monthly Subscription Burn</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-2">
            {formatINR(summary.monthlySubscriptionBurn)}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {formatINR(summary.monthlySubscriptionBurn * 12)} / year (yearly plans ÷ 12)
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Active / Paused Plans</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-2">
            {summary.activeSubscriptionCount}
            <span className="text-sm font-sans font-normal text-slate-500">
              {' '}active · {pausedCount} paused
            </span>
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            Due this month: {formatINR(summary.forecast.activeSubscriptionsDueThisMonth)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Renewing Within 7 Days</p>
          <p
            className={`text-2xl font-bold font-mono tabular-nums mt-2 ${
              summary.overdueRenewals.length > 0
                ? 'text-red-600'
                : summary.upcomingRenewals.length > 0
                  ? 'text-amber-600'
                  : 'text-emerald-700'
            }`}
          >
            {summary.upcomingRenewals.length + summary.overdueRenewals.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {summary.overdueRenewals.length > 0
              ? `${summary.overdueRenewals.length} overdue · ${summary.upcomingRenewals.length} upcoming`
              : summary.upcomingRenewals.length > 0
                ? 'Check before auto-debit fires'
                : 'No urgent renewals right now'}
          </p>
        </div>
      </div>

      {/* Subscription Cards Grid */}
      {sorted.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-sm font-medium text-slate-700">No subscriptions tracked yet</p>
          <p className="text-xs text-slate-500 mt-1">
            Add Spotify, Netflix, gym, or cloud storage plans to avoid surprise renewals.
          </p>
          <button
            type="button"
            onClick={onAdd}
            className="mt-4 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
          >
            Add First Subscription
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sorted.map((sub) => {
            const diffDays = daysBetweenISO(appDate, sub.nextRenewalDate);
            const isDueSoon = sub.status === 'Active' && diffDays >= 0 && diffDays <= 7;
            const isOverdue = sub.status === 'Active' && diffDays < 0;
            const monthlyEq = getMonthlyBurnForSubscription(sub);

            return (
              <div
                key={sub.id}
                className={`rounded-xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
                  sub.status === 'Paused'
                    ? 'bg-slate-50 border-slate-200 opacity-85'
                    : isOverdue
                      ? 'bg-red-50/60 border-red-300'
                      : isDueSoon
                        ? 'bg-amber-50/60 border-amber-300'
                        : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-slate-900 truncate">
                        {sub.name}
                      </h3>
                      {isOverdue && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded bg-red-600 text-white whitespace-nowrap">
                          <AlertTriangle className="w-3 h-3" />
                          Overdue {Math.abs(diffDays)}d
                        </span>
                      )}
                      {isDueSoon && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded bg-amber-600 text-white whitespace-nowrap">
                          <AlertTriangle className="w-3 h-3" />
                          {diffDays === 0
                            ? 'Renews today'
                            : diffDays === 1
                              ? 'Renews tomorrow'
                              : `Renews in ${diffDays}d`}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {sub.category}
                      <span aria-hidden="true"> · </span>
                      {sub.billingCycle}
                      <span aria-hidden="true"> · </span>
                      <span
                        className={
                          sub.status === 'Active'
                            ? 'text-emerald-700 font-medium'
                            : 'text-slate-500 font-medium'
                        }
                      >
                        {sub.status}
                      </span>
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-lg font-bold font-mono tabular-nums text-slate-900">
                      {formatINR(sub.amount)}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {sub.billingCycle === 'Yearly'
                        ? sub.status === 'Active'
                          ? `${formatINR(monthlyEq)}/mo eq.`
                          : 'per year'
                        : 'per month'}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-slate-600 tabular-nums">
                    Next renewal:{' '}
                    <span className="font-medium text-slate-900">
                      {formatReadableDate(sub.nextRenewalDate)}
                    </span>
                  </p>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onToggleStatus(sub)}
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      {sub.status === 'Active' ? (
                        <>
                          <Pause className="w-3.5 h-3.5" />
                          Pause
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          Resume
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(sub)}
                      aria-label={`Edit ${sub.name}`}
                      className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-white border border-transparent hover:border-slate-200 transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(sub)}
                      aria-label={`Delete ${sub.name}`}
                      className="p-1.5 rounded-lg text-slate-600 hover:text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
