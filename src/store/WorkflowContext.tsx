import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { SupplyPoint, Store, DCCandidate, CostParameters, Scenario, Assumption, VersionSnapshot, BaselineData } from '../types';

interface WorkflowState {
  currentPhase: number;
  supplyPoints: SupplyPoint[];
  stores: Store[];
  dcCandidates: DCCandidate[];
  costParameters: CostParameters;
  assumptions: Assumption[];
  scenarios: Record<string, Scenario>;
  selectedScenarioId: string | null;
  versions: VersionSnapshot[];
  baselineData: BaselineData;
  optimizationConfig: {
    includeGreenfield: boolean;
    includeBrownfield: boolean;
    selectedScenarioType: 'A' | 'B' | 'C';
  };
  setPhase: (phase: number) => void;
  setSupplyPoints: (points: SupplyPoint[]) => void;
  setStores: (stores: Store[]) => void;
  setDCCandidates: (candidates: DCCandidate[]) => void;
  setCostParameters: (params: CostParameters) => void;
  addAssumption: (assumption: Assumption) => void;
  setScenarios: (scenarios: Record<string, Scenario>) => void;
  setSelectedScenarioId: (id: string | null) => void;
  setVersions: (versions: VersionSnapshot[]) => void;
  setBaselineData: (data: BaselineData) => void;
  setOptimizationConfig: (config: Partial<WorkflowState['optimizationConfig']>) => void;
  resetWorkflow: () => void;
}

const WorkflowContext = createContext<WorkflowState | undefined>(undefined);

const STORAGE_KEY = 'distnet_workflow_state';

export const DEFAULT_COST_PARAMS: CostParameters = {
  primaryCostPerKmPerUnit: 0.0015,
  secondaryCostPerKmPerUnit: 0.0025,
  vehicleCapacity: 1200,
  fuelCost: 1.15,
  driverCost: 85,
  inventoryCarryingPct: 0.18,
  averageUnitValue: 50,
  planningHorizon: 5,
  discountRate: 0.10,
  distanceCorrection: 1.25,
};

export const WorkflowProvider = ({ children }: { children: ReactNode }) => {
  // Try to load from localStorage
  const loadFromStorage = () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to load state from storage', e);
    }
    return null;
  };

  const initialState = loadFromStorage();

  const [currentPhase, setCurrentPhase] = useState(initialState?.currentPhase ?? 1);
  const [supplyPoints, setSupplyPoints] = useState<SupplyPoint[]>(initialState?.supplyPoints ?? []);
  const [stores, setStores] = useState<Store[]>(initialState?.stores ?? []);
  const [dcCandidates, setDCCandidates] = useState<DCCandidate[]>(initialState?.dcCandidates ?? []);
  const [costParameters, setCostParameters] = useState<CostParameters>(initialState?.costParameters ?? DEFAULT_COST_PARAMS);
  const [assumptions, setAssumptions] = useState<Assumption[]>(initialState?.assumptions ?? []);
  const [scenarios, setScenarios] = useState<Record<string, Scenario>>(initialState?.scenarios ?? {});
  const [selectedScenarioId, setSelectedScenarioId] = useState<string | null>(initialState?.selectedScenarioId ?? null);
  const [versions, setVersions] = useState<VersionSnapshot[]>(initialState?.versions ?? []);
  const [baselineData, setBaselineData] = useState<BaselineData>(initialState?.baselineData ?? {
    annualHistoricalCost: 0,
    errorTolerance: 5,
    verified: false
  });
  const [optimizationConfig, setOptimizationConfigState] = useState<WorkflowState['optimizationConfig']>(
    initialState?.optimizationConfig ?? {
      includeGreenfield: true,
      includeBrownfield: true,
      selectedScenarioType: 'B'
    }
  );

  // Persistence effect
  useEffect(() => {
    const stateToSave = {
      currentPhase,
      supplyPoints,
      stores,
      dcCandidates,
      costParameters,
      assumptions,
      scenarios,
      selectedScenarioId,
      versions,
      baselineData,
      optimizationConfig
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
  }, [
    currentPhase, supplyPoints, stores, dcCandidates, 
    costParameters, assumptions, scenarios, 
    selectedScenarioId, versions, baselineData, optimizationConfig
  ]);

  const setPhase = (phase: number) => setCurrentPhase(phase);
  const addAssumption = (a: Assumption) => setAssumptions(prev => [...prev, a]);
  const setOptimizationConfig = (config: Partial<WorkflowState['optimizationConfig']>) => 
    setOptimizationConfigState(prev => ({ ...prev, ...config }));

  const resetWorkflow = () => {
    localStorage.removeItem(STORAGE_KEY);
    setCurrentPhase(1);
    setSupplyPoints([]);
    setStores([]);
    setDCCandidates([]);
    setCostParameters(DEFAULT_COST_PARAMS);
    setAssumptions([]);
    setScenarios({});
    setSelectedScenarioId(null);
    setVersions([]);
    setBaselineData({
      annualHistoricalCost: 0,
      errorTolerance: 5,
      verified: false
    });
    setOptimizationConfigState({
      includeGreenfield: true,
      includeBrownfield: true,
      selectedScenarioType: 'B'
    });
  };

  return (
    <WorkflowContext.Provider value={{
      currentPhase,
      supplyPoints,
      stores,
      dcCandidates,
      costParameters,
      assumptions,
      scenarios,
      selectedScenarioId,
      versions,
      baselineData,
      optimizationConfig,
      setPhase,
      setSupplyPoints,
      setStores,
      setDCCandidates,
      setCostParameters,
      addAssumption,
      setScenarios,
      setSelectedScenarioId,
      setVersions,
      setBaselineData,
      setOptimizationConfig,
      resetWorkflow,
    }}>
      {children}
    </WorkflowContext.Provider>
  );
};

export const useWorkflow = () => {
  const context = useContext(WorkflowContext);
  if (!context) throw new Error('useWorkflow must be used within WorkflowProvider');
  return context;
};
