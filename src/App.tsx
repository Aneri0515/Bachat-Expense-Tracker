import { useCallback, useEffect, useMemo, useState } from 'react';
import { Menu, Plus } from 'lucide-react';
import { AnalyticsView } from './components/AnalyticsView';
import { BudgetsView } from './components/BudgetsView';
import { ConfirmDialog } from './components/ConfirmDialog';
import { DashboardView } from './components/DashboardView';
import { SettingsView } from './components/SettingsView';
import { Sidebar } from './components/Sidebar';
import { SubscriptionModal } from './components/SubscriptionModal';
import { SubscriptionsView } from './components/SubscriptionsView';
import { TransactionModal } from './components/TransactionModal';
import { TransactionsView } from './components/TransactionsView';
import {
  AppState,
  Budgets,
  DEFAULT_BUDGETS,
  NavTab,
  Subscription,
  Transaction,
} from './types';
import { formatFullMonth, formatReadableDate, getRealTodayISO } from './utils/dates';
import { buildDemoData } from './utils/demoData';
import { computeDashboardSummary } from './utils/finance';
import { createId } from './utils/format';
import { clearStoredState, getInitialState, saveState } from './utils/storage';

const PAGE_TITLES: Record<NavTab, string> = {
  dashboard: 'Dashboard',
  transactions: 'Transactions',
  subscriptions: 'Subscriptions',
  budgets: 'Budgets & Carry-Over',
  analytics: 'Analytics',
  settings: 'Settings',
};

