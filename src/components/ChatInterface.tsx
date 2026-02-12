import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Send,
  Mic,
  MicOff,
  Trash2,
  User,
  Bot,
  AlertTriangle,
  Clock,
  Loader2,
  ChevronRight,
  Zap,
} from 'lucide-react';
import type { Account, Message } from '@/types';
import { calculateRisk, getRiskColor, getRiskDescription, formatCurrency } from '@/utils/riskLogic';
import { sendMessage as sendAIMessage } from '@/services/chatService';
import { saveMessage, clearMessages } from '@/services/dataService';

function getSpeechRecognition(): (new () => {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: { [index: number]: { [index: number]: { transcript: string } } } }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}) | null {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const w = window as any;
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

interface ChatInterfaceProps {
  account: Account;
  messages: Message[];
  onMessagesChange: (messages: Message[]) => void;
}

export function ChatInterface({ account, messages, onMessagesChange }: ChatInterfaceProps) {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);

  const risk = calculateRisk(account.dpd, account.status);
  const riskColors = getRiskColor(risk);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => { scrollToBottom(); }, [messages, scrollToBottom]);
  useEffect(() => { inputRef.current?.focus(); }, [account.id]);

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;

    const userMsg: Message = {
      id: `msg-${Date.now()}-user`,
      account_id: account.id,
      role: 'user',
      content: trimmed,
      created_at: new Date().toISOString(),
    };

    const updated = [...messages, userMsg];
    onMessagesChange(updated);
    setInput('');
    setIsLoading(true);
    await saveMessage(userMsg);

    try {
      const aiResponse = await sendAIMessage(account, updated, trimmed);
      const aiMsg: Message = {
        id: `msg-${Date.now()}-ai`,
        account_id: account.id,
        role: 'assistant',
        content: aiResponse,
        created_at: new Date().toISOString(),
      };
      const finalMessages = [...updated, aiMsg];
      onMessagesChange(finalMessages);
      await saveMessage(aiMsg);
    } catch (err) {
      console.error('Chat error:', err);
      const errorMsg: Message = {
        id: `msg-${Date.now()}-error`,
        account_id: account.id,
        role: 'assistant',
        content: 'Error processing request. Please retry.',
        created_at: new Date().toISOString(),
      };
      onMessagesChange([...updated, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleClearChat = () => {
    clearMessages(account.id);
    onMessagesChange([]);
  };

  const toggleRecording = () => {
    const SR = getSpeechRecognition();
    if (!SR) { alert('Speech recognition not supported. Use Chrome or Edge.'); return; }

    if (isRecording && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsRecording(false);
      return;
    }

    const recognition = new SR();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-KE';

    recognition.onresult = (event: { results: { [index: number]: { [index: number]: { transcript: string } } } }) => {
      const transcript = event.results[0][0].transcript;
      setInput((prev) => (prev ? prev + ' ' + transcript : transcript));
      setIsRecording(false);
    };
    recognition.onerror = () => { setIsRecording(false); };
    recognition.onend = () => { setIsRecording(false); };

    recognitionRef.current = recognition;
    recognition.start();
    setIsRecording(true);
  };

  const formatContent = (content: string) => {
    return content.split('\n').map((line, i) => {
      // Bold text
      let html = line.replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold text-surface-900">$1</strong>');
      // Italic
      html = html.replace(/_(.*?)_/g, '<em class="text-surface-400 text-[11px]">$1</em>');

      // Bullet points
      if (line.trim().startsWith('- ') || line.trim().startsWith('• ')) {
        return (
          <div key={i} className="flex gap-1.5 pl-1 py-px">
            <span className="text-brand-500 flex-shrink-0 mt-[3px]">
              <ChevronRight className="w-2.5 h-2.5" />
            </span>
            <span className="text-[13px]" dangerouslySetInnerHTML={{ __html: html.replace(/^[-•]\s*/, '') }} />
          </div>
        );
      }
      // Numbered
      const numMatch = line.trim().match(/^(\d+)\.\s/);
      if (numMatch) {
        return (
          <div key={i} className="flex gap-1.5 pl-1 py-px">
            <span className="text-brand-500 text-[11px] font-bold flex-shrink-0 mt-[2px] w-3 text-right">{numMatch[1]}.</span>
            <span className="text-[13px]" dangerouslySetInnerHTML={{ __html: html.replace(/^\d+\.\s*/, '') }} />
          </div>
        );
      }
      if (line.trim() === '') return <div key={i} className="h-2" />;
      return <p key={i} className="text-[13px]" dangerouslySetInnerHTML={{ __html: html }} />;
    });
  };

  const suggestions = [
    'What should I do with this account?',
    'Draft a call script for me',
    'Is this account compliant?',
    'What are my options here?',
    'Help me negotiate a payment plan',
  ];

  return (
    <div className="flex flex-col h-full bg-surface-50">
      {/* Command Bar Header */}
      <div className="flex-shrink-0 bg-white border-b border-surface-200">
        <div className="px-4 sm:px-5 py-2.5">
          <div className="flex items-center justify-between">
            {/* Left: Account Info */}
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-md bg-surface-900 text-white flex items-center justify-center text-[11px] font-bold">
                {account.name.split(' ').map((n) => n[0]).join('')}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-[14px] font-semibold text-surface-900">{account.name}</h2>
                  <span className={`inline-flex items-center gap-1 px-1.5 py-px rounded text-[9px] font-bold uppercase tracking-wider ${riskColors.bg} ${riskColors.text}`}>
                    <span className={`w-1 h-1 rounded-full ${riskColors.dot}`} />
                    {risk}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-px">
                  <span className="text-[11px] text-surface-500 tabular-nums flex items-center gap-1">
                    <Clock className="w-2.5 h-2.5" /> DPD {account.dpd}
                  </span>
                  <span className="text-surface-300">·</span>
                  <span className="text-[11px] text-surface-500 tabular-nums">{formatCurrency(account.balance)}</span>
                  <span className="text-surface-300 hidden sm:inline">·</span>
                  <span className="hidden sm:inline text-[11px] text-surface-500">{account.status}</span>
                </div>
              </div>
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-1">
              {messages.length > 0 && (
                <button
                  onClick={handleClearChat}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-surface-400 hover:text-danger-600 hover:bg-danger-50 rounded-md transition-colors"
                  title="Clear history"
                >
                  <Trash2 className="w-3 h-3" />
                  <span className="hidden sm:inline">Clear</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Risk Banner — only for CRITICAL */}
        {risk === 'CRITICAL' && (
          <div className="mx-4 sm:mx-5 mb-2.5 flex items-center gap-2 px-3 py-2 rounded-md bg-danger-50 border border-danger-500/15">
            <AlertTriangle className="w-3.5 h-3.5 text-danger-600 flex-shrink-0" />
            <p className="text-[11px] text-danger-700 font-medium">{getRiskDescription(risk)}</p>
          </div>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full">
            <div className="w-12 h-12 rounded-lg bg-surface-100 border border-surface-200 flex items-center justify-center mb-3">
              <Zap className="w-5 h-5 text-brand-500" />
            </div>
            <h3 className="text-[14px] font-semibold text-surface-700">eCollect Assistant</h3>
            <p className="text-[12px] text-surface-400 mt-1 max-w-xs text-center leading-relaxed">
              AI-powered collection advisor. Ask about strategy, compliance, or generate scripts for this account.
            </p>
            <div className="flex flex-wrap gap-1.5 mt-4 justify-center">
              {suggestions.map((s) => (
                <button
                  key={s}
                  onClick={() => setInput(s)}
                  className="px-3 py-1.5 text-[11px] font-medium text-brand-600 bg-brand-50 hover:bg-brand-100 rounded-md transition-colors border border-brand-100"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3 max-w-3xl mx-auto">
            {messages.map((msg, idx) => (
              <div
                key={msg.id || idx}
                className={`flex gap-2.5 animate-slide-up ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <div className="flex-shrink-0 w-7 h-7 rounded-md bg-surface-100 border border-surface-200 flex items-center justify-center mt-0.5">
                    <Bot className="w-3.5 h-3.5 text-surface-500" />
                  </div>
                )}

                <div
                  className={`max-w-[80%] sm:max-w-[75%] rounded-lg px-3.5 py-2.5 text-[13px] leading-relaxed
                    ${msg.role === 'user'
                      ? 'bg-brand-600 text-white rounded-br-sm'
                      : 'bg-white text-surface-700 border border-surface-200 rounded-bl-sm shadow-sm shadow-surface-900/[0.03]'
                    }
                  `}
                >
                  <div className="space-y-0.5">
                    {formatContent(msg.content)}
                  </div>
                  <div className={`text-[10px] mt-2 tabular-nums ${msg.role === 'user' ? 'text-brand-200' : 'text-surface-400'}`}>
                    {new Date(msg.created_at).toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>

                {msg.role === 'user' && (
                  <div className="flex-shrink-0 w-7 h-7 rounded-md bg-brand-600 flex items-center justify-center mt-0.5">
                    <User className="w-3.5 h-3.5 text-white" />
                  </div>
                )}
              </div>
            ))}

            {isLoading && (
              <div className="flex gap-2.5 justify-start animate-slide-up">
                <div className="flex-shrink-0 w-7 h-7 rounded-md bg-surface-100 border border-surface-200 flex items-center justify-center mt-0.5">
                  <Bot className="w-3.5 h-3.5 text-surface-500" />
                </div>
                <div className="bg-white border border-surface-200 rounded-lg rounded-bl-sm px-3.5 py-2.5 shadow-sm shadow-surface-900/[0.03]">
                  <div className="flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-500" />
                    <span className="text-[12px] text-surface-500">Analyzing...</span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Bar */}
      <div className="flex-shrink-0 bg-white border-t border-surface-200 px-4 sm:px-5 py-2.5">
        <div className="flex items-end gap-2 max-w-3xl mx-auto">
          {/* Mic button */}
          <button
            onClick={toggleRecording}
            className={`flex-shrink-0 w-9 h-9 rounded-md flex items-center justify-center transition-all
              ${isRecording
                ? 'bg-danger-500 text-white animate-pulse-ring'
                : 'bg-surface-100 text-surface-400 hover:bg-surface-200 hover:text-surface-600'
              }
            `}
            title={isRecording ? 'Stop recording' : 'Voice input'}
          >
            {isRecording ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
          </button>

          {/* Text input */}
          <div className="flex-1">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Ask about ${account.name}'s account...`}
              rows={1}
              className="w-full px-3.5 py-2 bg-surface-50 border border-surface-200 rounded-md text-[13px] text-surface-800 placeholder:text-surface-400 resize-none focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
              style={{ minHeight: '36px', maxHeight: '96px' }}
              disabled={isLoading}
            />
          </div>

          {/* Send button */}
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className={`flex-shrink-0 w-9 h-9 rounded-md flex items-center justify-center transition-all
              ${input.trim() && !isLoading
                ? 'bg-brand-600 text-white hover:bg-brand-700'
                : 'bg-surface-100 text-surface-300 cursor-not-allowed'
              }
            `}
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>

        {isRecording && (
          <div className="flex items-center gap-1.5 mt-1.5 pl-11 max-w-3xl mx-auto">
            <span className="w-1.5 h-1.5 bg-danger-500 rounded-full animate-pulse" />
            <span className="text-[10px] text-danger-600 font-medium">Listening...</span>
          </div>
        )}
      </div>
    </div>
  );
}
