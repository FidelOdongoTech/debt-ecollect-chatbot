import type { Account } from '@/types';

export const mockAccounts: Account[] = [
  {
    id: '101',
    name: 'Juma Kamau',
    dpd: 10,
    balance: 500,
    status: 'Active',
    last_action: 'SMS sent 5 days ago',
    created_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: '102',
    name: 'Amina Mohamed',
    dpd: 75,
    balance: 4500,
    status: 'Broken Promise',
    last_action: 'Promise Broken yesterday',
    created_at: new Date(Date.now() - 75 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: '103',
    name: 'Kevin Omondi',
    dpd: 120,
    balance: 12000,
    status: 'Bankruptcy Filed',
    last_action: 'Bankruptcy Filed',
    created_at: new Date(Date.now() - 120 * 24 * 60 * 60 * 1000).toISOString(),
  },
];
