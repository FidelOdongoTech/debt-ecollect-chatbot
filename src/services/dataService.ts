import { supabase } from '@/lib/supabase';
import { mockAccounts } from '@/data/mockData';
import type { Account, Message } from '@/types';

// ── Constants ───────────────────────────────────────────
const ACCOUNTS_KEY = 'ecollect_accounts';
const MESSAGES_PREFIX = 'ecollect_messages_';
// ─────────────────────────────────────────────────────────

// ── localStorage helpers ────────────────────────────────

function getLocalAccounts(): Account[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function setLocalAccounts(accounts: Account[]): void {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    console.warn('[dataService] localStorage write failed for accounts.');
  }
}

// ── Account Operations ──────────────────────────────────

export async function fetchAccounts(): Promise<Account[]> {
  // 1. Try fetching from Supabase first
  try {
    const { data, error } = await supabase
      .from('accounts')
      .select('*')
      .order('created_at', { ascending: true });

    if (!error && data && data.length > 0) {
      const supabaseAccounts = data as Account[];
      // Also grab any local-only accounts (ones added while Supabase was down)
      const localAccounts = getLocalAccounts();
      const supabaseIds = new Set(supabaseAccounts.map((a) => a.id));
      const localOnly = localAccounts.filter((a) => !supabaseIds.has(a.id));
      const merged = [...supabaseAccounts, ...localOnly];
      setLocalAccounts(merged);
      return merged;
    }
  } catch {
    console.warn('[dataService] Supabase unavailable for accounts.');
  }

  // 2. If Supabase failed or empty, check localStorage
  const localAccounts = getLocalAccounts();
  if (localAccounts.length > 0) {
    return localAccounts;
  }

  // 3. First-time load — seed with mock data and persist
  setLocalAccounts(mockAccounts);
  return mockAccounts;
}

export async function addAccount(
  accountData: Omit<Account, 'id' | 'created_at'>
): Promise<Account> {
  const newAccount: Account = {
    ...accountData,
    id: `${Date.now()}`,
    created_at: new Date().toISOString(),
  };

  // 1. Always save to localStorage immediately (guaranteed persistence)
  const current = getLocalAccounts();
  current.push(newAccount);
  setLocalAccounts(current);

  // 2. Try Supabase — match exact schema: id, name, dpd, balance, status, last_action, created_at
  try {
    const { data, error } = await supabase
      .from('accounts')
      .insert([{
        id: newAccount.id,
        name: newAccount.name,
        dpd: newAccount.dpd,
        balance: newAccount.balance,
        status: newAccount.status,
        last_action: newAccount.last_action || null,
        created_at: newAccount.created_at,
      }])
      .select()
      .single();

    if (!error && data) {
      console.log('[dataService] Account saved to Supabase:', data.id);
      // Update localStorage with the Supabase version
      const updated = getLocalAccounts().map((a) =>
        a.id === newAccount.id ? (data as Account) : a
      );
      setLocalAccounts(updated);
      return data as Account;
    } else if (error) {
      console.warn('[dataService] Supabase insert error:', error.message);
    }
  } catch (err) {
    console.warn('[dataService] Supabase insert failed:', err);
  }

  return newAccount;
}

export async function deleteAccount(accountId: string): Promise<void> {
  // Remove from localStorage
  const current = getLocalAccounts().filter((a) => a.id !== accountId);
  setLocalAccounts(current);

  // Try removing from Supabase
  try {
    await supabase.from('accounts').delete().eq('id', accountId);
  } catch {
    // silent
  }

  // Also clear messages for this account
  clearMessages(accountId);
}

// ── Message Operations ──────────────────────────────────

function getLocalMessages(accountId: string): Message[] {
  try {
    const raw = localStorage.getItem(`${MESSAGES_PREFIX}${accountId}`);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function setLocalMessages(accountId: string, messages: Message[]): void {
  try {
    localStorage.setItem(`${MESSAGES_PREFIX}${accountId}`, JSON.stringify(messages));
  } catch {
    console.warn('[dataService] localStorage write failed for messages.');
  }
}

export async function fetchMessages(accountId: string): Promise<Message[]> {
  // localStorage is source of truth for messages
  const localMsgs = getLocalMessages(accountId);
  if (localMsgs.length > 0) return localMsgs;

  // Try Supabase — column is `created_at`, not `timestamp`
  try {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('account_id', accountId)
      .order('created_at', { ascending: true });

    if (!error && data && data.length > 0) {
      setLocalMessages(accountId, data as Message[]);
      return data as Message[];
    }
  } catch {
    console.warn('[dataService] Could not fetch messages from Supabase.');
  }

  return [];
}

export async function saveMessage(message: Message): Promise<void> {
  // Always persist locally
  const existing = getLocalMessages(message.account_id);
  existing.push(message);
  setLocalMessages(message.account_id, existing);

  // Try Supabase — don't send `id` (auto-generated UUID), use `created_at`
  try {
    await supabase.from('messages').insert([{
      account_id: message.account_id,
      role: message.role,
      content: message.content,
      created_at: message.created_at,
    }]);
  } catch {
    // silent fail for POC
  }
}

export function clearMessages(accountId: string): void {
  localStorage.removeItem(`${MESSAGES_PREFIX}${accountId}`);
  // Also try Supabase delete
  try {
    supabase.from('messages').delete().eq('account_id', accountId).then(() => {});
  } catch {
    // silent
  }
}
