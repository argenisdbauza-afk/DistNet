import React from 'react';
import { useWorkflow } from '../store/WorkflowContext';
import { calculateDistance } from '../lib/optimization';
import { MapPin, ArrowRight, TrendingUp, Info } from 'lucide-react';
import { cn } from '../lib/utils';

export default function Phase2Discovery() {
  const { stores, dcCandidates, supplyPoints, setPhase } = useWorkflow();

  // Mock distance matrix / hotspots
  const hotspots = [
    { from: 'Monterrey Manufacturing', to: 'CDMX Hub Store 1', dist: 915, cost: 48500 },
    { from: 'Guadalajara Plant', to: 'CDMX Hub Store 5', dist: 540, cost: 28400 },
    { from: 'Monterrey Manufacturing', to: 'QRO Hub Store 3', dist: 710, cost: 32400 },
  ];

  return (
    <div className="flex flex-col h-full gap-8">
       <div className="flex items-end justify-between">
          <div className="flex flex-col gap-2">
          <h2 className="text-3xl font-bold tracking-tighter text-brand-text-main">02. Network Discovery</h2>
          <p className="text-brand-text-muted text-[15px]">Visualization of current nodes and lane cost analysis. Haversine distance with 1.25x road correction applied.</p>
        </div>
        <button 
          onClick={() => setPhase(3)}
          className="px-8 py-3 bg-brand-accent text-white rounded-full text-[13px] font-bold uppercase tracking-widest hover:translate-y-[-2px] hover:shadow-lg transition-all"
        >
          Verify Baseline
        </button>
      </div>

       <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 min-h-0">
          {/* Map Visualization */}
          <div className="lg:col-span-8 bg-white rounded-[12px] border border-brand-border p-6 shadow-sm flex flex-col">
             <div className="flex items-center justify-between mb-6">
                <span className="text-[12px] font-semibold uppercase tracking-[0.05em] text-brand-text-muted">Network Map Viz</span>
                <div className="bg-brand-bg text-brand-text-muted px-3 py-1 rounded-[4px] text-[10px] font-mono border border-brand-border">
                  GEOJSON_RENDER_ENG
                </div>
             </div>
             
             <div className="flex-1 flex items-center justify-center border border-brand-border rounded-[8px] bg-brand-bg relative overflow-hidden">
                {/* Minimal Map Overlay */}
                <div className="absolute inset-0 opacity-10 pointer-events-none">
                  {[...Array(20)].map((_, i) => (
                    <div key={i} className="absolute border-b border-brand-text-muted/20 w-full" style={{ top: `${i * 5}%` }} />
                  ))}
                  {[...Array(20)].map((_, i) => (
                    <div key={i} className="absolute border-r border-brand-text-muted/20 h-full" style={{ left: `${i * 5}%` }} />
                  ))}
                </div>

                {/* Nodes Display */}
                <div className="relative w-full h-full max-w-[500px] max-h-[500px]">
                   {[...supplyPoints, ...dcCandidates, ...stores].map((node, i) => {
                      // Simple projection for Mexico: lat 14-33, lng -118 to -86
                      const x = ((node.lng + 118) / (118 - 86)) * 100;
                      const y = ((33 - node.lat) / (33 - 14)) * 100;
                      return (
                        <div 
                          key={node.id} 
                          title={node.name}
                          className={cn(
                            "absolute w-2 h-2 rounded-full border border-white shadow-sm cursor-pointer group hover:scale-200 transition-all z-10",
                            'capacity' in node ? 'bg-blue-600 scale-150 w-3 h-3 z-20' : 'fixedOpex' in node ? 'bg-orange-500 scale-125 w-2.5 h-2.5 z-20' : 'bg-green-600'
                          )}
                          style={{ left: `${x}%`, top: `${y}%` }}
                        >
                           <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 bg-brand-sidebar text-white text-[10px] py-1.5 px-3 rounded-[4px] shadow-xl hidden group-hover:block whitespace-nowrap z-50">
                             {node.name}
                           </div>
                        </div>
                      )
                   })}
                </div>

                <div className="absolute bottom-6 left-6 bg-white/90 backdrop-blur-sm p-4 rounded-[12px] border border-brand-border text-[11px] flex flex-col gap-3 shadow-lg">
                   <div className="flex items-center gap-3"><div className="w-3 h-3 rounded-full bg-blue-600 shadow-sm" /> Supply Point</div>
                   <div className="flex items-center gap-3"><div className="w-3 h-3 rounded-full bg-orange-500 shadow-sm" /> DC Candidate</div>
                   <div className="flex items-center gap-3"><div className="w-3 h-3 rounded-full bg-green-600 shadow-sm" /> Store / Demand</div>
                </div>
             </div>
          </div>

          {/* Lane Side Stats */}
          <div className="lg:col-span-4 flex flex-col gap-6 overflow-y-auto">
             <div className="bg-brand-sidebar text-white p-6 rounded-[12px] flex flex-col gap-2 shadow-xl">
                <span className="text-[12px] font-semibold uppercase tracking-[0.05em] opacity-50">Distance Matrix</span>
                <span className="text-[32px] font-mono font-bold leading-none tracking-tighter">{stores.length * dcCandidates.length} Nodes</span>
                <p className="text-[11px] opacity-40 italic mt-3 leading-relaxed">System is batch-calculating all transport echelon pairs using road-factor correction.</p>
             </div>

             <div className="flex flex-col gap-4">
                <h4 className="text-[12px] font-semibold uppercase tracking-[0.05em] text-brand-text-muted">Anomalous Cost Lanes</h4>
                {hotspots.map((h, i) => (
                  <div key={i} className="bg-white border border-brand-border p-5 rounded-[12px] flex flex-col gap-3 shadow-sm hover:border-brand-accent/20 transition-colors">
                     <div className="flex items-center justify-between text-[11px] font-mono text-brand-text-muted">
                        <span className="font-bold">LANE_ID_0{i+1}</span>
                        <span>{h.dist} KM</span>
                     </div>
                     <div className="flex items-center gap-2 text-[14px] font-bold text-brand-text-main truncate">
                        {h.from} <ArrowRight size={14} className="text-brand-accent opacity-40" /> {h.to}
                     </div>
                     <div className="flex items-center justify-between mt-2 pt-3 border-t border-brand-bg">
                        <span className="text-[12px] text-brand-text-muted">Operating Cost</span>
                        <span className="text-[16px] font-mono font-bold text-red-500">${h.cost.toLocaleString()}</span>
                     </div>
                  </div>
                ))}
             </div>

             <div className="mt-auto p-5 bg-white border border-brand-border rounded-[12px] flex gap-4 text-[12px] text-brand-text-muted shadow-sm">
                <Info size={20} className="shrink-0 text-brand-accent" />
                <p className="leading-relaxed">Concentrated demand in Mexico City cluster identified. Primary transport from Monterrey involves high mileage lanes.</p>
             </div>
          </div>
       </div>
    </div>
  );
}
