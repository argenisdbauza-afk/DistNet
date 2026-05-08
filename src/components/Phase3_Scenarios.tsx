import React, { useState } from 'react';
import { useWorkflow } from '../store/WorkflowContext';
import { generateScenarios } from '../lib/optimization';
import { LayoutDashboard, Target, Zap, ShieldCheck, Settings2, Sparkles, Loader2, ArrowRight } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'framer-motion';

export default function Phase3Scenarios() {
  const { 
    supplyPoints, stores, dcCandidates, costParameters, 
    setScenarios, setPhase, optimizationConfig, setOptimizationConfig 
  } = useWorkflow();
  const [isGenerating, setIsGenerating] = useState(false);

  const startOptimization = () => {
    setIsGenerating(true);
    // Filter candidates based on config
    const filteredCandidates = dcCandidates.filter(c => {
      if (c.status === 'Existing') return true;
      if (c.status === 'Greenfield' && optimizationConfig.includeGreenfield) return true;
      if (c.status === 'Brownfield' && optimizationConfig.includeBrownfield) return true;
      return false;
    });

    setTimeout(() => {
      const result = generateScenarios(
        supplyPoints, 
        stores, 
        filteredCandidates, 
        costParameters, 
        optimizationConfig.selectedScenarioType
      );
      setScenarios(result);
      setIsGenerating(false);
      setPhase(5);
    }, 2000);
  };

  return (
    <div className="flex flex-col gap-10 max-w-5xl mx-auto">
      <div className="flex flex-col gap-3">
        <h2 className="text-3xl font-bold tracking-tighter text-brand-text-main">04. Scenario Generation</h2>
        <p className="text-brand-text-muted text-[15px] max-w-3xl leading-relaxed">Apply weighted demand centroid analysis to identify optimal DC locations. We will generate baseline, balanced, and coverage-focused scenarios.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
         <button 
           onClick={() => setOptimizationConfig({ selectedScenarioType: 'A' })}
           className="text-left transition-transform active:scale-95"
         >
           <OptimizationCard 
              icon={Zap} 
              title="Min Cost (A)" 
              desc="Minimize total logistics cost. Prioritizes cluster proximity." 
              color="border-brand-border bg-white"
              active={optimizationConfig.selectedScenarioType === 'A'}
           />
         </button>
         <button 
           onClick={() => setOptimizationConfig({ selectedScenarioType: 'B' })}
           className="text-left transition-transform active:scale-95"
         >
           <OptimizationCard 
              icon={Target} 
              title="Balanced (B)" 
              desc="Default AI recommendation. Optimizes service vs cost." 
              color="border-brand-accent/30 bg-white"
              active={optimizationConfig.selectedScenarioType === 'B'}
           />
         </button>
         <button 
           onClick={() => setOptimizationConfig({ selectedScenarioType: 'C' })}
           className="text-left transition-transform active:scale-95"
         >
           <OptimizationCard 
              icon={ShieldCheck} 
              title="Max Coverage (C)" 
              desc="Zero service breaches. Maximizes delivery window fit." 
              color="border-brand-border bg-white"
              active={optimizationConfig.selectedScenarioType === 'C'}
           />
         </button>
      </div>

      <div className="bg-white border border-brand-border rounded-[12px] p-10 flex flex-col gap-8 shadow-sm">
         <div className="flex items-center justify-between border-b border-brand-bg pb-6">
            <h3 className="text-[12px] font-semibold uppercase tracking-[0.05em] text-brand-text-muted flex items-center gap-2">
               <Settings2 size={16} className="opacity-40" /> Optimization Parameters
            </h3>
         </div>
         
         <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="flex flex-col gap-4">
              <label className="text-[11px] font-bold uppercase tracking-wider text-brand-text-main">Inclusion Rules</label>
              <div className="flex gap-6">
                <label className="flex items-center gap-3 cursor-pointer group">
                  <input 
                    type="checkbox" 
                    checked={optimizationConfig.includeGreenfield}
                    onChange={(e) => setOptimizationConfig({ includeGreenfield: e.target.checked })}
                    className="w-5 h-5 rounded border-brand-border text-brand-accent focus:ring-brand-accent transition-all"
                  />
                  <span className="text-[13px] font-medium text-brand-text-main group-hover:text-brand-accent">Include Greenfield</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer group">
                  <input 
                    type="checkbox" 
                    checked={optimizationConfig.includeBrownfield}
                    onChange={(e) => setOptimizationConfig({ includeBrownfield: e.target.checked })}
                    className="w-5 h-5 rounded border-brand-border text-brand-accent focus:ring-brand-accent transition-all"
                  />
                  <span className="text-[13px] font-medium text-brand-text-main group-hover:text-brand-accent">Include Brownfield</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-10">
              <ParamItem label="Max Service Radius" value="150 KM" />
              <ParamItem label="Planning Horizon" value="5 YEARS" />
            </div>
         </div>

         <div className="flex items-center gap-6 mt-6">
            <div className="flex-1 h-px bg-brand-border" />
            <button 
              onClick={startOptimization}
              disabled={isGenerating}
              className={cn(
                "relative group px-12 py-5 bg-brand-sidebar text-white rounded-full text-[13px] font-bold uppercase tracking-[0.2em] transition-all flex items-center gap-4",
                isGenerating ? "opacity-70 pointer-events-none" : "hover:scale-105 hover:shadow-2xl active:scale-95"
              )}
            >
              {isGenerating ? (
                <>
                  <Loader2 size={20} className="animate-spin" /> Optimizing...
                </>
              ) : (
                <>
                  <Sparkles size={20} className="text-brand-accent" /> Start DistNet Solver
                </>
              )}
            </button>
            <div className="flex-1 h-px bg-brand-border" />
         </div>
         
         {isGenerating && (
            <div className="flex flex-col items-center gap-3 text-[10px] font-mono text-brand-text-muted">
               <motion.span
                 animate={{ opacity: [0.5, 1, 0.5] }}
                 transition={{ repeat: Infinity, duration: 2 }}
                 className="font-bold"
               >
                 WEIGHTED_DEMAND_CENTROID_ITERATION_94...
               </motion.span>
               <span className="opacity-60">DC_PLACEMENT_CONFLICT_RESOLVED_GDL</span>
            </div>
         )}
      </div>
      
      <div className="p-5 bg-white border border-brand-border rounded-[12px] flex items-start gap-4 shadow-sm">
         <div className="bg-brand-sidebar text-white p-1.5 rounded-[4px]">
            <ArrowRight size={14} />
         </div>
         <p className="text-[12px] italic leading-relaxed text-brand-text-muted">
           DistNet will run a multi-echelon optimization across 3 objective functions, evaluating candidate brownfield sites and proposing greenfield locations where service breaches are identified.
         </p>
      </div>
    </div>
  );
}

function OptimizationCard({ icon: Icon, title, desc, color, active }: any) {
  return (
    <div className={cn(
      "p-8 rounded-[12px] border transition-all flex flex-col gap-4 shadow-sm",
      color,
      active ? "ring-2 ring-offset-2 ring-brand-accent border-brand-accent/50" : "opacity-60 grayscale hover:grayscale-0 hover:opacity-100"
    )}>
       <Icon size={28} className={active ? "text-brand-accent" : "text-brand-text-muted"} />
       <h4 className="text-[18px] font-bold text-brand-text-main">{title}</h4>
       <p className="text-[12px] leading-relaxed text-brand-text-muted">{desc}</p>
    </div>
  )
}

function ParamItem({ label, value }: any) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-brand-text-muted">{label}</span>
      <span className="text-[20px] font-mono font-bold text-brand-text-main tracking-tight">{value}</span>
    </div>
  )
}
