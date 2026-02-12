export type RiskLevel = 'LOW' | 'HIGH' | 'CRITICAL';

export interface Account {
  id: string;
  name: string;
  dpd: number;
  balance: number;
  status: string;
  last_action?: string;
  created_at?: string;
}

export interface Message {
  id?: string;
  account_id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

export interface ChatState {
  messages: Message[];
  isLoading: boolean;
  isRecording: boolean;
}
