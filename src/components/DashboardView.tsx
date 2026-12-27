import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  Plus,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { NavTab, Subscription, Transaction } from '../types';
import { formatFullMonth, formatReadableDate } from '../utils/dates';
import { DashboardSummary } from '../utils/finance';
import { formatINR } from '../utils/format';

interface DashboardViewProps {
  summary: DashboardSummary;
  transactions: Transaction[];
  subscriptions: Subscription[];
  onNavigate: (tab: NavTab) => void;
  onAddTransaction: () => void;
  onAddSubscription: () => void;
  onLoadDemo: () => void;
}

export function DashboardView({
  summary,
  transactions,
  subscriptions,
  onNavigate,
  onAddTransaction,
  onAddSubscription,
  onLoadDemo,
}: DashboardViewProps) {
  const isEmpty = transactions.length === 0 && subscriptions.length === 0;
  const recentTransactions = [...transactions]
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
    .slice(0, 6);

  const hasAlerts =
    summary.budgetAlerts.length > 0 ||
    summary.upcomingRenewals.length > 0 ||
    summary.overdueRenewals.length > 0;

  const forecastDiff =
    summary.effectiveBudget > 0
      ? summary.forecast.monthEndSpend - summary.effectiveBudget
      : 0;
  const forecastExceeds = summary.effectiveBudget > 0 && forecastDiff > 0;

  if (isEmpty) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 sm:p-12 text-center max-w-2xl mx-auto mt-6">
        <div className="w-12 h-12 rounded-xl bg-slate-900 text-emerald-400 flex items-center justify-center mx-auto mb-4">
          <TrendingUp className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Welcome to Bachat</h2>
        <p className="text-sm text-slate-600 mt-2 max-w-md mx-auto leading-relaxed">
          Track pocket money, hostel expenses, monthly budgets with automatic carry-over, and upcoming subscriptions before you get charged.
        </p>
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={onLoadDemo}
            className="w-full sm:w-auto px-5 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            Load Demo Data
          </button>
          <button
            type="button"
            onClick={onAddTransaction}
            className="w-full sm:w-auto px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Add First Transaction
          </button>
        </div>
        <p className="text-xs text-slate-500 mt-5">
          All data stays saved privately in your browser&apos;s local storage.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Active Alerts Section (Budget warnings & Upcoming renewals) */}
      {hasAlerts && (
        <section aria-label="Active alerts" className="space-y-2.5">
          {summary.overdueRenewals.map(({ subscription, daysUntilRenewal }) => (
            <div
              key={`overdue-${subscription.id}`}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 bg-red-50 border border-red-200 rounded-xl"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <CalendarClock className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <p className="text-sm text-red-900 leading-snug">
                  <span className="font-semibold">Renewal overdue:</span>{' '}
                  {subscription.name} ({formatINR(subscription.amount)}/{subscription.billingCycle === 'Yearly' ? 'yr' : 'mo'}) was due{' '}
                  {Math.abs(daysUntilRenewal)} {Math.abs(daysUntilRenewal) === 1 ? 'day' : 'days'} ago.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('subscriptions')}
                className="text-xs font-semibold text-red-700 hover:text-red-900 hover:underline whitespace-nowrap shrink-0 self-start sm:self-center"
              >
                Manage subscription
              </button>
            </div>
          ))}

          {summary.upcomingRenewals.map(({ subscription, daysUntilRenewal }) => (
            <div
              key={`upcoming-${subscription.id}`}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 bg-amber-50 border border-amber-200 rounded-xl"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <CalendarClock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <p className="text-sm text-amber-950 leading-snug">
                  <span className="font-semibold">
                    {daysUntilRenewal === 0
                      ? 'Renews today:'
                      : daysUntilRenewal === 1
                        ? 'Renews tomorrow:'
                        : `Renews in ${daysUntilRenewal} days:`}
                  </span>{' '}
                  {subscription.name} — {formatINR(subscription.amount)} ({subscription.billingCycle}) on{' '}
                  {formatReadableDate(subscription.nextRenewalDate)}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('subscriptions')}
                className="text-xs font-semibold text-amber-800 hover:text-amber-950 hover:underline whitespace-nowrap shrink-0 self-start sm:self-center"
              >
                Review
              </button>
            </div>
          ))}

          {summary.budgetAlerts.map((alert) => {
            const isExceeded = alert.status === 'exceeded';
            return (
              <div
                key={alert.id}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 rounded-xl border ${
                  isExceeded
                    ? 'bg-red-50 border-red-200 text-red-900'
                    : 'bg-amber-50 border-amber-200 text-amber-950'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <AlertTriangle
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      isExceeded ? 'text-red-600' : 'text-amber-700'
                    }`}
                  />
                  <p className="text-sm leading-snug">
                    <span className="font-semibold">
                      {isExceeded ? 'Budget exceeded:' : 'Budget warning:'}
                    </span>{' '}
                    {alert.message}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('budgets')}
                  className={`text-xs font-semibold hover:underline whitespace-nowrap shrink-0 self-start sm:self-center ${
                    isExceeded ? 'text-red-700 hover:text-red-900' : 'text-amber-800 hover:text-amber-950'
                  }`}
                >
                  View budgets
                </button>
              </div>
            );
          })}
        </section>
      )}

      {/* Primary KPI Grid */}
      <section aria-label="Monthly summary" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">
            Balance · {formatFullMonth(summary.currentMonthKey)}
          </p>
          <p
            className={`text-2xl font-bold font-mono tabular-nums mt-2 ${
              summary.balanceThisMonth >= 0 ? 'text-emerald-700' : 'text-red-600'
            }`}
          >
            {formatINR(summary.balanceThisMonth)}
          </p>
          <p className="text-xs text-slate-500 mt-1.5">
            {summary.balanceThisMonth >= 0 ? 'Net savings this month' : 'Spent more than income'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
            Income this month
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-2">
            {formatINR(summary.incomeThisMonth)}
          </p>
          <p className="text-xs text-slate-500 mt-1.5">Pocket money &amp; other credits</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <TrendingDown className="w-3.5 h-3.5 text-red-600" />
            Expenses this month
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-2">
            {formatINR(summary.expenseThisMonth)}
          </p>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            {summary.effectiveBudget > 0
              ? `${Math.round(summary.overallPercent)}% of ${formatINR(summary.effectiveBudget)} budget`
              : 'Set a monthly budget to track limit'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Safe to Spend Today</p>
          <p
            className={`text-2xl font-bold font-mono tabular-nums mt-2 ${
              summary.overallStatus === 'exceeded'
                ? 'text-red-600'
                : summary.overallStatus === 'warning'
                  ? 'text-amber-600'
                  : 'text-emerald-700'
            }`}
          >
            {summary.baseBudget > 0 ? formatINR(summary.safeToSpendToday) : '—'}
          </p>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            {summary.baseBudget > 0
              ? summary.remainingBudget >= 0
                ? `${formatINR(summary.remainingBudget)} left · ${summary.daysLeftInMonth} ${summary.daysLeftInMonth === 1 ? 'day' : 'days'} left`
                : `Exceeded by ${formatINR(Math.abs(summary.remainingBudget))}`
              : 'Set overall budget in Budgets'}
          </p>
        </div>
      </section>

      {/* Secondary KPI Grid: Carry-Over, Subscription Burn, Month-End Forecast */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Carry-Over */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">Carry-Over from Earlier Months</p>
              <span
                className={`text-xs font-medium ${
                  summary.carryOverIn > 0
                    ? 'text-emerald-700'
                    : summary.carryOverIn < 0
                      ? 'text-red-600'
                      : 'text-slate-500'
                }`}
              >
                {summary.carryOverIn > 0
                  ? 'Surplus'
                  : summary.carryOverIn < 0
                    ? 'Deficit'
                    : 'Even'}
              </span>
            </div>
            <p
              className={`text-2xl font-bold font-mono tabular-nums mt-2 ${
                summary.carryOverIn > 0
                  ? 'text-emerald-700'
                  : summary.carryOverIn < 0
                    ? 'text-red-600'
                    : 'text-slate-900'
              }`}
            >
              {summary.carryOverIn > 0 ? '+' : ''}
              {formatINR(summary.carryOverIn)}
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-600 space-y-1 tabular-nums">
            <div className="flex justify-between">
              <span>Base monthly budget</span>
              <span className="font-mono text-slate-900">{formatINR(summary.baseBudget)}</span>
            </div>
            <div className="flex justify-between font-medium">
              <span>Effective budget this month</span>
              <span className="font-mono text-slate-900">{formatINR(summary.effectiveBudget)}</span>
            </div>
          </div>
        </div>

        {/* Monthly Subscription Burn */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">Monthly Subscription Burn</p>
              <button
                type="button"
                onClick={onAddSubscription}
                className="text-xs font-medium text-slate-700 hover:text-slate-900 hover:underline whitespace-nowrap"
              >
                + Add
              </button>
            </div>
            <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-2">
              {formatINR(summary.monthlySubscriptionBurn)}
              <span className="text-xs font-sans font-normal text-slate-500"> / mo</span>
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-600 space-y-1 tabular-nums">
            <div className="flex justify-between">
              <span>Active plans (yearly ÷ 12)</span>
              <span className="font-mono text-slate-900">{summary.activeSubscriptionCount}</span>
            </div>
            <div className="flex justify-between">
              <span>Renewing within 7 days</span>
              <span
                className={`font-mono font-medium ${
                  summary.upcomingRenewals.length > 0 ? 'text-amber-700' : 'text-emerald-700'
                }`}
              >
                {summary.upcomingRenewals.length}
              </span>
            </div>
          </div>
        </div>

        {/* Month-End Forecast */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">Month-End Forecast</p>
              <span
                className={`text-xs font-medium ${
                  summary.effectiveBudget <= 0
                    ? 'text-slate-500'
                    : forecastExceeds
                      ? 'text-red-600'
                      : 'text-emerald-700'
                }`}
              >
                {summary.effectiveBudget <= 0
                  ? 'No budget'
                  : forecastExceeds
                    ? `Over by ${formatINR(forecastDiff)}`
                    : `${formatINR(Math.abs(forecastDiff))} buffer`}
              </span>
            </div>
            <p
              className={`text-2xl font-bold font-mono tabular-nums mt-2 ${
                forecastExceeds ? 'text-red-600' : 'text-slate-900'
              }`}
            >
              {formatINR(summary.forecast.monthEndSpend)}
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-600 space-y-1 tabular-nums">
            <div className="flex justify-between">
              <span>
                Variable pace (day {summary.forecast.dayOfMonth}/{summary.forecast.daysInMonth})
              </span>
              <span className="font-mono text-slate-900">
                {formatINR(summary.forecast.projectedNonRecurring)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Recurring + subs due</span>
              <span className="font-mono text-slate-900">
                {formatINR(
                  summary.forecast.recurringExpensesThisMonth +
                    summary.forecast.activeSubscriptionsDueThisMonth
                )}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Auto-Generated Insight Line */}
      {summary.insightText && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 bg-slate-900 text-slate-100 rounded-xl">
          <p className="text-sm flex items-center gap-2.5 leading-snug">
            <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{summary.insightText}</span>
          </p>
          <button
            type="button"
            onClick={() => onNavigate('analytics')}
            className="text-xs font-medium text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1 whitespace-nowrap shrink-0 self-start sm:self-center"
          >
            See analytics
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Lower Split: Category Budgets & Recent Transactions */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Category Budgets Snapshot */}
        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Category Budgets</h2>
            <button
              type="button"
              onClick={() => onNavigate('budgets')}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1 whitespace-nowrap"
            >
              Manage
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-4">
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
              const statusLabel =
                cb.status === 'exceeded'
                  ? 'Exceeded'
                  : cb.status === 'warning'
                    ? 'Warning'
                    : cb.status === 'safe'
                      ? 'Safe'
                      : 'No limit';

              return (
                <div key={cb.category}>
                  <div className="flex items-baseline justify-between gap-2 text-xs mb-1.5">
                    <span className="font-medium text-slate-800">
                      {cb.category}
                      <span className="text-slate-400 mx-1.5">·</span>
                      <span
                        className={
                          cb.status === 'exceeded'
                            ? 'text-red-600 font-semibold'
                            : cb.status === 'warning'
                              ? 'text-amber-700 font-semibold'
                              : cb.status === 'safe'
                                ? 'text-emerald-700'
                                : 'text-slate-400'
                        }
                      >
                        {statusLabel}
                      </span>
                    </span>
                    <span className="font-mono tabular-nums text-slate-600">
                      <span className="text-slate-900 font-medium">{formatINR(cb.spent)}</span>
                      {cb.budget > 0 && ` / ${formatINR(cb.budget)}`}
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{ width: `${cb.budget > 0 ? barWidth : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Recent Transactions */}
        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Recent Transactions</h2>
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1 whitespace-nowrap"
            >
              View all
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {recentTransactions.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-slate-500">No transactions yet.</p>
              <button
                type="button"
                onClick={onAddTransaction}
                className="mt-3 text-xs font-semibold text-slate-900 hover:underline"
              >
                Add your first transaction
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{tx.note}</p>
                    <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      {tx.category}
                      <span aria-hidden="true"> · </span>
                      {formatReadableDate(tx.date)}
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
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
