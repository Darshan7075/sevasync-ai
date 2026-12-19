'use client';

import React from 'react';
import { Package, Plus, Droplets, Utensils, Stethoscope, Home, Heart } from 'lucide-react';

const ResourceCard = ({ resource, onDispatch }) => {
  const iconMap = {
    'Food Packets': Utensils,
    'Water Stock': Droplets,
    'Medical Kits': Stethoscope,
    'Shelter Kits': Home,
    'Blood Units': Heart
  };
  
  const Icon = iconMap[resource.name] || Package;
  const isLow = resource.available < resource.required;

  return (
    <div className="p-4 bg-slate-50 border border-slate-100 rounded-3xl group">
      <div className="flex justify-between items-center mb-3">
        <div className="flex items-center gap-3">
           <div className={`w-8 h-8 rounded-lg bg-white flex items-center justify-center shadow-sm group-hover:text-blue-600 transition-colors ${isLow ? 'text-red-500' : 'text-slate-400'}`}>
              <Icon size={18} />
           </div>
           <div>
              <p className="text-[10px] font-black text-slate-900 uppercase tracking-tight">{resource.name}</p>
              <p className="text-[9px] font-bold text-slate-400 uppercase">{resource.available} {resource.unit} AVAILABLE</p>
           </div>
        </div>
        <div className="text-right">
           <div className="w-16 h-1.5 bg-white rounded-full overflow-hidden mb-1">
              <div className={`h-full rounded-full ${isLow ? 'bg-red-500 animate-pulse' : 'bg-blue-500'}`} style={{ width: `${Math.min(100, (resource.available / resource.required) * 50)}%` }} />
           </div>
           {isLow && <span className="text-[7px] font-black text-red-500 uppercase">Low Stock</span>}
        </div>
      </div>
      <div className="flex gap-2">
         <button 
           onClick={() => onDispatch(resource.id)}
           className="flex-1 py-2 bg-slate-900 text-white text-[8px] font-black rounded-lg uppercase tracking-widest hover:bg-blue-600 transition-all"
         >
           Dispatch Now
         </button>
         <button className="px-3 py-2 bg-white border border-slate-200 text-slate-400 rounded-lg hover:text-blue-600 transition-all">
           <Plus size={12} />
         </button>
      </div>
    </div>
  );
};

export default ResourceCard;
