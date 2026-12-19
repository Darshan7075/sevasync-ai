'use client';

import React from 'react';
import { motion } from 'framer-motion';

const StatCard = ({ icon: Icon, label, value, subtext, color = "blue", isCrisis }) => {
  const themes = {
    blue: "text-blue-600 bg-blue-50 border-blue-100",
    red: "text-red-500 bg-red-50 border-red-100",
    green: "text-emerald-500 bg-emerald-50 border-emerald-100",
    purple: "text-indigo-600 bg-indigo-50 border-indigo-100",
    amber: "text-amber-500 bg-amber-50 border-amber-100"
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -5 }}
      className={`bg-white p-6 rounded-[2rem] border shadow-sm relative overflow-hidden ${themes[color]} ${isCrisis && color === 'red' ? 'ring-2 ring-red-500 animate-pulse' : ''}`}
    >
      <div className={`p-3 rounded-2xl mb-4 w-fit ${themes[color].split(' border-')[0]}`}>
        <Icon size={24} />
      </div>
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{label}</p>
      <div className="flex items-baseline gap-2">
        <p className="text-3xl font-black text-slate-900 leading-none">{value}</p>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">{subtext}</p>
      </div>
      {isCrisis && color === 'red' && (
        <div className="absolute top-4 right-4">
          <div className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
        </div>
      )}
    </motion.div>
  );
};

export default StatCard;
