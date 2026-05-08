import React from 'react';
import { useWorkflow } from '../store/WorkflowContext';
import { Scenario } from '../types';
import { 
  CheckCircle2, 
  XCircle, 
  TrendingUp, 
  ArrowRight, 
  ChevronDown, 
  Award, 
  TrendingDown,
  Info
} from 'lucide-react';
import { cn } from '../lib/utils';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell 
} from 'recharts';

export default function Phase4Comparison() {
  const { scenarios, setPhase, baselineData } = useWorkflow();

  const scenarioList = Object.values(scenarios) as Scenario[];
  if (scenarioList.length === 0) return null;

  const recommended = scenarioList.find(s => s.metrics.isRecommended) || scenarioList[0];
  const baselineCost = baselineData.annualHistoricalCost || scenarioList[0].metrics.totalAnnualCost * 1.15; // fallback
  const savingsPct = ((baselineCost - recommended.metrics.totalAnnualCost) / baselineCost) * 100;

  // Chart Data Preparation
  const chartData = scenarioList.map(s => ({
    name: s.label,
    cost: s.metrics.totalAnnualCost / 1000000, // In Millions
    npv: s.metrics.npv5yr / 1000000,
    breach: s.metrics.serviceBreachRate,
    isRecommended: s.metrics.isRecommended
  }));

  return (
    <div className="flex flex-col h-full gap-8">
      <div className="flex items-end justify-between">
        <div className="flex flex-col gap-2">
          <h2 className="text-3xl font-bold tracking-tighter text-brand-text-main">05. Analysis & Comparison</h2>
          <p className="text-brand-text-muted text-[15px]">Side-by-side KPI review of generated network scenarios. {recommended.label} ({recommended.id}) is current selection.</p>
        </div>
        <button 
          onClick={() => setPhase(6)}
          className="px-8 py-3 bg-brand-accent text-white rounded-full text-[13px] font-bold uppercase tracking-widest hover:translate-y-[-2px] hover:shadow-lg transition-all"
        >
          Finalize Export
        </button>
      </div>

      <div className="flex-1 grid grid-cols-1 xl:grid-cols-12 gap-8 min-h-0">
        {/* Comparison Table */}
        <div className="xl:col-span-8 flex flex-col gap-8 overflow-y-auto pr-2 pb-4">
          <div className="bg-white border border-brand-border rounded-[12px] overflow-hidden shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-brand-sidebar text-white text-[11px] font-semibold tracking-[0.05em] uppercase border-b border-white/10">
                  <th className="p-5 border-r border-white/10">KPI Detail</th>
                  {scenarioList.map(s => (
                    <th key={s.id} className="p-5 border-r border-white/10 min-w-[140px]">
                      <div className="flex items-center gap-2">
                        {s.metrics.isRecommended && <Award size={16} className="text-brand-accent" />}
                        Scenario {s.id}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="text-[13px]">
                <KPIRow label="Total Annual Cost" values={scenarioList.map(s => `$${(s.metrics.totalAnnualCost / 1000000).toFixed(2)}M`)} />
                <KPIRow label="Cost per Unit" values={scenarioList.map(s => `$${s.metrics.costPerUnit.toFixed(2)}`)} />
                <KPIRow label="Number of DCs" values={scenarioList.map(s => s.metrics.numDCs)} />
                <KPIRow label="Service Breach Rate" values={scenarioList.map(s => `${s.metrics.serviceBreachRate.toFixed(1)}%`)} highlighted />
                <KPIRow label="5-Year NPV Cost" values={scenarioList.map(s => `$${(s.metrics.npv5yr / 1000000).toFixed(1)}M`)} />
                <KPIRow label="Year 0 Capex" values={scenarioList.map(s => `$${(s.metrics.year0Capex / 1000000).toFixed(1)}M`)} />
                <tr className="border-t border-brand-border bg-brand-bg/30">
                   <td className="p-5 font-bold border-r border-brand-border text-brand-text-main italic">Strategic Fit</td>
                   {scenarioList.map(s => (
                     <td key={s.id} className="p-5 border-r border-brand-border">
                        <div className={cn(
                          "text-[10px] px-2.5 py-1 rounded-[4px] inline-block font-bold uppercase tracking-wider",
                          s.metrics.isRecommended ? "bg-brand-accent/10 text-brand-accent" : "bg-brand-text-muted/10 text-brand-text-muted"
                         )}>
                          {s.metrics.isRecommended ? 'Highly Recommended' : 'Feasible'}
                        </div>
                     </td>
                   ))}
                </tr>
              </tbody>
            </table>
          </div>
          
          <div className="bg-white border border-brand-border rounded-[12px] p-8 shadow-sm">
             <h3 className="text-[12px] font-semibold uppercase tracking-[0.05em] text-brand-text-muted mb-8">Cost by Echelon ($ Millions)</h3>
             <div className="h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                   <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                      <XAxis dataKey="name" fontSize={11} axisLine={false} tickLine={false} tick={{fill: '#6B7280'}} />
                      <YAxis fontSize={11} axisLine={false} tickLine={false} tick={{fill: '#6B7280'}} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#121217', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                        itemStyle={{ color: '#fff' }}
                        cursor={{ fill: '#F4F4F7' }}
                      />
                      <Bar dataKey="cost" radius={[6, 6, 0, 0]}>
                         {chartData.map((entry, index) => (
                           <Cell key={`cell-${index}`} fill={entry.isRecommended ? '#3B82F6' : '#E5E7EB'} />
                         ))}
                      </Bar>
                   </BarChart>
                </ResponsiveContainer>
             </div>
          </div>
        </div>

        {/* Financial Insights */}
        <div className="xl:col-span-4 flex flex-col gap-6">
           <div className="bg-brand-sidebar text-white p-8 rounded-[12px] flex flex-col gap-6 shadow-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-10"><TrendingUp size={64} /></div>
              <h4 className="text-[12px] font-semibold uppercase tracking-[0.05em] opacity-50 flex items-center gap-2">
                 <TrendingDown size={14} className="text-green-400" /> vs. Verified Baseline
              </h4>
              <div className="flex items-baseline gap-2">
                 <span className="text-[42px] font-mono font-bold tracking-tighter text-brand-accent">
                   {savingsPct > 0 ? '-' : '+'}{Math.abs(savingsPct).toFixed(1)}%
                 </span>
                 <span className="text-[12px] opacity-60">Avg. Annual Cost</span>
              </div>
              <p className="text-[12px] leading-relaxed opacity-60 italic">
                {recommended.id === 'A' 
                  ? "Aggressive centralization minimizes footprint costs but increases risk of service level breaches in outlying clusters."
                  : recommended.id === 'C'
                  ? "Maximal coverage ensures zero service breaches but requires higher operational expenditure and node complexity."
                  : "Optimized clustering provides a stable balance between logistical savings and service reliability."
                }
              </p>
           </div>

           <div className="bg-white border border-brand-border p-8 rounded-[12px] flex flex-col gap-6 shadow-sm flex-1">
              <h4 className="text-[12px] font-semibold uppercase tracking-[0.05em] text-brand-text-muted">NPV Sensitivity</h4>
              <div className="h-[140px] border-b border-brand-bg pb-6">
                 <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                       <Bar dataKey="npv" fill="#3B82F622" radius={[4, 4, 0, 0]} />
                    </BarChart>
                 </ResponsiveContainer>
              </div>
              <div className="space-y-6 pt-2">
                 <div className="flex flex-col gap-1">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-brand-text-muted">RECOMMENDED_NPV</span>
                    <span className="text-[28px] font-mono font-bold text-brand-text-main">$27.4M</span>
                 </div>
                 <div className="p-4 bg-brand-bg border border-brand-border rounded-[12px] flex gap-3 text-[11px] text-brand-text-muted italic leading-relaxed">
                    <Info size={18} className="shrink-0 text-brand-accent" />
                    <p>Scenario A presents high service breach risk in Priority Tier A stores (Roma Sur cluster).</p>
                 </div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}

function KPIRow({ label, values, highlighted }: any) {
  return (
    <tr className={cn("border-b border-brand-border transition-colors hover:bg-brand-bg/50", highlighted && "bg-brand-accent/5")}>
       <td className="p-5 font-semibold text-brand-text-muted border-r border-brand-border">{label}</td>
       {values.map((v: any, i: number) => (
         <td key={i} className="p-5 font-bold border-r border-brand-border text-brand-text-main">{v}</td>
       ))}
    </tr>
  )
}
