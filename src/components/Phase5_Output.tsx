import React, { useState, useMemo } from 'react';
import { useWorkflow } from '../store/WorkflowContext';
import { Scenario, DCCandidate } from '../types';
import { 
  FileText, 
  Download, 
  Share2, 
  Save, 
  CheckCircle2, 
  Award, 
  Clock, 
  Map as MapIcon, 
  ArrowRight,
  ZoomIn,
  ZoomOut,
  Maximize
} from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'framer-motion';

export default function Phase5Output() {
  const { scenarios, dcCandidates, stores, baselineData } = useWorkflow();
  const [zoom, setZoom] = useState(1);
  const recommended = (Object.values(scenarios) as Scenario[]).find(s => s.metrics.isRecommended);

  const currentDCs = dcCandidates.filter(dc => dc.status === 'Existing');
  const futureDCs = recommended?.dcs || [];

  const baselineCost = baselineData.annualHistoricalCost || (recommended ? recommended.metrics.totalAnnualCost * 1.15 : 0);
  const annualSavings = baselineCost - (recommended?.metrics.totalAnnualCost || 0);

  const saveVersion = () => {
    alert('Session saved as version "Retail MVP — v1.0"');
  };

  // Map Bounds Calculation
  const mapConfig = useMemo(() => {
    const allPoints = [
      ...stores.map(s => ({ lat: s.lat, lng: s.lng })),
      ...dcCandidates.map(c => ({ lat: c.lat, lng: c.lng }))
    ];
    
    if (allPoints.length === 0) return { minLat: 14, maxLat: 33, minLng: -118, maxLng: -86 };

    const padding = 0.2; // 20% padding
    let minLat = Math.min(...allPoints.map(p => p.lat));
    let maxLat = Math.max(...allPoints.map(p => p.lat));
    let minLng = Math.min(...allPoints.map(p => p.lng));
    let maxLng = Math.max(...allPoints.map(p => p.lng));

    const dLat = maxLat - minLat || 1;
    const dLng = maxLng - minLng || 1;

    return {
      minLat: minLat - dLat * padding,
      maxLat: maxLat + dLat * padding,
      minLng: minLng - dLng * padding,
      maxLng: maxLng + dLng * padding,
      dLat,
      dLng
    };
  }, [stores, dcCandidates]);

  const project = (lat: number, lng: number) => {
    const x = ((lng - mapConfig.minLng) / (mapConfig.maxLng - mapConfig.minLng)) * 100;
    const y = 100 - ((lat - mapConfig.minLat) / (mapConfig.maxLat - mapConfig.minLat)) * 100;
    return { x, y };
  };

  return (
    <div className="flex flex-col gap-10 max-w-6xl mx-auto">
      <div className="flex flex-col gap-3">
        <h2 className="text-3xl font-bold tracking-tighter text-brand-text-main">06. Output & Export</h2>
        <p className="text-brand-text-muted text-[15px] max-w-3xl">Final network configuration report and session snapshot. All data is immutable once exported and finalized.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 flex flex-col gap-10">
           {/* Recommendation Summary */}
           <div className="bg-white border border-brand-border p-10 rounded-[12px] relative shadow-sm overflow-hidden">
              <div className="absolute top-0 right-0 bg-brand-sidebar text-white px-8 py-3 rounded-bl-[12px] text-[11px] font-bold uppercase tracking-[0.1em]">
                OFFICIAL RECOMMENDATION
              </div>
              
              <div className="flex flex-col gap-8">
                 <div className="flex items-center gap-6">
                    <div className="w-16 h-16 bg-brand-bg rounded-full border border-brand-border flex items-center justify-center text-brand-accent">
                       <Award size={32} />
                    </div>
                    <div className="flex flex-col">
                       <h3 className="text-[28px] font-bold tracking-tight text-brand-text-main">{recommended?.label || 'Balanced Strategy'} ({recommended?.id})</h3>
                       <span className="text-[12px] font-mono font-semibold text-brand-text-muted">V1.0_RETAIL_MVP_OPTIMIZED</span>
                    </div>
                 </div>

                 <p className="text-[16px] border-l-4 border-brand-accent/20 pl-6 py-2 italic text-brand-text-main leading-relaxed font-serif bg-brand-bg/30 rounded-r-lg">
                   "We recommend {recommended?.label} for the Mexico Retail Channel. It balances {(recommended?.metrics.costVsBaselinePct || 0).toFixed(1)}% annual cost savings with 100% service compliance for priority stores, significantly outperforming the baseline by optimizing the primary distribution corridors."
                 </p>

                 <div className="grid grid-cols-3 gap-8 pt-8 border-t border-brand-bg">
                    <StatBox label="Annual Savings" value={`$${(annualSavings / 1000).toFixed(0)}K`} />
                    <StatBox label="5-Yr NPV" value={`$${(recommended?.metrics.npv5yr / 1000000 || 0).toFixed(1)}M`} />
                    <StatBox label="Active DCs" value={recommended?.metrics.numDCs.toString() || '0'} />
                 </div>
              </div>
           </div>

           {/* Comparative Map */}
           <div className="bg-white border border-brand-border p-8 rounded-[12px] shadow-sm flex flex-col gap-6">
              <div className="flex items-center justify-between">
                 <div className="flex flex-col gap-1">
                   <h4 className="text-[12px] font-semibold uppercase tracking-[0.05em] text-brand-text-muted flex items-center gap-2">
                     <MapIcon size={14} /> Network Transition Map
                   </h4>
                   <p className="text-[10px] text-brand-text-muted opacity-60">Comparative look at current footprint vs. optimized selection.</p>
                 </div>
                 <div className="flex items-center gap-4 text-[10px] font-bold uppercase tracking-wider">
                    <div className="flex items-center gap-2 text-brand-text-muted opacity-50">
                      <div className="w-2.5 h-2.5 rounded-full border border-brand-text-muted/40" /> Current
                    </div>
                    <div className="flex items-center gap-2 text-brand-accent">
                      <div className="w-2.5 h-2.5 rounded-full bg-brand-accent" /> Optimized
                    </div>
                 </div>
              </div>

              <div className="group relative h-[400px] bg-brand-bg rounded-lg border border-brand-border overflow-hidden">
                 {/* Map Controls */}
                 <div className="absolute top-4 left-4 z-30 flex flex-col gap-2">
                    <button onClick={() => setZoom(prev => Math.min(prev + 0.5, 4))} className="p-2 bg-white border border-brand-border rounded-lg shadow-sm hover:bg-brand-bg transition-colors">
                       <ZoomIn size={16} />
                    </button>
                    <button onClick={() => setZoom(prev => Math.max(prev - 0.5, 0.5))} className="p-2 bg-white border border-brand-border rounded-lg shadow-sm hover:bg-brand-bg transition-colors">
                       <ZoomOut size={16} />
                    </button>
                    <button onClick={() => setZoom(1)} className="p-2 bg-white border border-brand-border rounded-lg shadow-sm hover:bg-brand-bg transition-colors">
                       <Maximize size={16} />
                    </button>
                 </div>

                 <div className="w-full h-full p-8">
                    <svg 
                      viewBox="0 0 100 100" 
                      className="w-full h-full transition-transform duration-500 ease-out"
                      style={{ transform: `scale(${zoom})` }}
                    >
                       {/* Map Grid */}
                       <defs>
                         <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
                           <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#6B7280" strokeWidth="0.1" opacity="0.1" />
                         </pattern>
                       </defs>
                       <rect width="100%" height="100%" fill="url(#grid)" />

                       {/* Stores (Dots) */}
                       {stores.map((s) => {
                         const { x, y } = project(s.lat, s.lng);
                         return (
                           <circle 
                             key={s.id} 
                             cx={x} 
                             cy={y} 
                             r="0.4" 
                             className="fill-brand-text-muted opacity-10" 
                           />
                         )
                       })}

                       {/* Connectors (Optional Visual) */}
                       {/* Current DCs */}
                       {currentDCs.map((dc) => {
                         const { x, y } = project(dc.lat, dc.lng);
                         return (
                           <g key={`cur-${dc.id}`}>
                             <circle 
                               cx={x} 
                               cy={y} 
                               r="1.5" 
                               className="fill-white stroke-brand-text-muted/30" 
                               strokeWidth="0.2"
                             />
                             <circle 
                               cx={x} 
                               cy={y} 
                               r="0.5" 
                               className="fill-brand-text-muted/40" 
                             />
                           </g>
                         )
                       })}

                       {/* Future DCs */}
                       {futureDCs.map((dc) => {
                         const { x, y } = project(dc.lat, dc.lng);
                         return (
                           <motion.g 
                             key={`fut-${dc.id}`}
                             initial={{ scale: 0 }}
                             animate={{ scale: 1 }}
                             transition={{ delay: 0.5, type: 'spring' }}
                           >
                             <circle 
                               cx={x} 
                               cy={y} 
                               r="2.2" 
                               className="fill-brand-accent stroke-white shadow-xl" 
                               strokeWidth="0.5"
                             />
                             <text 
                               x={x} 
                               y={y + 0.5} 
                               fontSize="1" 
                               fontWeight="bold" 
                               textAnchor="middle" 
                               className="fill-white font-mono pointer-events-none"
                             >
                               DC
                             </text>
                           </motion.g>
                         )
                       })}
                    </svg>
                 </div>

                 <div className="absolute bottom-4 right-4 text-[10px] bg-white/90 backdrop-blur-md p-4 rounded-xl border border-brand-border flex flex-col gap-2 shadow-xl">
                    <p className="font-bold flex items-center gap-1"><ArrowRight size={12} className="text-brand-accent" /> Optimization Snapshot</p>
                    <div className="flex flex-col gap-0.5 text-[9px] font-mono leading-tight">
                       <p className="text-brand-text-main">TRANSITION: {currentDCs.length} → {futureDCs.length} NODES</p>
                       <p className="opacity-60 uppercase">Projection: Dynamic Bounding Box</p>
                    </div>
                 </div>
              </div>
           </div>

           <div className="flex flex-col gap-4">
              <h4 className="text-[12px] font-semibold uppercase tracking-[0.05em] text-brand-text-muted">Report Assets</h4>
              <div className="grid grid-cols-2 gap-6">
                 <AssetButton icon={FileText} name="Executive PDF Report" />
                 <AssetButton icon={Download} name="GeoJSON Map Data" />
                 <AssetButton icon={Share2} name="Interactive dashboard" />
                 <AssetButton icon={Download} name="Full Assignment XLS" />
              </div>
           </div>
        </div>

        {/* Version History Sidebar */}
        <div className="lg:col-span-4 bg-white border border-brand-border rounded-[12px] p-8 flex flex-col gap-8 shadow-sm">
           <div className="flex items-center justify-between border-b border-brand-bg pb-6">
              <h4 className="text-[12px] font-semibold uppercase tracking-[0.05em] text-brand-text-muted">Version History</h4>
              <button 
                onClick={saveVersion}
                className="flex items-center gap-2 text-[11px] font-bold bg-brand-accent text-white px-4 py-1.5 rounded-full hover:shadow-lg transition-all"
              >
                <Save size={14} /> Snapshot
              </button>
           </div>

           <div className="flex flex-col gap-4">
              <VersionItem name="Retail MVP — v1.0" date="Today, 14:32" active />
              <VersionItem name="Preliminary Centroid Run" date="Today, 14:15" />
              <VersionItem name="Empty Init" date="18 Apr, 09:00" />
           </div>

           <div className="mt-8 p-6 bg-brand-bg border border-brand-border rounded-[12px] flex items-center gap-4">
              <div className="w-10 h-10 bg-white border border-brand-border text-green-500 rounded-full flex items-center justify-center shrink-0 shadow-sm">
                <CheckCircle2 size={20} />
              </div>
              <div className="flex flex-col">
                <span className="text-[11px] font-bold uppercase tracking-widest text-brand-text-main">Ready for Review</span>
                <span className="text-[10px] font-mono text-brand-text-muted">ASSIGNMENT_FINALIZED</span>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}

function StatBox({ label, value }: any) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-brand-text-muted">{label}</span>
      <span className="text-[24px] font-mono font-bold text-brand-text-main tracking-tighter leading-none">{value}</span>
    </div>
  )
}

