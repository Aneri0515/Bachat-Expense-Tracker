import {
  ArrowLeftRight,
  BarChart3,
  LayoutDashboard,
  PiggyBank,
  Repeat,
  Settings,
  X,
} from 'lucide-react';
import { NavTab } from '../types';
import { formatReadableDate } from '../utils/dates';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  appDate: string;
  renewalAlertCount: number;
  budgetAlertCount: number;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
  { id: 'subscriptions', label: 'Subscriptions', icon: Repeat },
  { id: 'budgets', label: 'Budgets', icon: PiggyBank },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  mobileOpen,
  onCloseMobile,
  appDate,
  renewalAlertCount,
  budgetAlertCount,
}: SidebarProps) {
  const handleClick = (tab: NavTab) => {
    onSelectTab(tab);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex flex-col h-full bg-slate-900 text-slate-200 select-none">
      {/* Brand */}
      <div className="flex items-center justify-between px-5 h-16 border-b border-slate-800 shrink-0">
        <button
          type="button"
          onClick={() => handleClick('dashboard')}
          className="text-left focus-visible:outline-white rounded"
        >
          <span className="text-xl font-bold tracking-tight text-white">Bachat</span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Primary Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Main navigation">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          const alertCount =
            id === 'subscriptions'
              ? renewalAlertCount
              : id === 'budgets'
                ? budgetAlertCount
                : 0;

          return (
            <button
              key={id}
              type="button"
              onClick={() => handleClick(id)}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                <span className="truncate">{label}</span>
              </span>
              {alertCount > 0 && (
                <span
                  className={`text-xs font-mono tabular-nums font-semibold px-1.5 py-0.5 rounded ${
                    id === 'budgets'
                      ? 'bg-red-500/20 text-red-300'
                      : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {alertCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Active App Date Reference */}
      <div className="px-5 py-4 border-t border-slate-800 shrink-0">
        <p className="text-xs text-slate-400">App date</p>
        <p className="text-sm font-mono tabular-nums text-slate-100 mt-0.5">
          {formatReadableDate(appDate)}
        </p>
        <button
          type="button"
          onClick={() => handleClick('settings')}
          className="mt-2 text-xs text-emerald-400 hover:text-emerald-300 hover:underline transition-colors"
        >
          Change date or demo data
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent dark sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 border-r border-slate-800 sticky top-0 h-screen">
        {navContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={onCloseMobile}
          />
          <aside className="relative w-64 max-w-[82vw] h-full shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
