import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User } from 'lucide-react';
import api from '../../api/client';

export default function AskCoachPage() {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Salam! Main aap ka Coach hoon. Workout ya fitness ke baare mein kuch bhi poochein.' },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = async (e) => {
    e.preventDefault();
    const question = input.trim();
    if (!question || loading) return;

    const history = messages.slice(1);
    setMessages((m) => [...m, { role: 'user', content: question }]);
    setInput('');
    setLoading(true);

    try {
      const res = await api.post('/api/coach/ask', { question, history });
      setMessages((m) => [...m, { role: 'assistant', content: res.data.answer }]);
    } catch (err) {
      setMessages((m) => [
        ...m,
        { role: 'assistant', content: err.response?.data?.message || 'Kuch masla aa gaya, dobara try karo.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto flex flex-col h-[calc(100vh-9rem)]">
      <div className="mb-3">
        <h1 className="text-2xl font-black text-slate-900">ASK COACH</h1>
        <p className="text-xs text-slate-500">AI assistant. Ye certified trainer ya doctor ki salah nahi hai.</p>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 bg-[#111622] rounded-2xl p-4 border border-slate-800">
        {messages.map((m, i) => (
          <div key={i} className={`flex gap-2 ${m.role === 'user' ? 'justify-end' : ''}`}>
            {m.role === 'assistant' && <Bot size={20} className="text-[#ff2d78] mt-1 shrink-0" />}
            <div
              className={`px-3.5 py-2.5 rounded-xl text-sm whitespace-pre-wrap max-w-[85%] ${
                m.role === 'user' ? 'bg-[#ff2d78] text-white' : 'bg-white/5 text-slate-200'
              }`}
            >
              {m.content}
            </div>
            {m.role === 'user' && <User size={20} className="text-slate-400 mt-1 shrink-0" />}
          </div>
        ))}
        {loading && <div className="text-xs text-slate-400">Coach likh raha hai...</div>}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={send} className="mt-3 flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={500}
          placeholder="Jaise: pet ki charbi kaise kam karun?"
          className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:outline-none focus:border-[#ff2d78]"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-4 rounded-xl bg-[#ff2d78] text-white disabled:opacity-50"
        >
          <Send size={18} />
        </button>
      </form>
    </div>
  );
}