function AssetButton({ icon: Icon, name }: any) {
  const handleDownload = () => {
    // Mock download behavior
    const content = `Mock data for ${name}\nGenerated at: ${new Date().toLocaleString()}`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${name.toLowerCase().replace(/\s+/g, '_')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <button 
      onClick={handleDownload}
      className="flex items-center gap-4 p-5 bg-white border border-brand-border rounded-[12px] hover:border-brand-accent hover:shadow-lg transition-all text-left group"
    >
       <Icon size={24} className="text-brand-text-muted group-hover:text-brand-accent transition-colors" />
       <span className="text-[14px] font-semibold text-brand-text-main leading-tight transition-colors">{name}</span>
    </button>
  )
}

function VersionItem({ name, date, active }: any) {
  return (
    <div className={cn(
      "p-4 rounded-[8px] border-2 flex flex-col gap-2 transition-all cursor-pointer",
      active 
        ? "bg-white border-brand-accent shadow-sm" 
        : "border-transparent bg-brand-bg/50 grayscale opacity-60 hover:opacity-100 hover:grayscale-0 hover:border-brand-border"
    )}>
       <div className="flex items-center justify-between">
         <span className="text-[13px] font-bold text-brand-text-main">{name}</span>
         <Clock size={12} className="text-brand-text-muted" />
       </div>
       <span className="text-[11px] font-mono text-brand-text-muted">{date}</span>
    </div>
  )
}
