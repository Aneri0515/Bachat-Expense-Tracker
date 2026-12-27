import { AppState, DEFAULT_BUDGETS } from '../types';
import { getRealTodayISO, isValidISODate } from './dates';

const STORAGE_KEY = 'bachat_app_state_v1';

export function getInitialState(): AppState {
  const defaultState: AppState = {
    transactions: [],
    subscriptions: [],
    budgets: DEFAULT_BUDGETS,
    appDate: getRealTodayISO(),
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      subscriptions: Array.isArray(parsed.subscriptions) ? parsed.subscriptions : [],
      budgets:
        parsed.budgets && typeof parsed.budgets.overallMonthlyBudget === 'number'
          ? {
              overallMonthlyBudget: Math.max(0, parsed.budgets.overallMonthlyBudget),
              categoryBudgets: {
                ...DEFAULT_BUDGETS.categoryBudgets,
                ...(parsed.budgets.categoryBudgets ?? {}),
              },
            }
          : DEFAULT_BUDGETS,
      appDate:
        typeof parsed.appDate === 'string' && isValidISODate(parsed.appDate)
          ? parsed.appDate
          : getRealTodayISO(),
    };
  } catch {
    return defaultState;
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearStoredState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors gracefully
  }
}
