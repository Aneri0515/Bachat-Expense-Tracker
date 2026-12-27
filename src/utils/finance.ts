import {
  Budgets,
  EXPENSE_CATEGORIES,
  ExpenseCategory,
  Subscription,
  Transaction,
} from '../types';
import {
  daysBetweenISO,
  generateMonthRange,
  getDaysInMonth,
  getMonthKey,
  parseISODate,
  shiftMonthKey,
} from './dates';
import { formatINR } from './format';

export type BudgetStatus = 'safe' | 'warning' | 'exceeded' | 'unset';

export interface CarryOverRow {
  monthKey: string;
  baseBudget: number;
  carryIn: number;
  effectiveBudget: number;
  spent: number;
  carryOut: number;
  isCurrent: boolean;
}

export interface CategoryBudgetSummary {
  category: ExpenseCategory;
  budget: number;
  spent: number;
  remaining: number;
  percent: number;
  status: BudgetStatus;
}

export interface SubscriptionAlert {
  subscription: Subscription;
  daysUntilRenewal: number;
  isOverdue: boolean;
}

export interface ForecastBreakdown {
  nonRecurringSoFar: number;
  dayOfMonth: number;
  daysInMonth: number;
  projectedNonRecurring: number;
  recurringExpensesThisMonth: number;
  activeSubscriptionsDueThisMonth: number;
  dueSubscriptionsList: Subscription[];
  monthEndSpend: number;
}

export interface MonthlyTrendPoint {
  monthKey: string;
  income: number;
  expense: number;
  balance: number;
}

export interface BudgetAlertItem {
  id: string;
  scope: 'overall' | ExpenseCategory;
  status: 'warning' | 'exceeded';
  percent: number;
  spent: number;
  budget: number;
  message: string;
}

export interface DashboardSummary {
  currentMonthKey: string;
  incomeThisMonth: number;
  expenseThisMonth: number;
  balanceThisMonth: number;
  baseBudget: number;
  carryOverIn: number;
  effectiveBudget: number;
  remainingBudget: number;
  overallPercent: number;
  overallStatus: BudgetStatus;
  daysLeftInMonth: number;
  safeToSpendToday: number;
  monthlySubscriptionBurn: number;
  activeSubscriptionCount: number;
  upcomingRenewals: SubscriptionAlert[];
  overdueRenewals: SubscriptionAlert[];
  categoryBudgets: CategoryBudgetSummary[];
  budgetAlerts: BudgetAlertItem[];
  carryOverHistory: CarryOverRow[];
  forecast: ForecastBreakdown;
  monthlyTrend: MonthlyTrendPoint[];
  categorySpendThisMonth: Record<ExpenseCategory, number>;
  insightText: string;
  allInsights: string[];
}

export function isRecurringTransaction(tx: Transaction): boolean {
  if (tx.type !== 'expense') return false;
  return Boolean(tx.isRecurring || tx.category === 'Rent');
}

export function getMonthlyBurnForSubscription(sub: Subscription): number {
  if (sub.status !== 'Active') return 0;
  return sub.billingCycle === 'Yearly' ? sub.amount / 12 : sub.amount;
}

export function isSubscriptionDueInMonth(sub: Subscription, monthKey: string): boolean {
  if (sub.status !== 'Active') return false;
  if (sub.billingCycle === 'Monthly') return true;
  return getMonthKey(sub.nextRenewalDate) === monthKey;
}

export function getBudgetStatus(spent: number, budget: number): BudgetStatus {
  if (budget <= 0) return 'unset';
  const ratio = spent / budget;
  if (ratio >= 1) return 'exceeded';
  if (ratio >= 0.8) return 'warning';
  return 'safe';
}

