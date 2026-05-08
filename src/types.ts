
export interface Location {
  id: string;
  name: string;
  address?: string;
  lat: number;
  lng: number;
}

export interface SupplyPoint extends Location {
  capacity: number;
  operatingDays: number;
  inventoryHoldingCost: number; // Cost per unit per year
  // Fixed Cost Breakdown
  rentCost: number;
  maintenanceCost: number;
  overheadCost: number;
  materialsCost: number;
  fixedCost: number; // Sum of the above
}

export interface Store extends Location {
  avgDailyDemand: number;
  deliveryFrequency: number;
  windowStart?: string;
  windowEnd?: string;
  channelType: string;
  priorityTier: 'A' | 'B' | 'C';
  coldChain: boolean;
  leadTimeDays: number; // Lead time from DC to Store
}

export interface DCCandidate extends Location {
  area: number;
  capex: number;
  variableCost: number;
  status: 'Greenfield' | 'Brownfield' | 'Existing';
  inventoryHoldingCost: number; // Cost per unit per year
  inboundLeadTime: number; // Lead time from Plant/Supply to DC
  // Fixed Cost Breakdown
  rentCost: number;
  maintenanceCost: number;
  overheadCost: number;
  materialsCost: number;
  fixedOpex: number; // Sum of the above
}

export interface CostParameters {
  primaryCostPerKmPerUnit: number; // Cost to move 1 unit 1 km (Primary)
  secondaryCostPerKmPerUnit: number; // Cost to move 1 unit 1 km (Secondary)
  vehicleCapacity: number;
  fuelCost: number;
  driverCost: number;
  inventoryCarryingPct: number; // Annual % of product value
  planningHorizon: number;
  discountRate: number;
  distanceCorrection: number;
  averageUnitValue: number; // To calculate holding cost based on %
}

export interface Scenario {
  id: 'A' | 'B' | 'C' | 'D' | 'E';
  label: string;
  objective: string;
  dcs: DCCandidate[];
  assignments: Record<string, string>; // storeId -> dcId
  metrics: ScenarioMetrics;
  isInfeasible?: boolean;
  infeasibleReason?: string;
}

export interface ScenarioMetrics {
  totalAnnualCost: number;
  costPerUnit: number;
  numDCs: number;
  storesServed: number;
  totalStores: number;
  serviceBreachCount: number;
  serviceBreachRate: number;
  npv5yr: number;
  year0Capex: number;
  costVsBaselinePct?: number;
  isRecommended: boolean;
  echelonCosts: {
    primary: number;
    secondary: number;
    dcFixed: number;
    dcVariable: number;
    inventory: number;
  };
}

export interface Assumption {
  id: string;
  phase: string;
  field: string;
  description: string;
  rationale: string;
  status: 'Approved' | 'Modified' | 'Rejected';
  userValue?: string;
  timestamp: string;
}

export interface BaselineData {
  annualHistoricalCost: number;
  errorTolerance: number;
  verified: boolean;
}

export interface VersionSnapshot {
  id: string;
  name: string;
  createdAt: string;
  parent_id: string | null;
  channel: string;
  notes: string;
  inputs: {
    supplyPoints: SupplyPoint[];
    stores: Store[];
    dcCandidates: DCCandidate[];
    costParameters: CostParameters;
  };
  assumptions: Assumption[];
  scenarios: Record<string, Scenario>;
  recommendedScenario: string;
}
