'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useAppContext } from '../context/AppContext';

function M({ icon, className = '' }) {
  return <span className={`material-symbols-rounded ${className}`} style={{ fontSize: 'inherit' }}>{icon}</span>;
}

const SUGGESTIONS = [
  'Which area is urgent?',
  'How many volunteers are active?',
  'Is blood stock low?',
  'Which NGO needs help?',
];

export default function ChatPage() {
  const { getAIResponse, user } = useAppContext();
  const [messages, setMessages] = useState([
    { 
      role: 'ai', 
      text: `Hi ${user?.name ? user.name.split(' ')[0] : 'Commander'}! I'm your SevaSync AI Operations Assistant. I can analyze real-time data across reports, volunteers, resources, and blood stocks. How can I assist you today?`,
      data: [
        { label: "Active Reports", value: "Live" },
        { label: "Volunteer Status", value: "Live" }
      ]
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef();

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const send = async (queryText = input) => {
    if (!queryText.trim()) return;

    const userMsg = { id: Date.now(), text: queryText, role: 'user' };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      // Simulate network delay for AI realism
      await new Promise(r => setTimeout(r, 800 + Math.random() * 500));
      
      const response = getAIResponse(queryText);
      setMessages(prev => [...prev, { id: Date.now() + 1, ...response, role: 'ai' }]);
    } catch {
      setMessages(prev => [...prev, { id: Date.now() + 1, text: "Apologies, I encountered a sync error. Please try again.", role: 'ai' }]);
    }
    setLoading(false);
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col h-[calc(100vh-120px)] relative">
      <div className="animate-fadeInUp mb-4 shrink-0 px-2">
        <div className="inline-flex items-center gap-2 bg-violet-50 dark:bg-violet-500/10 text-violet-700 dark:text-violet-400 text-xs font-semibold px-3 py-1 rounded-full border border-violet-100 dark:border-violet-500/20 mb-3 shadow-sm">
          <M icon="smart_toy" className="text-sm" /> AI Operations Assistant
        </div>
        <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">Intelligence Chat</h1>
        <p className="text-sm text-slate-400 dark:text-slate-500 mt-1">Ask questions about operations, hotspots, and resources.</p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-6 pb-20 px-2 custom-scrollbar">
        {messages.map((m, i) => (
          <div key={i} className={`flex gap-3 animate-fadeInUp ${m.role === 'user' ? 'justify-end' : ''}`}>
            {m.role === 'ai' && (
              <div className="w-10 h-10 rounded-[1rem] bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white flex-shrink-0 shadow-lg shadow-violet-500/30">
                <M icon="auto_awesome" className="text-lg animate-pulse" />
              </div>
            )}
            
            <div className={`max-w-[85%] sm:max-w-[75%] ${m.role === 'user' ? 'flex flex-col items-end' : ''}`}>
               <div className={`px-5 py-4 text-sm leading-relaxed ${
                 m.role === 'user'
                   ? 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-[1.5rem] rounded-tr-sm shadow-md shadow-blue-500/20'
                   : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[1.5rem] rounded-tl-sm text-slate-700 dark:text-slate-200 shadow-sm'
               }`}>
                 {/* Main Answer Text */}
                 <div dangerouslySetInnerHTML={{ __html: m.text || m.answer }} />
                 
                 {/* Rich Data Cards for AI */}
                 {m.role === 'ai' && m.data && m.data.length > 0 && (
                   <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                     {m.data.map((item, idx) => (
                       <div key={idx} className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-700/50">
                         <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">{item.label}</div>
                         <div className="text-sm font-bold text-slate-800 dark:text-white">{item.value}</div>
                       </div>
                     ))}
                   </div>
                 )}
                 
                 {/* Action Button for AI */}
                 {m.role === 'ai' && m.action && m.link && (
                   <div className="mt-4">
                     <Link href={m.link} className="inline-flex items-center gap-2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all hover:scale-105 active:scale-95 shadow-md">
                       {m.action} <M icon="arrow_forward" className="text-sm" />
                     </Link>
                   </div>
                 )}
               </div>
               
               {/* Metadata */}
               {m.role === 'user' && <div className="text-[10px] font-bold text-slate-400 mt-1.5 mr-2 uppercase tracking-widest">You</div>}
            </div>
            
            {m.role === 'user' && (
              <div className="w-10 h-10 rounded-[1rem] bg-gradient-to-br from-blue-500 to-emerald-400 flex items-center justify-center text-white flex-shrink-0 text-sm font-black shadow-lg">
                {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
              </div>
            )}
          </div>
        ))}
        
        {loading && (
          <div className="flex gap-3">
            <div className="w-10 h-10 rounded-[1rem] bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white flex-shrink-0 shadow-lg shadow-violet-500/30">
              <M icon="auto_awesome" className="text-lg animate-pulse" />
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 !rounded-[1.5rem] !rounded-tl-sm px-6 py-5 shadow-sm">
              <div className="flex gap-1.5">
                <span className="w-2.5 h-2.5 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2.5 h-2.5 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2.5 h-2.5 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Input Area Overlay */}
      <div className="absolute bottom-0 left-0 right-0 pt-4 pb-2 bg-gradient-to-t from-slate-50 dark:from-slate-950 via-slate-50/90 dark:via-slate-950/90 to-transparent">
        {/* Quick suggestions */}
        {messages.length <= 3 && (
          <div className="flex flex-wrap justify-center gap-2 mb-4 px-2">
            {SUGGESTIONS.map((s, i) => (
              <button key={i} onClick={() => send(s)}
                className="bg-white/80 dark:bg-slate-900/80 backdrop-blur border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 text-[11px] font-bold tracking-wide px-4 py-2.5 rounded-full hover:bg-violet-50 dark:hover:bg-violet-500/10 hover:text-violet-700 dark:hover:text-violet-400 hover:border-violet-200 dark:hover:border-violet-500/30 hover:-translate-y-0.5 transition-all shadow-sm hover:shadow-md">
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Input Field */}
        <div className="max-w-3xl mx-auto px-4 w-full">
          <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-2 flex items-center gap-2 shadow-[0_8px_30px_rgb(0,0,0,0.08)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.4)] border border-slate-200 dark:border-slate-800">
            <div className="w-10 h-10 flex items-center justify-center text-slate-400 shrink-0 pl-2">
               <M icon="search" className="text-xl" />
            </div>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && send(input)}
              placeholder="Ask anything about reports, blood stocks, or active responders..."
              className="flex-1 bg-transparent border-none py-3 text-sm font-medium text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none"
            />
            <button onClick={() => send(input)} disabled={!input.trim() || loading}
              className="w-12 h-12 rounded-full bg-slate-900 hover:bg-violet-600 dark:bg-white dark:hover:bg-violet-500 dark:text-slate-900 text-white flex items-center justify-center shadow-md disabled:opacity-40 disabled:hover:bg-slate-900 disabled:hover:scale-100 hover:scale-105 active:scale-95 transition-all">
              <M icon="arrow_upward" className="text-xl" />
            </button>
          </div>
          <div className="text-center mt-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            AI Assistant uses real-time platform data. Verification recommended.
          </div>
        </div>
      </div>
    </div>
  );
}
