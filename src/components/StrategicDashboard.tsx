import React, { useState, useMemo } from 'react';
import { useWorkflow } from '../store/WorkflowContext';
import { Scenario, DCCandidate, Store } from '../types';
import { 
  TrendingDown, 
  Map as MapIcon, 
  DollarSign, 
  Truck, 
  Warehouse, 
  MapPin, 
  ChevronRight,
  Info,
  Maximize,
  ZoomIn,
  ZoomOut,
  LayoutGrid,
  BarChart3,
  Layers
} from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  Legend
} from 'recharts';

export default function StrategicDashboard() {
  const { scenarios, dcCandidates, stores, baselineData, setPhase } = useWorkflow();
  const [selectedScenarioId, setSelectedScenarioId] = useState<'A' | 'B' | 'C' | 'D' | 'E'>('B');
  const [mapZoom, setMapZoom] = useState(1);

  const scenarioList = Object.values(scenarios) as Scenario[];
  if (scenarioList.length === 0) return (
    <div className="flex items-center justify-center h-full text-brand-text-muted italic">
      No scenarios generated yet. Please complete Phase 4.
    </div>
  );

  const selectedScenario = scenarios[selectedScenarioId] || scenarioList[0];
  const baselineCost = baselineData.annualHistoricalCost || selectedScenario.metrics.totalAnnualCost * 1.15;
  const savings = baselineCost - selectedScenario.metrics.totalAnnualCost;
  const savingsPct = (savings / baselineCost) * 100;

  // Map Projection (Mexico focus)
  const mapConfig = useMemo(() => {
    const allPoints = [
      ...stores.map(s => ({ lat: s.lat, lng: s.lng })),
      ...dcCandidates.map(c => ({ lat: c.lat, lng: c.lng }))
    ];
    if (allPoints.length === 0) return { minLat: 14, maxLat: 33, minLng: -118, maxLng: -86 };
    const padding = 0.15;
    const lats = allPoints.map(p => p.lat);
    const lngs = allPoints.map(p => p.lng);
    let minLat = Math.min(...lats);
    let maxLat = Math.max(...lats);
    let minLng = Math.min(...lngs);
    let maxLng = Math.max(...lngs);
    const dLat = maxLat - minLat || 1;
    const dLng = maxLng - minLng || 1;
    return {
      minLat: minLat - dLat * padding,
      maxLat: maxLat + dLat * padding,
      minLng: minLng - dLng * padding,
      maxLng: maxLng + dLng * padding
    };
  }, [stores, dcCandidates]);

  const project = (lat: number, lng: number) => {
    const x = ((lng - mapConfig.minLng) / (mapConfig.maxLng - mapConfig.minLng)) * 100;
    const y = 100 - ((lat - mapConfig.minLat) / (mapConfig.maxLat - mapConfig.minLat)) * 100;
    return { x, y };
  };

  // Echelon Cost Data for the Graph
  const echelonData = [
    { name: 'Primary Trans.', val: selectedScenario.metrics.echelonCosts.primary / 1000000, color: '#3B82F6' },
    { name: 'Secondary Trans.', val: selectedScenario.metrics.echelonCosts.secondary / 1000000, color: '#60A5FA' },
    { name: 'DC Fixed', val: selectedScenario.metrics.echelonCosts.dcFixed / 1000000, color: '#1E40AF' },
    { name: 'DC Variable', val: selectedScenario.metrics.echelonCosts.dcVariable / 1000000, color: '#2563EB' },
    { name: 'Inventory', val: selectedScenario.metrics.echelonCosts.inventory / 1000000, color: '#93C5FD' },
  ];

  return (
    <div className="flex flex-col h-full gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <h2 className="text-2xl font-bold tracking-tight text-brand-text-main flex items-center gap-3">
             <BarChart3 className="text-brand-accent" size={24} /> Strategic Analysis Dashboard
          </h2>
          <p className="text-[13px] text-brand-text-muted">Interactive performance review of optimized distribution scenarios.</p>
        </div>
        <div className="flex items-center gap-4">
           <div className="flex p-1 bg-brand-bg border border-brand-border rounded-full shadow-inner">
             {(['A', 'B', 'C'] as const).map(id => (
               <button
                 key={id}
                 onClick={() => setSelectedScenarioId(id)}
                 className={cn(
                   "px-4 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-widest transition-all",
                   selectedScenarioId === id 
                    ? "bg-white text-brand-sidebar shadow-md" 
                    : "text-brand-text-muted hover:text-brand-text-main"
                 )}
               >
                 Scenario {id}
               </button>
             ))}
           </div>
           <button 
             onClick={() => setPhase(6)}
             className="px-6 py-2.5 bg-brand-sidebar text-white rounded-full text-[12px] font-bold uppercase tracking-[0.15em] flex items-center gap-3 hover:translate-y-[-2px] hover:shadow-xl transition-all"
           >
             Final Report <ChevronRight size={16} />
           </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="flex-1 grid grid-cols-12 gap-6 min-h-0">
        
        {/* Left Column - Summary & Map */}
        <div className="col-span-8 flex flex-col gap-6 min-h-0">
          
          {/* Summary Stats Row */}
          <div className="grid grid-cols-4 gap-4">
            <DashboardStat 
              label="Annual Cost" 
              value={`$${(selectedScenario.metrics.totalAnnualCost / 1000000).toFixed(2)}M`} 
              icon={DollarSign}
            />
            <DashboardStat 
              label="Est. Savings" 
              value={`${savingsPct.toFixed(1)}%`} 
              subValue={`$${(savings / 1000000).toFixed(2)}M`}
              icon={TrendingDown}
              trend="down"
            />
            <DashboardStat 
              label="Active Nodes" 
              value={`${selectedScenario.metrics.numDCs} DCs`} 
              subValue={`${selectedScenario.metrics.storesServed} Stores`}
              icon={Warehouse}
            />
            <DashboardStat 
              label="Service Level" 
              value={`${(100 - selectedScenario.metrics.serviceBreachRate).toFixed(1)}%`} 
              subValue="Priority Compliance"
              icon={Truck}
            />
          </div>

          {/* Map Section */}
          <div className="bg-white border border-brand-border rounded-[16px] flex flex-col shadow-sm overflow-hidden flex-1 min-h-[400px]">
             <div className="p-5 border-b border-brand-bg flex items-center justify-between">
                <div className="flex items-center gap-3">
                   <div className="p-2 bg-brand-bg rounded-lg text-brand-accent">
                      <MapIcon size={18} />
                   </div>
                   <h3 className="text-[14px] font-bold text-brand-text-main uppercase tracking-tight">Geospatial Flow Analysis</h3>
                </div>
                <div className="flex items-center gap-2">
                   <button onClick={() => setMapZoom(prev => Math.min(prev + 0.5, 4))} className="p-1.5 hover:bg-brand-bg rounded-md transition-colors"><ZoomIn size={14} /></button>
                   <button onClick={() => setMapZoom(prev => Math.max(prev - 0.5, 0.5))} className="p-1.5 hover:bg-brand-bg rounded-md transition-colors"><ZoomOut size={14} /></button>
                   <button onClick={() => setMapZoom(1)} className="p-1.5 hover:bg-brand-bg rounded-md transition-colors"><Maximize size={14} /></button>
                </div>
             </div>
             
             <div className="relative flex-1 bg-brand-bg/40 overflow-hidden">
                <svg viewBox="0 0 100 100" className="w-full h-full p-10 transition-transform duration-500 ease-out" style={{ transform: `scale(${mapZoom})` }}>
                   {/* Background Grid */}
                   <rect width="100%" height="100%" fill="none" />
                   
                   {/* Flow lines Store -> DC */}
                   <g opacity="0.3">
                      {stores.map(store => {
                        const dcId = selectedScenario.assignments[store.id];
                        if (!dcId) return null;
                        const dc = selectedScenario.dcs.find(d => d.id === dcId);
                        if (!dc) return null;
                        
                        const sPos = project(store.lat, store.lng);
                        const dPos = project(dc.lat, dc.lng);
                        
                        return (
                          <line 
                            key={`flow-${store.id}`}
                            x1={sPos.x} y1={sPos.y} 
                            x2={dPos.x} y2={dPos.y} 
                            stroke="#3B82F6" 
                            strokeWidth="0.1" 
                            strokeDasharray="0.5 0.5"
                          />
                        );
                      })}
                   </g>

                   {/* Stores */}
                   {stores.map(s => {
                     const { x, y } = project(s.lat, s.lng);
                     return <circle key={s.id} cx={x} cy={y} r="0.3" fill="#6B7280" opacity="0.4" />
                   })}

                   {/* Active DCs */}
                   {selectedScenario.dcs.map(dc => {
                     const { x, y } = project(dc.lat, dc.lng);
                     return (
                       <g key={`dc-${dc.id}`}>
                         <circle cx={x} cy={y} r="2.5" className="fill-brand-accent/20 animate-pulse" />
                         <circle cx={x} cy={y} r="1.2" className="fill-brand-accent stroke-white shadow-xl" strokeWidth="0.3" />
                         <text x={x} y={y + 0.4} fontSize="0.8" fontWeight="bold" textAnchor="middle" className="fill-white font-mono pointer-events-none">DC</text>
                       </g>
                     )
                   })}
                </svg>

                {/* Map Legend */}
                <div className="absolute top-4 right-4 bg-white/80 backdrop-blur-md p-4 rounded-xl border border-brand-border flex flex-col gap-2 shadow-sm text-[10px]">
                   <div className="flex items-center gap-3">
                      <div className="w-2.5 h-2.5 rounded-full bg-brand-accent shadow-sm shadow-brand-accent/50" />
                      <span className="font-bold text-brand-text-main">Active Distribution Center</span>
                   </div>
                   <div className="flex items-center gap-3">
                      <div className="w-2.5 h-2.5 rounded-full bg-gray-400" />
                      <span className="font-medium text-brand-text-muted">Demand Node (Store)</span>
                   </div>
                </div>
             </div>
          </div>
        </div>

        {/* Right Column - Cost Rungs & Details */}
        <div className="col-span-4 flex flex-col gap-6 min-h-0">
           {/* Cost Echelons (Rungs) */}
           <div className="bg-white border border-brand-border rounded-[16px] p-8 shadow-sm flex flex-col gap-6">
              <div className="flex items-center justify-between">
                 <div className="flex flex-col gap-1">
                    <h3 className="text-[14px] font-bold text-brand-text-main uppercase tracking-tight flex items-center gap-2">
                       <Layers size={16} className="text-brand-accent" /> Cost Rungs (Echelons)
                    </h3>
                    <p className="text-[11px] text-brand-text-muted">$ Millions / Year</p>
                 </div>
              </div>

              <div className="h-[220px]">
                 <ResponsiveContainer width="100%" height="100%">
                    <BarChart layout="vertical" data={echelonData} margin={{ left: 10, right: 30, top: 0, bottom: 0 }}>
                       <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#F3F4F6" />
                       <XAxis type="number" hide />
                       <YAxis 
                         dataKey="name" 
                         type="category" 
                         width={100} 
                         axisLine={false} 
                         tickLine={false} 
                         fontSize={10} 
                         fontWeight={500}
                         tick={{ fill: '#6B7280' }}
                       />
                       <Tooltip 
                         cursor={{ fill: 'transparent' }}
                         contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                       />
                       <Bar dataKey="val" radius={[0, 4, 4, 0]} barSize={24}>
                          {echelonData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                       </Bar>
                    </BarChart>
                 </ResponsiveContainer>
              </div>

              <div className="flex flex-col gap-2 pt-4 border-t border-brand-bg">
                 <div className="flex justify-between items-center text-[11px]">
                    <span className="text-brand-text-muted font-medium">Model Theoretical Basline</span>
                    <span className="font-mono font-bold">$18.52M</span>
                 </div>
                 <div className="flex justify-between items-center text-[12px] pt-2">
                    <span className="text-brand-text-main font-bold">Scenario {selectedScenarioId} Projected</span>
                    <span className="text-brand-accent font-mono font-bold">${(selectedScenario.metrics.totalAnnualCost / 1000000).toFixed(2)}M</span>
                 </div>
              </div>
           </div>

           {/* DC & Node Summary */}
           <div className="bg-white border border-brand-border rounded-[16px] flex flex-col shadow-sm overflow-hidden flex-1">
              <div className="p-6 border-b border-brand-bg bg-brand-bg/20 flex items-center justify-between">
                 <h3 className="text-[12px] font-bold text-brand-text-main uppercase tracking-[0.08em]">Network Summary</h3>
                 <span className="text-[10px] bg-brand-sidebar text-white px-2 py-0.5 rounded uppercase font-mono">Real-Time</span>
              </div>
              <div className="p-6 flex flex-col gap-6 overflow-y-auto max-h-[400px]">
                 <div className="flex flex-col gap-4">
                    <span className="text-[11px] font-semibold text-brand-text-muted uppercase tracking-wider border-l-2 border-brand-accent pl-3">Active DCs ({selectedScenario.dcs.length})</span>
                    <div className="flex flex-col gap-2">
                       {selectedScenario.dcs.map(dc => (
                         <div key={dc.id} className="p-3 bg-brand-bg/40 rounded-[8px] flex items-center justify-between border border-brand-border/50">
                            <div className="flex flex-col">
                               <span className="text-[13px] font-bold text-brand-text-main leading-tight">{dc.name}</span>
                               <span className="text-[10px] text-brand-text-muted font-mono">{dc.status}</span>
                            </div>
                            <div className="flex flex-col items-end">
                               <span className="text-[12px] font-bold text-brand-text-main">${(dc.fixedOpex / 1000000).toFixed(2)}M/y</span>
                               <span className="text-[9px] text-brand-text-muted uppercase">Fixed OpEx</span>
                            </div>
                         </div>
                       ))}
                    </div>
                 </div>

                 <div className="flex flex-col gap-4">
                    <span className="text-[11px] font-semibold text-brand-text-muted uppercase tracking-wider border-l-2 border-brand-sidebar pl-3">Demand Overview</span>
                    <div className="grid grid-cols-2 gap-4">
                       <div className="p-4 bg-brand-bg/40 rounded-[12px] flex flex-col gap-1">
                          <span className="text-[10px] font-bold text-brand-text-muted uppercase">Branches</span>
                          <span className="text-[20px] font-bold text-brand-text-main">{stores.length}</span>
                       </div>
                       <div className="p-4 bg-brand-bg/40 rounded-[12px] flex flex-col gap-1">
                          <span className="text-[10px] font-bold text-brand-text-muted uppercase">Avg Radius</span>
                          <span className="text-[20px] font-bold text-brand-text-main">118km</span>
                       </div>
                    </div>
                 </div>
              </div>
              <div className="mt-auto p-4 bg-brand-sidebar text-white text-[10px] flex items-center gap-3">
                 <Info size={14} className="text-brand-accent shrink-0" />
                 <p className="opacity-80 italic italic">Assignments are based on least-cost distance including service window constraints.</p>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}

function DashboardStat({ label, value, subValue, icon: Icon, trend }: any) {
  return (
    <div className="bg-white border border-brand-border p-6 rounded-[16px] shadow-sm flex items-start gap-4 hover:border-brand-accent/30 transition-all group">
       <div className="p-3 bg-brand-bg rounded-xl text-brand-text-muted group-hover:bg-brand-accent/5 group-hover:text-brand-accent transition-all shrink-0">
          <Icon size={20} />
       </div>
       <div className="flex flex-col gap-0.5">
          <span className="text-[10px] font-bold text-brand-text-muted uppercase tracking-wider">{label}</span>
          <span className="text-[20px] font-bold text-brand-text-main tracking-tight leading-none">{value}</span>
          {(subValue || trend) && (
            <div className="flex items-center gap-1.5 mt-1.5">
               {trend === 'down' && <TrendingDown size={12} className="text-green-500" />}
               <span className={cn("text-[11px] font-medium font-mono", trend === 'down' ? "text-green-600" : "text-brand-text-muted opacity-70")}>
                 {subValue}
               </span>
            </div>
          )}
       </div>
    </div>
  )
}
