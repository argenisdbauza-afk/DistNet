import React, { useState, useEffect } from 'react';
import { useWorkflow } from '../store/WorkflowContext';
import { calculateBaseline } from '../lib/optimization';
import { AlertCircle, CheckCircle2, DollarSign, TrendingUp, Info, HelpCircle } from 'lucide-react';
import { cn } from '../lib/utils';

export default function Phase2BBaselineVerification() {
  const { 
    supplyPoints, 
    stores, 
    dcCandidates, 
    costParameters, 
    baselineData, 
    setBaselineData, 
    setPhase 
  } = useWorkflow();

  const [historicalInput, setHistoricalInput] = useState(baselineData.annualHistoricalCost.toString());
  const [modelCost, setModelCost] = useState(0);
  const [isVerifying, setIsVerifying] = useState(false);

  useEffect(() => {
    // Calculate model's baseline when inputs change
    if (supplyPoints.length && stores.length && dcCandidates.length) {
      const metrics = calculateBaseline(supplyPoints, stores, dcCandidates, costParameters);
      setModelCost(metrics.totalAnnualCost);
    }
  }, [supplyPoints, stores, dcCandidates, costParameters]);

  const diff = Math.abs(parseFloat(historicalInput) - modelCost);
  const diffPct = (diff / modelCost) * 100;
  const isWithinTolerance = !isNaN(diffPct) && diffPct <= baselineData.errorTolerance;

  const handleVerify = () => {
    setIsVerifying(true);
    setTimeout(() => {
      setBaselineData({
        ...baselineData,
        annualHistoricalCost: parseFloat(historicalInput) || 0,
        verified: isWithinTolerance
      });
      setIsVerifying(false);
    }, 1200);
  };

  return (
    <div className="flex flex-col h-full gap-8">
      <div className="flex items-end justify-between">
        <div className="flex flex-col gap-2">
          <h2 className="text-3xl font-bold tracking-tighter text-brand-text-main">03. Baseline Verification</h2>
          <p className="text-brand-text-muted text-[15px]">Validate model accuracy by comparing theoretical results against last financial closing data.</p>
        </div>
        <button 
          onClick={() => setPhase(4)}
          disabled={!baselineData.verified}
          className={cn(
            "px-8 py-3 rounded-full text-[13px] font-bold uppercase tracking-widest transition-all",
            baselineData.verified 
              ? "bg-brand-accent text-white hover:translate-y-[-2px] hover:shadow-lg" 
              : "bg-brand-text-muted/20 text-brand-text-muted cursor-not-allowed"
          )}
        >
          Proceed to Optimization
        </button>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 min-h-0">
        <div className="lg:col-span-7 flex flex-col gap-8">
          <div className="bg-white border border-brand-border rounded-[12px] p-8 shadow-sm flex flex-col gap-6">
            <h3 className="text-[12px] font-semibold uppercase tracking-[0.05em] text-brand-text-muted flex items-center gap-2">
              <DollarSign size={14} /> Financial Data Submission
            </h3>
            
            <div className="flex flex-col gap-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-brand-text-main">Annual Historical Logistics Cost (USD)</label>
              <div className="relative">
                <input 
                  type="text"
                  value={historicalInput}
                  onChange={(e) => setHistoricalInput(e.target.value.replace(/[^0-9.]/g, ''))}
                  placeholder="e.g. 5200000"
                  className="w-full bg-brand-bg border border-brand-border rounded-[8px] p-4 text-[18px] font-mono font-bold text-brand-text-main focus:outline-none focus:border-brand-accent transition-all"
                />
                <div className="absolute right-4 top-1/2 -translate-y-1/2 text-[12px] font-bold text-brand-text-muted opacity-40">
                  ACTUAL_FY25
                </div>
              </div>
              <p className="text-[11px] text-brand-text-muted italic mt-1 flex items-center gap-1">
                <Info size={12} /> Enter the total validated cost from the last annual financial closing.
              </p>
            </div>

            <div className="flex flex-col gap-4 pt-4 border-t border-brand-bg">
              <div className="flex justify-between items-end">
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-brand-text-main">Tolerance Threshold</label>
                  <span className="text-[10px] text-brand-text-muted">Allowable variance for audit compliance</span>
                </div>
                <span className="text-[20px] font-mono font-bold text-brand-accent">{baselineData.errorTolerance}%</span>
              </div>
              <input 
                type="range"
                min="3"
                max="10"
                step="0.5"
                value={baselineData.errorTolerance}
                onChange={(e) => setBaselineData({...baselineData, errorTolerance: parseFloat(e.target.value)})}
                className="w-full h-2 bg-brand-bg rounded-lg appearance-none cursor-pointer accent-brand-accent border border-brand-border"
              />
              <div className="flex justify-between text-[10px] font-mono text-brand-text-muted font-bold opacity-50 px-1">
                <span>3.0%</span>
                <span>6.5%</span>
                <span>10.0%</span>
              </div>
            </div>

            <button 
              onClick={handleVerify}
              disabled={isVerifying || !historicalInput}
              className="mt-4 w-full py-4 bg-brand-sidebar text-white rounded-[8px] font-bold text-[14px] flex items-center justify-center gap-2 hover:bg-brand-sidebar/90 transition-all disabled:opacity-50"
            >
              {isVerifying ? <LoaderOverlay /> : (
                <>
                  <CheckCircle2 size={18} /> Run Verification Audit
                </>
              )}
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-6">
          <div className="bg-brand-sidebar text-white p-8 rounded-[12px] flex flex-col gap-1 relative overflow-hidden shadow-xl">
            <div className="absolute top-0 right-0 p-4 opacity-5"><TrendingUp size={64} /></div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.1em] opacity-50 font-sans">Model Calculated Cost</span>
            <span className="text-[42px] font-mono font-bold tracking-tighter text-brand-accent">
              ${(modelCost / 1000000).toFixed(2)}M
            </span>
            <div className="mt-4 p-3 bg-white/5 rounded-[6px] border border-white/10 flex items-center justify-between text-[11px]">
               <span className="opacity-60">Variance detection is active</span>
               <div className="flex items-center gap-1 text-brand-accent">
                 <div className="w-1.5 h-1.5 rounded-full bg-brand-accent animate-pulse" />
                 LIVE
               </div>
            </div>
          </div>

          <div className="flex-1 bg-white border border-brand-border rounded-[12px] p-8 flex flex-col gap-6 shadow-sm">
             <h4 className="text-[12px] font-semibold uppercase tracking-[0.05em] text-brand-text-muted">Accuracy Dashboard</h4>
             
             <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-2">
                   <div className="flex justify-between items-center text-[11px] font-bold">
                      <span className="text-brand-text-muted">VARIANCE RATIO</span>
                      <span className={cn(
                        "font-mono",
                        isWithinTolerance ? "text-green-500" : "text-red-500"
                      )}>{diffPct.toFixed(2)}%</span>
                   </div>
                   <div className="h-2 w-full bg-brand-bg rounded-full overflow-hidden border border-brand-border">
                      <div 
                        className={cn(
                          "h-full transition-all duration-1000",
                          isWithinTolerance ? "bg-green-500" : "bg-red-500"
                        )} 
                        style={{ width: `${Math.min(diffPct * 5, 100)}%` }}
                      />
                   </div>
                </div>

                <div className={cn(
                  "p-6 rounded-[12px] border flex flex-col gap-3 transition-all",
                  baselineData.verified 
                    ? "bg-green-50 border-green-200" 
                    : "bg-brand-bg border-brand-border opacity-50"
                )}>
                   <div className="flex items-center gap-3">
                      {baselineData.verified ? (
                        <div className="w-8 h-8 rounded-full bg-green-500 text-white flex items-center justify-center">
                           <CheckCircle2 size={18} />
                        </div>
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-brand-text-muted/20 text-brand-text-muted flex items-center justify-center">
                           <HelpCircle size={18} />
                        </div>
                      )}
                      <span className="text-[14px] font-bold text-brand-text-main">
                        {baselineData.verified ? 'Audit Passed' : 'Verification Required'}
                      </span>
                   </div>
                   <p className="text-[12px] text-brand-text-muted leading-relaxed italic">
                      {baselineData.verified 
                        ? `The mathematical model reflects the baseline with ${diffPct.toFixed(1)}% error, which is within your defined ${baselineData.errorTolerance}% threshold.`
                        : `Please input financial data and run the audit to confirm the model coincides with your physical baseline.`
                      }
                   </p>
                </div>
             </div>

             <div className="mt-auto p-4 bg-brand-bg border border-brand-border rounded-[8px] flex gap-3 text-[11px] text-brand-text-muted italic leading-relaxed">
                <AlertCircle size={14} className="shrink-0 text-brand-accent" />
                <p>A successful baseline verification ensures your forthcoming optimization scenarios are grounded in financial reality.</p>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function LoaderOverlay() {
  return (
    <div className="flex items-center gap-2">
      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
      <span>Analyzing variance...</span>
    </div>
  )
}
