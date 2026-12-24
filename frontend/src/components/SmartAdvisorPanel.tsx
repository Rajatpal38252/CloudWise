import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bot, Send, Sparkles, X } from 'lucide-react';
import { ADVISOR_FAQS, answerAdvisorQuery, generateContextualInsight } from '../lib/advisor';
import { useAuth } from '../context/AuthContext';

interface Message {
  id: number;
  role: 'assistant' | 'user';
  text: string;
}

interface SmartAdvisorPanelProps {
  open: boolean;
  onClose: () => void;
}

export function SmartAdvisorPanel({ open, onClose }: SmartAdvisorPanelProps) {
  const { latestRecommendation, latestCost } = useAuth();
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      role: 'assistant',
      text: 'Hello! I am CloudWise Smart Advisor — a transparent, rule-based assistant (no paid AI APIs). Ask me about cloud models, budget limits, scoring logic, or optimization tips.',
    },
  ]);

  const insights = generateContextualInsight(latestRecommendation, latestCost);

  const ask = (question: string) => {
    const trimmed = question.trim();
    if (!trimmed) return;
    const reply = answerAdvisorQuery(trimmed, latestRecommendation, latestCost);
    setMessages((prev) => [
      ...prev,
      { id: Date.now(), role: 'user', text: trimmed },
      { id: Date.now() + 1, role: 'assistant', text: reply },
    ]);
    setInput('');
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[65] flex justify-end bg-slate-950/50 backdrop-blur-xs"
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 260 }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-md flex-col border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#00D9FF]/20 to-[#8B5CF6]/20 text-cyan-600 dark:text-[#00D9FF]">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    CloudWise Smart Advisor
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Rule-based local assistant · $0 API cost
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close advisor"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan-700 dark:text-[#00D9FF] mb-1.5">
                  Live Contextual Insights
                </p>
                <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                  {insights.map((ins, i) => (
                    <li key={i} className="leading-relaxed">• {ins}</li>
                  ))}
                </ul>
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Quick Questions
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {ADVISOR_FAQS.slice(0, 4).map((faq) => (
                    <button
                      key={faq.id}
                      type="button"
                      onClick={() => ask(faq.question)}
                      className="rounded-full border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:border-cyan-500/50 hover:text-cyan-600 dark:hover:text-[#00D9FF] transition-colors text-left"
                    >
                      {faq.question}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 pt-1">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex gap-2.5 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    {m.role === 'assistant' && (
                      <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-cyan-500/15 text-cyan-600 dark:text-[#00D9FF]">
                        <Bot className="h-3.5 w-3.5" />
                      </div>
                    )}
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                        m.role === 'user'
                          ? 'bg-cyan-600 dark:bg-[#00D9FF] text-white dark:text-[#070B14] font-medium'
                          : 'bg-slate-100 dark:bg-[#101827] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {m.text}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                ask(input);
              }}
              className="border-t border-slate-200 dark:border-slate-800 p-3 flex items-center gap-2"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about IaaS, PaaS, budget, or RLS…"
                className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#101827] px-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#00D9FF] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Send question"
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-cyan-600 dark:bg-[#00D9FF] text-white dark:text-[#070B14] hover:opacity-90 transition-opacity"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
