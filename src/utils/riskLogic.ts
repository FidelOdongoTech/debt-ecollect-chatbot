import type { RiskLevel } from '@/types';

export function calculateRisk(dpd: number, status: string): RiskLevel {
  const normalizedStatus = status.toLowerCase().trim();

  if (normalizedStatus.includes('bankrupt') || dpd > 90) {
    return 'CRITICAL';
  }
  if (dpd > 30) {
    return 'HIGH';
  }
  return 'LOW';
}

export function getRiskColor(risk: RiskLevel): {
  bg: string;
  text: string;
  dot: string;
  border: string;
} {
  switch (risk) {
    case 'CRITICAL':
      return {
        bg: 'bg-red-50',
        text: 'text-red-700',
        dot: 'bg-red-500',
        border: 'border-red-200',
      };
    case 'HIGH':
      return {
        bg: 'bg-amber-50',
        text: 'text-amber-700',
        dot: 'bg-amber-500',
        border: 'border-amber-200',
      };
    case 'LOW':
      return {
        bg: 'bg-emerald-50',
        text: 'text-emerald-700',
        dot: 'bg-emerald-500',
        border: 'border-emerald-200',
      };
  }
}

export function getRiskDescription(risk: RiskLevel): string {
  switch (risk) {
    case 'CRITICAL':
      return 'Immediate attention required. Cease contact if bankruptcy filed.';
    case 'HIGH':
      return 'Escalation recommended. Account significantly overdue.';
    case 'LOW':
      return 'Standard follow-up. Send polite payment reminder.';
  }
}

export function formatCurrency(amount: number): string {
  return `KES ${amount.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
