'use client';

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Terminal, Download } from 'lucide-react';

const LogsPanel = ({ logs }) => {
  const [filter, setFilter] = useState('All');

  const filteredLogs = useMemo(() => {
    if (filter === 'All') return logs;
    return logs.filter(l => l.type?.toUpperCase() === filter.toUpperCase());
  }, [logs, filter]);

  return (
    <div className="bg-slate-900 p-10 rounded-[3.5rem] text-white shadow-2xl flex flex-col h-[600px]">
      <div className="flex items-center justify-between mb-10">
        <div className="flex items-center gap-4">
          <Terminal size={20} className="text-slate-500" />
          <h3 className="text-lg font-black uppercase tracking-tighter">Command Logs</h3>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex bg-white/5 p-1 rounded-xl">
             {['All', 'AI', 'Task', 'Vol'].map(f => (
               <button 
                 key={f}
                 onClick={() => setFilter(f)}
                 className={`px-4 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${filter === f ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
               >
                 {f}
               </button>
             ))}
          </div>
          <button className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center hover:bg-white/10 transition-all text-slate-400">
             <Download size={16} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-6 pr-4 custom-scrollbar">
        <AnimatePresence>
          {filteredLogs.map((log, i) => (
            <motion.div 
              key={log.id || i} 
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex gap-5 group"
            >
              <div className="text-[10px] font-mono text-slate-500 whitespace-nowrap pt-1 uppercase">
                [{new Date(log.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', second: '2-digit'})}]
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-1.5">
                  <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest ${log.type === 'CRISIS' ? 'bg-red-600 text-white' : 'bg-blue-600/20 text-blue-400'}`}>
                    {log.type}
                  </span>
                  <div className="h-px flex-1 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <p className="text-[11px] font-medium text-slate-300 leading-relaxed uppercase tracking-tight">
                  {log.message}
                </p>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {filteredLogs.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-slate-700 py-20">
            <p className="text-xs font-black uppercase tracking-widest">No matching tactical logs</p>
          </div>
        )}
      </div>
      
      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(255,255,255,0.02);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255,255,255,0.1);
          border-radius: 10px;
        }
      `}</style>
    </div>
  );
};

export default LogsPanel;
