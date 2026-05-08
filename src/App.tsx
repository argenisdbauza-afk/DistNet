import { useState, useEffect } from 'react';
import { WorkflowProvider, useWorkflow } from './store/WorkflowContext';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  BarChart3, 
  Database, 
  Map as MapIcon, 
  PieChart, 
  ChevronRight, 
  Settings, 
  Plus, 
  Save, 
  AlertCircle,
  TrendingUp,
  LayoutDashboard,
  MessageSquare,
  Box,
  Truck,
  Building2,
  FileText,
  Menu,
  X,
  CheckSquare
} from 'lucide-react';
import { cn } from './lib/utils';

// Phase Components
import Phase1Ingestion from './components/Phase1_Ingestion';
import Phase2Discovery from './components/Phase2_Discovery';
import Phase2BBaselineVerification from './components/Phase2B_BaselineVerification';
import Phase3Scenarios from './components/Phase3_Scenarios';
import StrategicDashboard from './components/StrategicDashboard';
import Phase5Output from './components/Phase5_Output';
import AIConsultant from './components/AIConsultant';

function AppContent() {
  const { currentPhase, setPhase, baselineData } = useWorkflow();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isAIChatOpen, setIsAIChatOpen] = useState(true);

  const phases = [
    { id: 1, name: 'Data Ingestion', icon: Database, description: 'Load stores, points, and costs' },
    { id: 2, name: 'Network Discovery', icon: MapIcon, description: 'Map and cost matrix' },
    { id: 3, name: 'Baseline Verification', icon: CheckSquare, description: 'Validate model vs Audit' },
    { id: 4, name: 'Scenario Generation', icon: LayoutDashboard, description: 'Optimize DC locations' },
    { id: 5, name: 'Analysis & Comparison', icon: PieChart, description: 'Review KPIs and NPV' },
    { id: 6, name: 'Output & Export', icon: FileText, description: 'Generate final report' },
  ];

  return (
    <div className="flex h-screen bg-brand-bg text-brand-text-main font-sans selection:bg-brand-accent selection:text-white">
      {/* Sidebar Navigation */}
      <aside className={cn(
        "bg-brand-sidebar text-white transition-all duration-300 flex flex-col border-r border-white/10",
        isSidebarOpen ? "w-[260px]" : "w-16"
      )}>
        <div className="p-8 flex items-center justify-between">
          {isSidebarOpen && (
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 bg-brand-accent rounded-[4px]" />
              <span className="font-bold tracking-tight text-[20px]">DISTNET</span>
            </div>
          )}
          <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-1 hover:bg-white/10 rounded transition-colors">
            {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-8 py-4">
          {phases.map((p) => {
            const isDisabled = p.id > currentPhase + 1 || (currentPhase === 3 && p.id > 3 && !baselineData.verified);
            return (
              <button
                key={p.id}
                onClick={() => setPhase(p.id)}
                disabled={isDisabled}
                className={cn(
                  "w-full flex items-center gap-3 py-3 rounded-lg transition-all group",
                  currentPhase === p.id 
                    ? "text-white" 
                    : isDisabled ? "opacity-20 cursor-not-allowed" : "text-white/50 hover:text-white"
                )}
              >
                <p.icon size={18} className={cn("min-w-[18px]", currentPhase === p.id ? "text-brand-accent" : "text-inherit")} />
                {isSidebarOpen && (
                  <div className="flex flex-col items-start text-left">
                    <span className="text-[14px] font-semibold tracking-tight">{p.name}</span>
                  </div>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-8 border-t border-white/5">
          <button className="flex items-center gap-3 w-full text-[14px] font-medium text-white/50 hover:text-white transition-colors">
            <Settings size={18} />
            {isSidebarOpen && <span>Settings</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
        {/* Header */}
        <header className="h-[100px] border-b border-brand-border bg-white flex items-center justify-between px-10 z-10 shrink-0">
          <div className="flex flex-col">
            <h1 className="text-[32px] font-bold tracking-tight text-brand-text-main leading-none">
              {phases[currentPhase - 1].name}
            </h1>
            <p className="text-[14px] text-brand-text-muted mt-1 uppercase tracking-widest font-semibold opacity-80">
              Phase 0{currentPhase} • Distribution Analysis
            </p>
          </div>
          <div className="flex items-center gap-6">
             <div className="flex items-center gap-1.5 bg-brand-bg p-1 rounded-full border border-brand-border">
                {[1,2,3,4,5,6].map(i => (
                  <div key={i} className={cn(
                    "w-2 h-2 rounded-full transition-all duration-300",
                    i <= currentPhase ? "bg-brand-accent shadow-[0_0_8px_rgba(59,130,246,0.4)]" : "bg-brand-text-muted/20"
                  )} />
                ))}
             </div>
             <button 
                onClick={() => setIsAIChatOpen(!isAIChatOpen)}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-full text-[13px] font-bold transition-all border",
                  isAIChatOpen ? "bg-brand-accent text-white border-brand-accent" : "bg-white text-brand-text-main border-brand-border hover:bg-brand-bg"
                )}
             >
               <MessageSquare size={16} />
               {isAIChatOpen ? 'AI Active' : 'Help'}
             </button>
          </div>
        </header>

        {/* Dynamic Phase Content */}
        <div className="flex-1 relative overflow-auto p-10 bg-brand-bg">
          <AnimatePresence mode="wait">
             <motion.div
               key={currentPhase}
               initial={{ opacity: 0, y: 10 }}
               animate={{ opacity: 1, y: 0 }}
               exit={{ opacity: 0, y: -10 }}
               transition={{ duration: 0.3 }}
               className="h-full"
             >
               {currentPhase === 1 && <Phase1Ingestion />}
               {currentPhase === 2 && <Phase2Discovery />}
               {currentPhase === 3 && <Phase2BBaselineVerification />}
               {currentPhase === 4 && <Phase3Scenarios />}
               {currentPhase === 5 && <StrategicDashboard />}
               {currentPhase === 6 && <Phase5Output />}
             </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* AI Assistant Side Panel */}
      <AnimatePresence>
        {isAIChatOpen && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 400, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className="border-l border-[#141414]/20 bg-[#EFEFEF] overflow-hidden flex flex-col"
          >
            <AIConsultant onClose={() => setIsAIChatOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <WorkflowProvider>
      <AppContent />
    </WorkflowProvider>
  );
}
