import { Sparkles } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CATEGORY_COLORS, EXPENSE_CATEGORIES } from '../types';
import { formatFullMonth, formatShortMonth } from '../utils/dates';
import { DashboardSummary } from '../utils/finance';
import { formatINR, formatINRCompact } from '../utils/format';

interface AnalyticsViewProps {
  summary: DashboardSummary;
}

export function AnalyticsView({ summary }: AnalyticsViewProps) {
  const categoryBreakdown = EXPENSE_CATEGORIES.map((category) => ({
    name: category,
    value: Math.round(summary.categorySpendThisMonth[category] * 100) / 100,
    color: CATEGORY_COLORS[category],
  }))
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value);

  const totalCurrentSpend = categoryBreakdown.reduce((s, i) => s + i.value, 0);

  const trendData = summary.monthlyTrend.map((pt) => ({
    label: formatShortMonth(pt.monthKey),
    Income: Math.round(pt.income),
    Expense: Math.round(pt.expense),
  }));

  const hasTrendData = trendData.some((d) => d.Income > 0 || d.Expense > 0);

  return (
    <div className="space-y-6">
      {/* Primary auto-generated insight card */}
      <div className="bg-slate-900 text-white rounded-xl p-5 space-y-2">
        <div className="flex items-start gap-2.5">
          <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-1" />
          <div>
            <p className="text-xs text-slate-400">Spending Insight · {formatFullMonth(summary.currentMonthKey)}</p>
            <p className="text-base font-semibold text-white mt-0.5 leading-snug">
              {summary.insightText}
            </p>
          </div>
        </div>
        {summary.allInsights.length > 1 && (
          <ul className="pl-6 pt-2 border-t border-slate-800 space-y-1 text-xs text-slate-300 list-disc">
            {summary.allInsights.slice(1).map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        )}
      </div>

      {/* Top Row: Donut + Top Spending Horizontal Bar */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Chart 1: Category-wise Spending Donut */}
        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Category Spending Breakdown
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {formatFullMonth(summary.currentMonthKey)} · Total {formatINR(totalCurrentSpend)}
            </p>
          </div>

          {categoryBreakdown.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-500">
              No expense entries for {formatFullMonth(summary.currentMonthKey)} yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={88}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {categoryBreakdown.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val) => formatINR(Number(val ?? 0))}
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        border: 'none',
                        borderRadius: '8px',
                        color: '#f8fafc',
                        fontSize: '12px',
                      }}
                      itemStyle={{ color: '#f8fafc' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2.5 text-xs">
                {categoryBreakdown.map((item) => {
                  const pct =
                    totalCurrentSpend > 0
                      ? Math.round((item.value / totalCurrentSpend) * 100)
                      : 0;
                  return (
                    <div key={item.name} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-slate-700 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="truncate font-medium">{item.name}</span>
                      </span>
                      <span className="font-mono tabular-nums text-slate-900 shrink-0">
                        {formatINR(item.value)}{' '}
                        <span className="text-slate-400">({pct}%)</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Chart 3: Top Spending Categories (Horizontal Bar) */}
        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Top Spending Categories
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Ranked highest to lowest for {formatFullMonth(summary.currentMonthKey)}
            </p>
          </div>

          {categoryBreakdown.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-500">
              Log expenses to rank your top categories.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categoryBreakdown}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                  <XAxis
                    type="number"
                    tickFormatter={(v) => formatINRCompact(Number(v))}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={72}
                    tick={{ fontSize: 12, fill: '#334155', fontWeight: 500 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(val) => [formatINR(Number(val ?? 0)), 'Spent']}
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: 'none',
                      borderRadius: '8px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                    itemStyle={{ color: '#f8fafc' }}
                    cursor={{ fill: '#f1f5f9' }}
                  />
                  <Bar dataKey="value" radius={[0, 6, 6, 0]} maxBarSize={28}>
                    {categoryBreakdown.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {/* Chart 2: Monthly Income vs Expense Trend (Last 6 Months) */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Monthly Income vs Expense Trend
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Last 6 months ending {formatFullMonth(summary.currentMonthKey)}
          </p>
        </div>

        {!hasTrendData ? (
          <div className="h-72 flex items-center justify-center text-sm text-slate-500">
            Add income and expense entries (or load demo data) to compare the last 6 months.
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={trendData}
                margin={{ top: 8, right: 16, left: 4, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 12, fill: '#475569' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v) => formatINRCompact(Number(v))}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                />
                <Tooltip
                  formatter={(val) => formatINR(Number(val ?? 0))}
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                  itemStyle={{ color: '#f8fafc' }}
                  cursor={{ fill: '#f1f5f9' }}
                />
                <Legend
                  wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                />
                <Bar dataKey="Income" fill="#16a34a" radius={[5, 5, 0, 0]} maxBarSize={36} />
                <Bar dataKey="Expense" fill="#dc2626" radius={[5, 5, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}
