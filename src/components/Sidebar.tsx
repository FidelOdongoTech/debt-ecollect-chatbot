import { useState } from 'react';
import { Plus, Search, X, Shield, ChevronRight } from 'lucide-react';
import type { Account } from '@/types';
import { calculateRisk, getRiskColor, formatCurrency } from '@/utils/riskLogic';
import { AddAccountModal } from './AddAccountModal';

interface SidebarProps {
  accounts: Account[];
  selectedAccount: Account | null;
  onSelectAccount: (account: Account) => void;
  onAddAccount: (account: Omit<Account, 'id' | 'created_at'>) => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  accounts,
  selectedAccount,
  onSelectAccount,
  onAddAccount,
  isMobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState('');

  const filtered = accounts.filter((a) =>
    a.name.toLowerCase().includes(search.toLowerCase())
  );

  const totalBalance = accounts.reduce((s, a) => s + a.balance, 0);
  const criticalCount = accounts.filter(
    (a) => calculateRisk(a.dpd, a.status) === 'CRITICAL'
  ).length;
  const highCount = accounts.filter(
    (a) => calculateRisk(a.dpd, a.status) === 'HIGH'
  ).length;

  return (
    <>
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-30 lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-40 w-[280px] flex flex-col
          bg-surface-950 text-white border-r border-surface-800
          transform transition-transform duration-200 ease-out
          ${isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        {/* Brand */}
        <div className="flex items-center justify-between px-4 h-[52px] border-b border-surface-800 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-brand-600 flex items-center justify-center">
              <Shield className="w-3.5 h-3.5 text-white" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-[13px] font-semibold tracking-tight text-white">eCollect</span>
              <span className="text-[9px] font-medium text-brand-400 uppercase tracking-[0.1em]">Enterprise</span>
            </div>
          </div>
          <button
            onClick={onCloseMobile}
            className="lg:hidden p-1 rounded hover:bg-surface-800 text-surface-400"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Stats Row */}
        <div className="px-3 py-3 border-b border-surface-800 flex-shrink-0">
          <div className="grid grid-cols-3 gap-1.5">
            <div className="bg-surface-900 rounded-md px-2.5 py-2">
              <div className="text-[9px] font-medium text-surface-500 uppercase tracking-wider">Portfolio</div>
              <div className="text-[13px] font-semibold text-white mt-0.5 tabular-nums">{formatCurrency(totalBalance).replace('KES ', '')}</div>
              <div className="text-[9px] text-surface-500">KES</div>
            </div>
            <div className="bg-surface-900 rounded-md px-2.5 py-2">
              <div className="text-[9px] font-medium text-surface-500 uppercase tracking-wider">Critical</div>
              <div className="text-[13px] font-semibold text-danger-500 mt-0.5 tabular-nums">{criticalCount}</div>
              <div className="text-[9px] text-surface-500">accounts</div>
            </div>
            <div className="bg-surface-900 rounded-md px-2.5 py-2">
              <div className="text-[9px] font-medium text-surface-500 uppercase tracking-wider">High</div>
              <div className="text-[13px] font-semibold text-warn-500 mt-0.5 tabular-nums">{highCount}</div>
              <div className="text-[9px] text-surface-500">accounts</div>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="px-3 pt-3 pb-1 flex-shrink-0">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-surface-500" />
            <input
              type="text"
              placeholder="Search accounts..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-[7px] text-[12px] bg-surface-900 border border-surface-700 rounded-md text-surface-200 placeholder:text-surface-600 focus:outline-none focus:border-brand-500 transition-colors"
            />
          </div>
        </div>

        {/* Section header */}
        <div className="px-3 pt-3 pb-1.5 flex items-center justify-between flex-shrink-0">
          <span className="text-[10px] font-semibold text-surface-500 uppercase tracking-[0.08em]">
            Active Portfolios
          </span>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium text-brand-400 hover:text-brand-300 hover:bg-surface-800 transition-colors"
          >
            <Plus className="w-3 h-3" />
            Add
          </button>
        </div>

        {/* Account List */}
        <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-0.5">
          {filtered.map((account) => {
            const risk = calculateRisk(account.dpd, account.status);
            const colors = getRiskColor(risk);
            const active = selectedAccount?.id === account.id;
            const initials = account.name.split(' ').map((n) => n[0]).join('');

            return (
              <button
                key={account.id}
                onClick={() => { onSelectAccount(account); onCloseMobile(); }}
                className={`
                  w-full text-left px-2.5 py-2.5 rounded-md transition-all duration-150 group flex items-center gap-2.5
                  ${active
                    ? 'bg-brand-600/15 border border-brand-500/25'
                    : 'border border-transparent hover:bg-surface-800/70'
                  }
                `}
              >
                {/* Avatar */}
                <div
                  className={`
                    w-8 h-8 rounded-md flex items-center justify-center text-[11px] font-bold flex-shrink-0
                    ${active ? 'bg-brand-600 text-white' : 'bg-surface-800 text-surface-300 group-hover:bg-surface-700'}
                  `}
                >
                  {initials}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <span className={`text-[12px] font-medium truncate ${active ? 'text-white' : 'text-surface-200'}`}>
                      {account.name}
                    </span>
                    <span
                      className={`flex-shrink-0 inline-flex items-center gap-0.5 px-1.5 py-px rounded text-[9px] font-bold uppercase tracking-wider ${colors.bg} ${colors.text}`}
                    >
                      <span className={`w-1 h-1 rounded-full ${colors.dot}`} />
                      {risk}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-[10px] text-surface-500 tabular-nums">DPD {account.dpd}</span>
                    <span className="text-surface-700 text-[10px]">·</span>
                    <span className="text-[10px] text-surface-500 tabular-nums">{formatCurrency(account.balance)}</span>
                  </div>
                </div>

                <ChevronRight className={`w-3 h-3 flex-shrink-0 ${active ? 'text-brand-400' : 'text-surface-700 group-hover:text-surface-500'}`} />
              </button>
            );
          })}

          {filtered.length === 0 && (
            <div className="text-center py-8">
              <p className="text-[11px] text-surface-600">No accounts found</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-surface-800 flex-shrink-0">
          <div className="text-[9px] text-surface-600 text-center tracking-wide">
            eCollect Enterprise v1.0 — Proof of Concept
          </div>
        </div>
      </aside>

      <AddAccountModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onAdd={onAddAccount}
      />
    </>
  );
}
