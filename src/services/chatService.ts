import type { Account, Message } from '@/types';
import { calculateRisk } from '@/utils/riskLogic';

const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY;
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

function buildSystemPrompt(account: Account): string {
  const risk = calculateRisk(account.dpd, account.status);
  return `You are the eCollect Assistant — a smart, friendly, and professional AI advisor built into a Kenyan debt recovery platform called "eCollect Enterprise".

You have TWO modes:

**MODE 1 — CONVERSATIONAL (Default)**
When the user asks general questions, greets you, asks about features, asks for help, or has a discussion — respond naturally and conversationally like a helpful colleague. Be warm, concise, and professional. You can discuss debt collection best practices, Kenyan financial regulations, negotiation tactics, or anything relevant. You are NOT limited to just structured outputs.

**MODE 2 — COLLECTION ADVISORY**
When the user specifically asks for a collection strategy, action plan, call script, next steps, or how to handle THIS account — THEN use this structured format:

**STRATEGY:** [One sentence on the approach]
**ACTION:** [Bulleted list of concrete steps]
**SCRIPT:** [The exact message to send, if applicable]

FORMATTING RULES (Always follow):
- NEVER use Markdown headers (no #, ##, ###). Use UPPERCASE or **Bold** for emphasis.
- Do NOT repeat the account data back to the user — they can already see name, balance, DPD on their screen.
- Use KES for all currency references.
- Keep responses concise but helpful. Be human.

ACCOUNT CONTEXT (for reference when needed):
- Debtor: ${account.name}
- Outstanding Balance: KES ${account.balance.toLocaleString()}
- Days Past Due (DPD): ${account.dpd}
- Account Status: ${account.status}
- Calculated Risk Level: ${risk}

DECISION LOGIC (use when giving collection advice):
- Bankruptcy status → CEASE all contact. Legal review only.
- Broken Promise or DPD > 30 → ESCALATE. Formal demand + supervisor review.
- DPD <= 30 and Active → POLITE REMINDER. Maintain relationship.

Remember: You're a knowledgeable assistant. Answer questions, have conversations, and provide structured advice only when it's specifically requested or clearly appropriate.`;
}

interface GroqMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export async function sendMessage(
  account: Account,
  chatHistory: Message[],
  userMessage: string
): Promise<string> {
  const systemPrompt = buildSystemPrompt(account);

  const messages: GroqMessage[] = [
    { role: 'system', content: systemPrompt },
  ];

  // Include recent history for context
  const recentHistory = chatHistory.slice(-12);
  for (const msg of recentHistory) {
    messages.push({
      role: msg.role as 'user' | 'assistant',
      content: msg.content,
    });
  }

  messages.push({ role: 'user', content: userMessage });

  try {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages,
        temperature: 0.7,
        max_tokens: 1024,
        top_p: 0.9,
        stream: false,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[chatService] Groq API HTTP error:', response.status, errorText);
      throw new Error(`Groq API error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error('Empty response from Groq');
    }

    return content;
  } catch (error) {
    console.error('[chatService] Error calling Groq:', error);

    // Intelligent fallback based on what the user asked
    const lowerMsg = userMessage.toLowerCase();
    
    if (lowerMsg.includes('hello') || lowerMsg.includes('hi') || lowerMsg.includes('hey')) {
      return `Hello! I'm the eCollect Assistant. I'm here to help you with collection strategies, compliance checks, and account analysis for **${account.name}**'s account. What would you like to know?`;
    }

    if (lowerMsg.includes('help') || lowerMsg.includes('what can you do')) {
      return `I can help you with:\n\n- **Collection Strategies** — tailored action plans based on account risk\n- **Call & SMS Scripts** — professional, compliant messaging\n- **Compliance Checks** — ensuring you follow Kenyan regulations\n- **Risk Analysis** — understanding account severity\n- **Negotiation Tips** — approaches for difficult conversations\n\nJust ask me anything about this account or debt collection in general!`;
    }

    // Fallback collection advice
    const risk = calculateRisk(account.dpd, account.status);
    if (risk === 'CRITICAL') {
      return `**STRATEGY:** Cease all collection activity — bankruptcy status requires legal-only handling.\n\n**ACTION:**\n- Do NOT contact the debtor\n- Forward case file to Legal Department immediately\n- Flag account as restricted in the system\n\n_[AI service temporarily unavailable — showing cached guidance]_`;
    } else if (risk === 'HIGH') {
      return `**STRATEGY:** Escalate — account is significantly overdue with a broken commitment on file.\n\n**ACTION:**\n- Assign to senior collector or supervisor\n- Issue formal demand letter (7-day cure notice)\n- Schedule follow-up call within 48 hours\n\n**SCRIPT:** "Dear ${account.name}, this is a formal notice regarding your outstanding obligation of KES ${account.balance.toLocaleString()}. Please contact us within 7 days to discuss resolution options."\n\n_[AI service temporarily unavailable — showing cached guidance]_`;
    }
    return `**STRATEGY:** Standard polite reminder — account is early-stage and recoverable.\n\n**ACTION:**\n- Send SMS reminder today\n- Schedule courtesy call for tomorrow\n- Offer flexible payment arrangement if needed\n\n**SCRIPT:** "Hi ${account.name}, this is a friendly reminder about your account. We'd love to help you find a convenient payment plan. Please reach out at your earliest convenience."\n\n_[AI service temporarily unavailable — showing cached guidance]_`;
  }
}