export function computeDashboardSummary(
  transactions: Transaction[],
  subscriptions: Subscription[],
  budgets: Budgets,
  appDate: string
): DashboardSummary {
  const currentMonthKey = getMonthKey(appDate);
  const { year, month, day } = parseISODate(appDate);
  const daysInMonth = getDaysInMonth(year, month);
  const dayOfMonth = Math.max(1, Math.min(day, daysInMonth));
  const daysLeftInMonth = Math.max(1, daysInMonth - dayOfMonth + 1);

  // Group monthly totals
  const monthExpenseMap = new Map<string, number>();
  const monthIncomeMap = new Map<string, number>();
  let earliestMonth: string | null = null;

  for (const tx of transactions) {
    const mk = getMonthKey(tx.date);
    if (!earliestMonth || mk < earliestMonth) {
      earliestMonth = mk;
    }
    if (tx.type === 'income') {
      monthIncomeMap.set(mk, (monthIncomeMap.get(mk) ?? 0) + tx.amount);
    } else {
      monthExpenseMap.set(mk, (monthExpenseMap.get(mk) ?? 0) + tx.amount);
    }
  }

  // Carry-over calculation from earliest month with data up to currentMonthKey
  const carryOverHistory: CarryOverRow[] = [];
  let runningCarry = 0;
  let carryOverIn = 0;
  const baseBudget = Math.max(0, budgets.overallMonthlyBudget);

  if (earliestMonth && earliestMonth <= currentMonthKey && baseBudget > 0) {
    const months = generateMonthRange(earliestMonth, currentMonthKey);
    for (const mk of months) {
      const carryIn = runningCarry;
      const spent = monthExpenseMap.get(mk) ?? 0;
      const effectiveBudget = baseBudget + carryIn;
      const carryOut = effectiveBudget - spent;
      const isCurrent = mk === currentMonthKey;

      if (isCurrent) {
        carryOverIn = carryIn;
      }

      carryOverHistory.push({
        monthKey: mk,
        baseBudget,
        carryIn,
        effectiveBudget,
        spent,
        carryOut,
        isCurrent,
      });

      runningCarry = carryOut;
    }
  } else if (baseBudget > 0) {
    const spent = monthExpenseMap.get(currentMonthKey) ?? 0;
    carryOverHistory.push({
      monthKey: currentMonthKey,
      baseBudget,
      carryIn: 0,
      effectiveBudget: baseBudget,
      spent,
      carryOut: baseBudget - spent,
      isCurrent: true,
    });
  }

  // Current month totals
  const currentMonthTxs = transactions.filter(
    (tx) => getMonthKey(tx.date) === currentMonthKey
  );
  const incomeThisMonth = monthIncomeMap.get(currentMonthKey) ?? 0;
  const expenseThisMonth = monthExpenseMap.get(currentMonthKey) ?? 0;
  const balanceThisMonth = incomeThisMonth - expenseThisMonth;

  // Overall budget metrics (with carry-over)
  const effectiveBudget = baseBudget > 0 ? baseBudget + carryOverIn : 0;
  const remainingBudget = effectiveBudget - expenseThisMonth;
  const overallPercent =
    effectiveBudget > 0
      ? (expenseThisMonth / effectiveBudget) * 100
      : expenseThisMonth > 0 && baseBudget > 0
        ? 100
        : 0;
  const overallStatus: BudgetStatus =
    baseBudget <= 0
      ? 'unset'
      : effectiveBudget <= 0
        ? 'exceeded'
        : getBudgetStatus(expenseThisMonth, effectiveBudget);

  const safeToSpendToday =
    baseBudget > 0 ? Math.max(0, remainingBudget / daysLeftInMonth) : 0;

  // Category spend this month & previous month
  const prevMonthKey = shiftMonthKey(currentMonthKey, -1);
  const categorySpendThisMonth: Record<ExpenseCategory, number> = {
    Food: 0,
    Travel: 0,
    Rent: 0,
    Shopping: 0,
    Bills: 0,
    Other: 0,
  };
  const categorySpendPrevMonth: Record<ExpenseCategory, number> = {
    Food: 0,
    Travel: 0,
    Rent: 0,
    Shopping: 0,
    Bills: 0,
    Other: 0,
  };

  let nonRecurringSoFar = 0;
  let recurringExpensesThisMonth = 0;

  for (const tx of transactions) {
    if (tx.type !== 'expense') continue;
    const mk = getMonthKey(tx.date);
    if (mk === currentMonthKey) {
      if (tx.category !== 'Income') {
        categorySpendThisMonth[tx.category] += tx.amount;
      }
      if (isRecurringTransaction(tx)) {
        recurringExpensesThisMonth += tx.amount;
      } else {
        nonRecurringSoFar += tx.amount;
      }
    } else if (mk === prevMonthKey && tx.category !== 'Income') {
      categorySpendPrevMonth[tx.category] += tx.amount;
    }
  }

  // Category budgets
  const categoryBudgets: CategoryBudgetSummary[] = EXPENSE_CATEGORIES.map((category) => {
    const budget = Math.max(0, budgets.categoryBudgets[category] ?? 0);
    const spent = categorySpendThisMonth[category];
    const remaining = budget - spent;
    const percent = budget > 0 ? (spent / budget) * 100 : 0;
    const status = getBudgetStatus(spent, budget);
    return { category, budget, spent, remaining, percent, status };
  });

  // Budget alerts (overall + categories >= 80%)
  const budgetAlerts: BudgetAlertItem[] = [];
  if (overallStatus === 'exceeded') {
    budgetAlerts.push({
      id: 'alert_overall',
      scope: 'overall',
      status: 'exceeded',
      percent: overallPercent,
      spent: expenseThisMonth,
      budget: effectiveBudget,
      message: `Overall monthly budget exceeded by ${formatINR(Math.abs(remainingBudget))}.`,
    });
  } else if (overallStatus === 'warning') {
    budgetAlerts.push({
      id: 'alert_overall',
      scope: 'overall',
      status: 'warning',
      percent: overallPercent,
      spent: expenseThisMonth,
      budget: effectiveBudget,
      message: `You have used ${Math.round(overallPercent)}% of your monthly budget (${formatINR(remainingBudget)} left).`,
    });
  }

  for (const cb of categoryBudgets) {
    if (cb.status === 'exceeded') {
      budgetAlerts.push({
        id: `alert_${cb.category}`,
        scope: cb.category,
        status: 'exceeded',
        percent: cb.percent,
        spent: cb.spent,
        budget: cb.budget,
        message: `${cb.category} exceeded its ${formatINR(cb.budget)} budget by ${formatINR(Math.abs(cb.remaining))}.`,
      });
    } else if (cb.status === 'warning') {
      budgetAlerts.push({
        id: `alert_${cb.category}`,
        scope: cb.category,
        status: 'warning',
        percent: cb.percent,
        spent: cb.spent,
        budget: cb.budget,
        message: `${cb.category} is at ${Math.round(cb.percent)}% of its budget (${formatINR(cb.remaining)} left).`,
      });
    }
  }

  // Subscriptions burn & renewal alerts
  let monthlySubscriptionBurn = 0;
  let activeSubscriptionCount = 0;
  const upcomingRenewals: SubscriptionAlert[] = [];
  const overdueRenewals: SubscriptionAlert[] = [];
  const dueSubscriptionsList: Subscription[] = [];
  let activeSubscriptionsDueThisMonth = 0;

  for (const sub of subscriptions) {
    if (sub.status !== 'Active') continue;
    activeSubscriptionCount++;
    monthlySubscriptionBurn += getMonthlyBurnForSubscription(sub);

    const diff = daysBetweenISO(appDate, sub.nextRenewalDate);
    if (diff >= 0 && diff <= 7) {
      upcomingRenewals.push({ subscription: sub, daysUntilRenewal: diff, isOverdue: false });
    } else if (diff < 0) {
      overdueRenewals.push({ subscription: sub, daysUntilRenewal: diff, isOverdue: true });
    }

    if (isSubscriptionDueInMonth(sub, currentMonthKey)) {
      dueSubscriptionsList.push(sub);
      activeSubscriptionsDueThisMonth += sub.amount;
    }
  }

  upcomingRenewals.sort((a, b) => a.daysUntilRenewal - b.daysUntilRenewal);
  overdueRenewals.sort((a, b) => a.daysUntilRenewal - b.daysUntilRenewal);

  // Month-End Forecast formula:
  // (non-recurring spend so far / day of month * days in month)
  // + all recurring expenses and active subscriptions due that month
  const projectedNonRecurring = (nonRecurringSoFar / dayOfMonth) * daysInMonth;
  const monthEndSpend =
    projectedNonRecurring + recurringExpensesThisMonth + activeSubscriptionsDueThisMonth;

  const forecast: ForecastBreakdown = {
    nonRecurringSoFar,
    dayOfMonth,
    daysInMonth,
    projectedNonRecurring,
    recurringExpensesThisMonth,
    activeSubscriptionsDueThisMonth,
    dueSubscriptionsList,
    monthEndSpend,
  };

  // Last 6 months trend ending at currentMonthKey
  const monthlyTrend: MonthlyTrendPoint[] = [];
  for (let i = -5; i <= 0; i++) {
    const mk = shiftMonthKey(currentMonthKey, i);
    const inc = monthIncomeMap.get(mk) ?? 0;
    const exp = monthExpenseMap.get(mk) ?? 0;
    monthlyTrend.push({
      monthKey: mk,
      income: inc,
      expense: exp,
      balance: inc - exp,
    });
  }

  // Deterministic Insights
  const allInsights: string[] = [];

  // 1. Largest MoM category increase
  let biggestIncrease: { cat: ExpenseCategory; pct: number; cur: number; prev: number } | null =
    null;
  let biggestDrop: { cat: ExpenseCategory; pct: number; cur: number; prev: number } | null = null;

  for (const cat of EXPENSE_CATEGORIES) {
    const cur = categorySpendThisMonth[cat];
    const prev = categorySpendPrevMonth[cat];
    if (prev >= 200 && cur > prev) {
      const pct = Math.round(((cur - prev) / prev) * 100);
      if (pct >= 10 && (!biggestIncrease || pct > biggestIncrease.pct)) {
        biggestIncrease = { cat, pct, cur, prev };
      }
    } else if (prev >= 200 && cur < prev && cur > 0) {
      const pct = Math.round(((prev - cur) / prev) * 100);
      if (pct >= 10 && (!biggestDrop || pct > biggestDrop.pct)) {
        biggestDrop = { cat, pct, cur, prev };
      }
    }
  }

  if (biggestIncrease) {
    allInsights.push(
      `You spent ${biggestIncrease.pct}% more on ${biggestIncrease.cat} this month (${formatINR(biggestIncrease.cur)} vs ${formatINR(biggestIncrease.prev)} last month).`
    );
  }

  if (expenseThisMonth > 0 && monthlySubscriptionBurn > 0) {
    const subShare = Math.round((monthlySubscriptionBurn / expenseThisMonth) * 100);
    allInsights.push(
      `Subscriptions are ${subShare}% of your current monthly spend (${formatINR(monthlySubscriptionBurn)}/month burn).`
    );
  }

  if (biggestDrop) {
    allInsights.push(
      `Good control: ${biggestDrop.cat} spending is down ${biggestDrop.pct}% compared to last month.`
    );
  }

  if (expenseThisMonth > 0) {
    const topCat = EXPENSE_CATEGORIES.reduce((best, cat) =>
      categorySpendThisMonth[cat] > categorySpendThisMonth[best] ? cat : best
    );
    const topShare = Math.round((categorySpendThisMonth[topCat] / expenseThisMonth) * 100);
    allInsights.push(
      `${topCat} is your top spending category this month at ${formatINR(categorySpendThisMonth[topCat])} (${topShare}% of spend).`
    );
  }

  if (currentMonthTxs.length === 0 && activeSubscriptionCount === 0) {
    allInsights.push('Add transactions or load demo data to see personalized spending insights.');
  } else if (allInsights.length === 0 && activeSubscriptionCount > 0) {
    allInsights.push(
      `Your active subscriptions cost ${formatINR(monthlySubscriptionBurn)}/month (${formatINR(monthlySubscriptionBurn * 12)}/year).`
    );
  }

  return {
    currentMonthKey,
    incomeThisMonth,
    expenseThisMonth,
    balanceThisMonth,
    baseBudget,
    carryOverIn,
    effectiveBudget,
    remainingBudget,
    overallPercent,
    overallStatus,
    daysLeftInMonth,
    safeToSpendToday,
    monthlySubscriptionBurn,
    activeSubscriptionCount,
    upcomingRenewals,
    overdueRenewals,
    categoryBudgets,
    budgetAlerts,
    carryOverHistory,
    forecast,
    monthlyTrend,
    categorySpendThisMonth,
    insightText: allInsights[0] ?? '',
    allInsights,
  };
}
