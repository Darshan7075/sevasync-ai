'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Timer, MapPin, User, ChevronRight } from 'lucide-react';

const TaskCard = ({ task, onAssign, onStart, onComplete, isCrisis }) => {
  const urgencyColors = {
    Critical: "text-red-600 bg-red-50 border-red-200",
    High: "text-orange-600 bg-orange-50 border-orange-200",
    Medium: "text-amber-600 bg-amber-50 border-amber-200",
    Low: "text-emerald-600 bg-emerald-50 border-emerald-200"
  };

  return (
    <motion.div 
      layout
      className={`bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col gap-5 hover:shadow-md transition-shadow relative overflow-hidden ${isCrisis && task.priority === 'Critical' ? 'ring-2 ring-red-500' : ''}`}
    >
      <div className="flex justify-between items-start">
        <div className="flex flex-col gap-1">
          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">#{task.case_id}</span>
          <h4 className="text-lg font-black text-slate-900 uppercase tracking-tight leading-none">{task.title}</h4>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tight mt-1 flex items-center gap-1">
            <MapPin size={10} className="text-red-500" /> {task.area}
          </span>
        </div>
        <div className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${urgencyColors[task.priority] || urgencyColors.Medium}`}>
          {task.priority}
        </div>
      </div>

      <div className="flex items-center justify-between py-2 border-y border-slate-50">
        <div className="flex items-center gap-2">
          <Timer size={14} className="text-slate-400" />
          <div>
            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">ETA</p>
            <p className="text-xs font-black text-slate-900">{task.eta_minutes}m</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <User size={14} className="text-slate-400" />
          <div>
            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Responder</p>
            <p className="text-xs font-black text-slate-900 uppercase">{task.volunteer_name || 'Unassigned'}</p>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <span className="text-[10px] font-black text-slate-900 uppercase tracking-tight">Mission Progress</span>
          <span className="text-[10px] font-black text-blue-600 uppercase tracking-tight">{task.progress}%</span>
        </div>
        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${task.progress}%` }}
            className="h-full bg-blue-600 rounded-full"
          />
        </div>
      </div>

      <div className="flex gap-2 mt-2">
        {task.status === 'Reported' && (
          <button 
            onClick={() => onAssign(task.case_id)}
            className="flex-1 py-3 bg-blue-600 text-white text-[9px] font-black rounded-xl uppercase tracking-widest shadow-lg shadow-blue-500/20 hover:scale-105 transition-transform"
          >
            Assign Volunteer
          </button>
        )}
        {task.status === 'Assigned' && (
          <button 
            onClick={() => onStart(task.case_id)}
            className="flex-1 py-3 bg-orange-500 text-white text-[9px] font-black rounded-xl uppercase tracking-widest shadow-lg shadow-orange-500/20 hover:scale-105 transition-transform"
          >
            Start Task
          </button>
        )}
        {task.status === 'In Progress' && (
          <button 
            onClick={() => onComplete(task.case_id)}
            className="flex-1 py-3 bg-emerald-600 text-white text-[9px] font-black rounded-xl uppercase tracking-widest shadow-lg shadow-emerald-500/20 hover:scale-105 transition-transform"
          >
            Complete Mission
          </button>
        )}
        {task.status === 'Completed' && (
          <div className="flex-1 py-3 bg-slate-100 text-slate-400 text-[9px] font-black rounded-xl uppercase tracking-widest text-center">
            Resolved ✓
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default TaskCard;