export default function App() {
  const [state, setState] = useState<AppState>(() => getInitialState());
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Modals
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [subModalOpen, setSubModalOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<Subscription | null>(null);

  // Confirmations
  const [clearAllConfirmOpen, setClearAllConfirmOpen] = useState(false);
  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);
  const [deletingSub, setDeletingSub] = useState<Subscription | null>(null);

  // Toast feedback
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Persist every state change to localStorage
  useEffect(() => {
    saveState(state);
  }, [state]);

  const summary = useMemo(
    () =>
      computeDashboardSummary(
        state.transactions,
        state.subscriptions,
        state.budgets,
        state.appDate
      ),
    [state.transactions, state.subscriptions, state.budgets, state.appDate]
  );

  // Transaction handlers
  const handleSaveTransaction = (data: Omit<Transaction, 'id'>, editId?: string) => {
    if (editId) {
      setState((prev) => ({
        ...prev,
        transactions: prev.transactions.map((t) =>
          t.id === editId ? { ...data, id: editId } : t
        ),
      }));
      showToast('Transaction updated. Budgets and carry-over recalculated.');
    } else {
      const created: Transaction = { ...data, id: createId('tx') };
      setState((prev) => ({
        ...prev,
        transactions: [created, ...prev.transactions],
      }));
      showToast('Transaction added.');
    }
  };

  const handleConfirmDeleteTransaction = () => {
    if (!deletingTx) return;
    const targetId = deletingTx.id;
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== targetId),
    }));
    setDeletingTx(null);
    showToast('Transaction deleted. Carry-over recalculated.');
  };

  const handleImportTransactions = (newTxs: Transaction[]) => {
    setState((prev) => ({
      ...prev,
      transactions: [...newTxs, ...prev.transactions],
    }));
    showToast(`Imported ${newTxs.length} new transaction${newTxs.length === 1 ? '' : 's'}.`);
  };

  // Subscription handlers
  const handleSaveSubscription = (data: Omit<Subscription, 'id'>, editId?: string) => {
    if (editId) {
      setState((prev) => ({
        ...prev,
        subscriptions: prev.subscriptions.map((s) =>
          s.id === editId ? { ...data, id: editId } : s
        ),
      }));
      showToast('Subscription updated.');
    } else {
      const created: Subscription = { ...data, id: createId('sub') };
      setState((prev) => ({
        ...prev,
        subscriptions: [...prev.subscriptions, created],
      }));
      showToast('Subscription added.');
    }
  };

  const handleToggleSubscriptionStatus = (sub: Subscription) => {
    const nextStatus = sub.status === 'Active' ? 'Paused' : 'Active';
    setState((prev) => ({
      ...prev,
      subscriptions: prev.subscriptions.map((s) =>
        s.id === sub.id ? { ...s, status: nextStatus } : s
      ),
    }));
    showToast(`${sub.name} marked as ${nextStatus}.`);
  };

  const handleConfirmDeleteSubscription = () => {
    if (!deletingSub) return;
    const targetId = deletingSub.id;
    setState((prev) => ({
      ...prev,
      subscriptions: prev.subscriptions.filter((s) => s.id !== targetId),
    }));
    setDeletingSub(null);
    showToast('Subscription deleted.');
  };

  // Budgets handler
  const handleSaveBudgets = (next: Budgets) => {
    setState((prev) => ({ ...prev, budgets: next }));
    showToast('Monthly budgets saved.');
  };

  // Settings / Demo / Clear handlers
  const handleChangeAppDate = (nextDate: string) => {
    setState((prev) => ({ ...prev, appDate: nextDate }));
    showToast(`App date updated to ${formatReadableDate(nextDate)}.`);
  };

  const handleLoadDemo = () => {
    const demo = buildDemoData(state.appDate);
    setState((prev) => ({
      ...prev,
      transactions: demo.transactions,
      subscriptions: demo.subscriptions,
      budgets: demo.budgets,
    }));
    setActiveTab('dashboard');
    showToast('Demo data loaded across the last 3 months.');
  };

  const handleConfirmClearAll = () => {
    clearStoredState();
    setState({
      transactions: [],
      subscriptions: [],
      budgets: DEFAULT_BUDGETS,
      appDate: getRealTodayISO(),
    });
    setClearAllConfirmOpen(false);
    setActiveTab('dashboard');
    showToast('All data cleared.');
  };

  const renewalAlertCount =
    summary.upcomingRenewals.length + summary.overdueRenewals.length;
  const budgetAlertCount = summary.budgetAlerts.length;

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        appDate={state.appDate}
        renewalAlertCount={renewalAlertCount}
        budgetAlertCount={budgetAlertCount}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky compact top bar (well under 15% mobile height) */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-700 hover:bg-slate-100 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg font-bold tracking-tight text-slate-900 truncate">
                {PAGE_TITLES[activeTab]}
              </h1>
              <p className="hidden sm:block text-xs text-slate-500 truncate tabular-nums">
                {formatFullMonth(summary.currentMonthKey)} · Today: {formatReadableDate(state.appDate)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingTx(null);
              setTxModalOpen(true);
            }}
            className="px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Transaction</span>
          </button>
        </header>

        {/* Main scrollable viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              summary={summary}
              transactions={state.transactions}
              subscriptions={state.subscriptions}
              onNavigate={setActiveTab}
              onAddTransaction={() => {
                setEditingTx(null);
                setTxModalOpen(true);
              }}
              onAddSubscription={() => {
                setEditingSub(null);
                setSubModalOpen(true);
              }}
              onLoadDemo={handleLoadDemo}
            />
          )}

          {activeTab === 'transactions' && (
            <TransactionsView
              transactions={state.transactions}
              appDate={state.appDate}
              onAdd={() => {
                setEditingTx(null);
                setTxModalOpen(true);
              }}
              onEdit={(tx) => {
                setEditingTx(tx);
                setTxModalOpen(true);
              }}
              onDelete={(tx) => setDeletingTx(tx)}
              onImportTransactions={handleImportTransactions}
            />
          )}

          {activeTab === 'subscriptions' && (
            <SubscriptionsView
              subscriptions={state.subscriptions}
              summary={summary}
              appDate={state.appDate}
              onAdd={() => {
                setEditingSub(null);
                setSubModalOpen(true);
              }}
              onEdit={(sub) => {
                setEditingSub(sub);
                setSubModalOpen(true);
              }}
              onDelete={(sub) => setDeletingSub(sub)}
              onToggleStatus={handleToggleSubscriptionStatus}
            />
          )}

          {activeTab === 'budgets' && (
            <BudgetsView
              budgets={state.budgets}
              summary={summary}
              onSaveBudgets={handleSaveBudgets}
            />
          )}

          {activeTab === 'analytics' && <AnalyticsView summary={summary} />}

          {activeTab === 'settings' && (
            <SettingsView
              appDate={state.appDate}
              transactions={state.transactions}
              subscriptions={state.subscriptions}
              onChangeAppDate={handleChangeAppDate}
              onLoadDemo={handleLoadDemo}
              onRequestClearAll={() => setClearAllConfirmOpen(true)}
              onImportTransactions={handleImportTransactions}
            />
          )}
        </main>
      </div>

      {/* Add / Edit Modals */}
      <TransactionModal
        open={txModalOpen}
        appDate={state.appDate}
        editing={editingTx}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(null);
        }}
        onSave={handleSaveTransaction}
      />

      <SubscriptionModal
        open={subModalOpen}
        appDate={state.appDate}
        editing={editingSub}
        onClose={() => {
          setSubModalOpen(false);
          setEditingSub(null);
        }}
        onSave={handleSaveSubscription}
      />

      {/* Confirmation Dialogs */}
      <ConfirmDialog
        open={clearAllConfirmOpen}
        title="Clear all data?"
        message="This will permanently delete all transactions, subscriptions, custom budgets, and reset your app date. This action cannot be undone."
        confirmLabel="Clear All Data"
        destructive
        onConfirm={handleConfirmClearAll}
        onCancel={() => setClearAllConfirmOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deletingTx)}
        title="Delete transaction?"
        message={
          deletingTx
            ? `Delete "${deletingTx.note}" (${deletingTx.date})? All later months' carry-over balances will recalculate automatically.`
            : ''
        }
        confirmLabel="Delete"
        destructive
        onConfirm={handleConfirmDeleteTransaction}
        onCancel={() => setDeletingTx(null)}
      />

      <ConfirmDialog
        open={Boolean(deletingSub)}
        title="Delete subscription?"
        message={
          deletingSub
            ? `Remove "${deletingSub.name}" from your tracked subscriptions?`
            : ''
        }
        confirmLabel="Delete"
        destructive
        onConfirm={handleConfirmDeleteSubscription}
        onCancel={() => setDeletingSub(null)}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-sm px-4 py-2.5 rounded-lg shadow-lg border border-slate-700 max-w-[calc(100vw-2.5rem)]"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
