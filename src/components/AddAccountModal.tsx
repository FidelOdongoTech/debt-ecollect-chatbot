import { useState } from 'react';
import { X, AlertCircle } from 'lucide-react';
import type { Account } from '@/types';

interface AddAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (account: Omit<Account, 'id' | 'created_at'>) => void;
}

export function AddAccountModal({ isOpen, onClose, onAdd }: AddAccountModalProps) {
  const [name, setName] = useState('');
  const [dpd, setDpd] = useState('');
  const [balance, setBalance] = useState('');
  const [status, setStatus] = useState('Active');
  const [lastAction, setLastAction] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) { setError('Debtor name is required.'); return; }
    if (!dpd || isNaN(Number(dpd)) || Number(dpd) < 0) { setError('Valid DPD is required.'); return; }
    if (!balance || isNaN(Number(balance)) || Number(balance) <= 0) { setError('Valid balance is required.'); return; }

    onAdd({
      name: name.trim(),
      dpd: Number(dpd),
      balance: Number(balance),
      status,
      last_action: lastAction.trim() || undefined,
    });

    setName(''); setDpd(''); setBalance(''); setStatus('Active'); setLastAction('');
    onClose();
  };

  const inputClass = "w-full px-3 py-2 text-[13px] bg-white border border-surface-300 rounded-md text-surface-900 placeholder:text-surface-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all";
  const labelClass = "block text-[11px] font-semibold text-surface-500 uppercase tracking-wider mb-1";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center animate-fade-in">
      <div className="absolute inset-0 bg-surface-900/50 backdrop-blur-[2px]" onClick={onClose} />

      <div className="relative w-full max-w-md mx-4 bg-white rounded-lg shadow-2xl shadow-surface-900/20 animate-scale-in overflow-hidden border border-surface-200">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-surface-200 bg-surface-50">
          <div>
            <h2 className="text-[14px] font-semibold text-surface-900">New Account</h2>
            <p className="text-[11px] text-surface-500 mt-0.5">Register a debtor account</p>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-surface-200 text-surface-400 hover:text-surface-600 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-2.5 rounded-md bg-danger-50 border border-danger-500/20 text-danger-700 text-[12px]">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              {error}
            </div>
          )}

          <div>
            <label className={labelClass}>Debtor Name *</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Wanjiku Mwangi" className={inputClass} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>DPD *</label>
              <input type="number" value={dpd} onChange={(e) => setDpd(e.target.value)} placeholder="0" min="0" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Balance (KES) *</label>
              <input type="number" value={balance} onChange={(e) => setBalance(e.target.value)} placeholder="0.00" min="0" step="0.01" className={inputClass} />
            </div>
          </div>

          <div>
            <label className={labelClass}>Status *</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputClass + ' bg-white'}>
              <option value="Active">Active</option>
              <option value="Broken Promise">Broken Promise</option>
              <option value="Bankruptcy Filed">Bankruptcy Filed</option>
              <option value="Payment Plan">Payment Plan</option>
              <option value="Disputed">Disputed</option>
            </select>
          </div>

          <div>
            <label className={labelClass}>Last Action</label>
            <input type="text" value={lastAction} onChange={(e) => setLastAction(e.target.value)} placeholder="e.g., SMS sent 3 days ago" className={inputClass} />
          </div>

          <div className="flex gap-2.5 pt-1">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2 border border-surface-300 rounded-md text-[12px] font-medium text-surface-600 hover:bg-surface-50 transition-colors">
              Cancel
            </button>
            <button type="submit" className="flex-1 px-4 py-2 bg-brand-600 text-white rounded-md text-[12px] font-medium hover:bg-brand-700 transition-colors">
              Add Account
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
