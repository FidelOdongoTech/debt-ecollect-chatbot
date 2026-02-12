import { useState, useEffect, useCallback } from 'react';
import { Menu, Shield, Zap } from 'lucide-react';
import type { Account, Message } from '@/types';
import { fetchAccounts, addAccount, fetchMessages } from '@/services/dataService';
import { Sidebar } from '@/components/Sidebar';
import { ChatInterface } from '@/components/ChatInterface';

export function App() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isInit, setIsInit] = useState(true);

  useEffect(() => {
    const init = async () => {
      try {
        const data = await fetchAccounts();
        setAccounts(data);
        if (data.length > 0) setSelectedAccount(data[0]);
      } catch (err) {
        console.error('Init failed:', err);
      } finally {
        setIsInit(false);
      }
    };
    init();
  }, []);

  const loadMessages = useCallback(async (accountId: string) => {
    const msgs = await fetchMessages(accountId);
    setMessages(msgs);
  }, []);

  useEffect(() => {
    if (selectedAccount) loadMessages(selectedAccount.id);
  }, [selectedAccount, loadMessages]);

  const handleSelectAccount = (account: Account) => setSelectedAccount(account);

  const handleAddAccount = async (data: Omit<Account, 'id' | 'created_at'>) => {
    const newAccount = await addAccount(data);
    setAccounts((prev) => [...prev, newAccount]);
    setSelectedAccount(newAccount);
  };

  const handleMessagesChange = (newMessages: Message[]) => setMessages(newMessages);

  // Loading screen
  if (isInit) {
    return (
      <div className="flex items-center justify-center h-screen bg-surface-950">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 rounded-lg bg-brand-600 flex items-center justify-center mx-auto">
            <Shield className="w-5 h-5 text-white animate-pulse" />
          </div>
          <div>
            <p className="text-[13px] font-semibold text-white">eCollect Enterprise</p>
            <p className="text-[11px] text-surface-500 mt-0.5">Loading platform...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-surface-50">
      <Sidebar
        accounts={accounts}
        selectedAccount={selectedAccount}
        onSelectAccount={handleSelectAccount}
        onAddAccount={handleAddAccount}
        isMobileOpen={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
      />

      <main className="flex-1 flex flex-col min-w-0 h-screen">
        {/* Mobile top bar */}
        <div className="flex-shrink-0 lg:hidden bg-surface-950 text-white px-3 py-2.5 flex items-center gap-2.5 border-b border-surface-800">
          <button
            onClick={() => setIsMobileOpen(true)}
            className="p-1.5 rounded-md hover:bg-surface-800 text-surface-400"
          >
            <Menu className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2">
            <Shield className="w-3.5 h-3.5 text-brand-400" />
            <span className="text-[12px] font-semibold">eCollect Enterprise</span>
          </div>
        </div>

        {/* Content */}
        {selectedAccount ? (
          <ChatInterface
            account={selectedAccount}
            messages={messages}
            onMessagesChange={handleMessagesChange}
          />
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center space-y-3 px-4">
              <div className="w-12 h-12 rounded-lg bg-surface-100 border border-surface-200 flex items-center justify-center mx-auto">
                <Zap className="w-5 h-5 text-surface-400" />
              </div>
              <div>
                <h2 className="text-[14px] font-semibold text-surface-700">Select an Account</h2>
                <p className="text-[12px] text-surface-400 mt-1 max-w-xs mx-auto">
                  Choose a debtor from the sidebar to begin your AI-assisted collection session.
                </p>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
