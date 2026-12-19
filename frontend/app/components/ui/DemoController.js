'use client';

import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { useAppContext } from '../../context/AppContext';

function M({ icon, className = '' }) {
  return <span className={`material-symbols-rounded ${className}`} style={{ fontSize: 'inherit' }}>{icon}</span>;
}

export default function DemoController() {
  const { processNewReport, allocateResource, syncAllData } = useAppContext();
  const [open, setOpen] = useState(false);
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState(0);

  const scenarios = [
    {
      id: 'emergency',
      name: 'Vadodara Crisis Demo',
      icon: 'ambulance',
      desc: 'Trigger multiple real-time reports for Vadodara sectors.',
      steps: [
        { msg: 'Ingesting Ajwa Road flood report...', action: async () => {
          await processNewReport({
            title: "Ajwa Road Flash Flood",
            issue_type: "Flood",
            area: "Ajwa Road, Vadodara",
            description: "Water level rising rapidly. 50+ residents stranded in apartments. AI Risk: Critical.",
            people_affected: 55,
            urgency: "High"
          });
        }},
        { msg: 'Ingesting Gotri medical emergency...', action: async () => {
          await processNewReport({
            title: "Gotri Medical Emergency",
            issue_type: "Medical",
            area: "Gotri, Vadodara",
            description: "Multiple casualty incident reported near hospital zone. Emergency trauma care needed.",
            people_affected: 25,
            urgency: "High"
          });
        }},
        { msg: 'AI Engine: Analyzing risk and generating severity alerts...', wait: 2000 },
        { msg: 'Decision Engine: Scanning available volunteers in Vadodara...', wait: 1500 },
        { msg: 'Workflow Complete: Mission Control and Alerts updated.', action: () => {
           syncAllData();
           window.location.href = '/dashboard';
        }}
      ]
    },
    {
       id: 'inventory',
       name: 'Supply Chain Ops',
       icon: 'inventory_2',
       desc: 'Simulate high-velocity resource dispatching.',
       steps: [
         { msg: 'Strategic Demand Spike: Food shortage in Manjalpur...', wait: 1000 },
         { msg: 'Auto-Dispatch: Allocating 500 Food Packets from Hub...', action: async () => {
           await allocateResource(1, 500); // 1 is usually food in demo data
         }},
         { msg: 'Inventory Alert: Stock level dropped below threshold.', wait: 2000 },
         { msg: 'Logistics Update: Tracking dispatch to Manjalpur sector.', action: () => {
            syncAllData();
            window.location.href = '/resources';
         }}
       ]
    }
  ];

  const runScenario = async (sc) => {
    setRunning(true);
    setOpen(false);
    for (let i = 0; i < sc.steps.length; i++) {
      setStep(i + 1);
      const s = sc.steps[i];
      toast(s.msg, { icon: '🤖', duration: 3000 });
      if (s.action) await s.action();
      if (s.wait) await new Promise(r => setTimeout(r, s.wait));
    }
    setRunning(false);
    setStep(0);
    toast.success("Demo Scenario Completed");
  };

  return (
    <div className="fixed bottom-24 right-6 z-[100] flex flex-col items-end gap-3">
      {open && (
        <div className="bg-slate-900 text-white rounded-2xl shadow-2xl p-5 w-72 mb-2 animate-scaleIn origin-bottom-right border border-white/10 backdrop-blur-xl">
           <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                 <M icon="play_circle" className="text-blue-400" />
                 <span className="font-black text-xs uppercase tracking-widest">Judge Demo Center</span>
              </div>
              <button onClick={() => setOpen(false)} className="text-slate-500 hover:text-white"><M icon="close" /></button>
           </div>
           
           <div className="space-y-3">
              {scenarios.map(sc => (
                <button 
                  key={sc.id} 
                  onClick={() => runScenario(sc)}
                  className="w-full bg-white/5 hover:bg-white/10 border border-white/5 p-3 rounded-xl text-left transition-all group"
                >
                   <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center">
                         <M icon={sc.icon} className="text-lg" />
                      </div>
                      <div>
                         <div className="text-xs font-black group-hover:text-blue-400 transition-colors uppercase">{sc.name}</div>
                         <div className="text-[9px] text-slate-500 leading-tight mt-0.5">{sc.desc}</div>
                      </div>
                   </div>
                </button>
              ))}
           </div>
           
           <div className="mt-5 pt-4 border-t border-white/5">
              <p className="text-[10px] text-slate-500 italic leading-tight">
                 &quot;Winning Demo: Real-time Vadodara data ingestion and resource orchestration.&quot;
              </p>
           </div>
        </div>
      )}

      {running ? (
        <div className="bg-blue-600 text-white px-6 py-3 rounded-full shadow-2xl font-black text-xs animate-pulse flex items-center gap-3">
           <M icon="settings" className="animate-spin" />
           SCENARIO RUNNING: STEP {step}
        </div>
      ) : (
        <button 
          onClick={() => setOpen(!open)}
          className="w-14 h-14 rounded-2xl bg-slate-900 text-white shadow-2xl flex items-center justify-center hover:scale-110 active:scale-95 transition-all border border-white/10"
        >
          <M icon="science" className="text-2xl" />
        </button>
      )}
    </div>
  );
}
