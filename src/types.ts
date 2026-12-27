export type ExpenseCategory =
  | 'Food'
  | 'Travel'
  | 'Rent'
  | 'Shopping'
  | 'Bills'
  | 'Other';

export type Category = ExpenseCategory | 'Income';

export type TransactionType = 'expense' | 'income';

export type BillingCycle = 'Monthly' | 'Yearly';

export type SubscriptionStatus = 'Active' | 'Paused';

export type NavTab =
  | 'dashboard'
  | 'transactions'
  | 'subscriptions'
  | 'budgets'
  | 'analytics'
  | 'settings';

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  type: TransactionType;
  category: Category;
  amount: number;
  note: string;
  isRecurring?: boolean;
}

export interface Subscription {
  id: string;
  name: string;
  amount: number;
  billingCycle: BillingCycle;
  category: ExpenseCategory;
  nextRenewalDate: string; // YYYY-MM-DD
  status: SubscriptionStatus;
}

export interface Budgets {
  overallMonthlyBudget: number;
  categoryBudgets: Record<ExpenseCategory, number>;
}

export interface AppState {
  transactions: Transaction[];
  subscriptions: Subscription[];
  budgets: Budgets;
  appDate: string; // YYYY-MM-DD
}

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Food',
  'Travel',
  'Rent',
  'Shopping',
  'Bills',
  'Other',
];

export const ALL_CATEGORIES: Category[] = [...EXPENSE_CATEGORIES, 'Income'];

export const CATEGORY_COLORS: Record<Category, string> = {
  Food: '#ea580c',
  Travel: '#0284c7',
  Rent: '#4f46e5',
  Shopping: '#db2777',
  Bills: '#d97706',
  Other: '#64748b',
  Income: '#16a34a',
};

export const DEFAULT_BUDGETS: Budgets = {
  overallMonthlyBudget: 18000,
  categoryBudgets: {
    Food: 4500,
    Travel: 1500,
    Rent: 7500,
    Shopping: 2000,
    Bills: 1200,
    Other: 1300,
  },
};
