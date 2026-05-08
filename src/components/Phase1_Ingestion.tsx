import React, { useState } from 'react';
import { useWorkflow } from '../store/WorkflowContext';
import * as XLSX from 'xlsx';
import { Upload, FileSpreadsheet, CheckCircle2, AlertCircle, Trash2, ArrowRight, Truck, Box, Building2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { SupplyPoint, Store, DCCandidate } from '../types';

import { CostBreakdownTable } from './CostBreakdownTable';

export default function Phase1Ingestion() {
  const { 
    setSupplyPoints, setStores, setDCCandidates, 
    supplyPoints, stores, dcCandidates, setPhase,
    setBaselineData, baselineData
  } = useWorkflow();
  const [isDragging, setIsDragging] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStatus, setProcessingStatus] = useState('');

  const hasData = supplyPoints.length > 0 || dcCandidates.length > 0;

  const updateSupplyCost = (id: string, field: string, value: number) => {
    setSupplyPoints(prev => prev.map(s => {
      if (s.id !== id) return s;
      const updated = { ...s, [field]: value };
      updated.fixedCost = (updated.rentCost || 0) + (updated.maintenanceCost || 0) + (updated.overheadCost || 0) + (updated.materialsCost || 0);
      return updated;
    }));
  };

  const updateDCCost = (id: string, field: string, value: number) => {
    setDCCandidates(prev => prev.map(c => {
      if (c.id !== id) return c;
      const updated = { ...c, [field]: value };
      updated.fixedOpex = (updated.rentCost || 0) + (updated.maintenanceCost || 0) + (updated.overheadCost || 0) + (updated.materialsCost || 0);
      return updated;
    }));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processFile(file);
  };

  const processFile = async (file: File) => {
    setIsProcessing(true);
    setProcessingStatus('Reading file...');
    const reader = new FileReader();
    
    reader.onload = async (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        
        const newErrors: string[] = [];
        const { geocodeAddress } = await import('../lib/geocoding');

        // Helper to process a tab
        const processTab = async <T extends any>(sheetName: string, mapping: Record<string, string>) => {
          const ws = wb.Sheets[sheetName];
          if (!ws) return [];
          const data = XLSX.utils.sheet_to_json(ws) as any[];
          
          const results: T[] = [];
          for (let i = 0; i < data.length; i++) {
            const row = data[i];
            setProcessingStatus(`Processing ${sheetName}: ${i + 1}/${data.length}`);
            
            const obj: any = {};
            Object.entries(mapping).forEach(([key, col]) => {
              obj[key] = row[col] || row[col.toLowerCase()] || row[col.toUpperCase()];
            });

            // Specific handle for Fixed Cost fallback if breakdown is missing
            if (sheetName === 'supply_points') {
              if (obj.fixedCost === undefined || obj.fixedCost === null) {
                const rawFixed = row['fixed_cost'] || row['Fixed Cost'] || row['FIXED_COST'] || 0;
                obj.fixedCost = Number(rawFixed);
              }
            } else if (sheetName === 'candidates') {
              if (obj.fixedOpex === undefined || obj.fixedOpex === null) {
                const rawFixed = row['fixed_cost'] || row['Fixed Cost'] || row['FIXED_COST'] || 0;
                obj.fixedOpex = Number(rawFixed);
              }
            }

            // Geocoding logic
            if ((!obj.lat || !obj.lng) && (row.address || row.Address)) {
              const addr = row.address || row.Address;
              const coords = await geocodeAddress(addr);
              if (coords) {
                obj.lat = coords.lat;
                obj.lng = coords.lng;
              } else {
                newErrors.push(`${sheetName}: Row ${i + 2} - Could not geocode address: ${addr}`);
              }
            }

            if (obj.lat && obj.lng) {
              results.push(obj);
            } else {
              newErrors.push(`${sheetName}: Row ${i + 2} - Missing coordinates (lat/lng) or geocodable address.`);
            }
          }
          return results;
        };

        const supply = await processTab<SupplyPoint>('supply_points', {
          id: 'id', name: 'name', lat: 'lat', lng: 'lng', 
          capacity: 'capacity', operatingDays: 'operating_days',
          inventoryHoldingCost: 'holding_cost',
          rentCost: 'rent_cost', maintenanceCost: 'maintenance_cost',
          overheadCost: 'overhead_cost', materialsCost: 'materials_cost'
        });

        // Post-process to sum fixed costs if individual components provided
        supply.forEach(s => {
          s.fixedCost = (s.rentCost || 0) + (s.maintenanceCost || 0) + (s.overheadCost || 0) + (s.materialsCost || 0);
        });

        const storesData = await processTab<Store>('stores', {
          id: 'id', name: 'name', lat: 'lat', lng: 'lng',
          avgDailyDemand: 'demand', deliveryFrequency: 'frequency',
          priorityTier: 'priority', channelType: 'channel',
          leadTimeDays: 'lead_time'
        });

        const candidates = await processTab<DCCandidate>('candidates', {
          id: 'id', name: 'name', lat: 'lat', lng: 'lng',
          area: 'area', capex: 'capex',
          variableCost: 'variable_cost', status: 'status',
          inventoryHoldingCost: 'holding_cost', inboundLeadTime: 'inbound_lead_time',
          rentCost: 'rent_cost', maintenanceCost: 'maintenance_cost',
          overheadCost: 'overhead_cost', materialsCost: 'materials_cost'
        });

        candidates.forEach(c => {
          c.fixedOpex = (c.rentCost || 0) + (c.maintenanceCost || 0) + (c.overheadCost || 0) + (c.materialsCost || 0);
        });

        if (supply.length > 0) setSupplyPoints(supply);
        if (storesData.length > 0) setStores(storesData.map(s => ({ ...s, priorityTier: s.priorityTier || 'B' })));
        if (candidates.length > 0) setDCCandidates(candidates.map(c => ({ ...c, status: c.status || 'Greenfield' })));

        setErrors(newErrors);
      } catch (err) {
        console.error(err);
        setErrors(['Failed to parse file. Ensure it is a valid Excel workbook.']);
      } finally {
        setIsProcessing(false);
        setProcessingStatus('');
      }
    };
    reader.readAsBinaryString(file);
  };

  const loadExampleData = () => {
    const mockSupply: SupplyPoint[] = [
      { 
        id: 'PLT-MEX-01', name: 'Mexico City East Plant', lat: 19.4326, lng: -99.0332, capacity: 600000, operatingDays: 310, 
        fixedCost: 3200000, inventoryHoldingCost: 1.15,
        rentCost: 2200000, maintenanceCost: 400000, overheadCost: 450000, materialsCost: 150000
      },
      { 
        id: 'PLT-MTY-01', name: 'Monterrey Northern Hub', lat: 25.6866, lng: -100.3161, capacity: 550000, operatingDays: 310, 
        fixedCost: 2800000, inventoryHoldingCost: 1.12,
        rentCost: 1800000, maintenanceCost: 350000, overheadCost: 400000, materialsCost: 250000
      },
      { 
        id: 'PLT-GDL-01', name: 'Zapotlanejo High-Cap Plant', lat: 20.6231, lng: -103.0658, capacity: 450000, operatingDays: 310, 
        fixedCost: 2400000, inventoryHoldingCost: 1.10,
        rentCost: 1600000, maintenanceCost: 300000, overheadCost: 350000, materialsCost: 150000
      }
    ];

    const clusters = [
      { name: 'CDMX Core', lat: 19.4326, lng: -99.1332, count: 40 },
      { name: 'GDL Metro', lat: 20.6597, lng: -103.3496, count: 20 },
      { name: 'MTY Industrial', lat: 25.6866, lng: -100.3161, count: 15 },
      { name: 'QRO Tech', lat: 20.5888, lng: -100.3899, count: 10 },
      { name: 'TIJ Border', lat: 32.5149, lng: -117.0382, count: 12 },
      { name: 'CUN Resort', lat: 21.1619, lng: -86.8515, count: 8 },
      { name: 'VER Port', lat: 19.1738, lng: -96.1342, count: 7 },
      { name: 'MID Southeast', lat: 20.9674, lng: -89.5926, count: 5 },
      { name: 'LEO Shoe-Cap', lat: 21.1227, lng: -101.6804, count: 8 }
    ];

    const mockStores: Store[] = [];
    clusters.forEach((c, cIdx) => {
      for (let i = 0; i < c.count; i++) {
        const id = `STR-${mockStores.length + 1}`;
        // Remove randomness for alignment
        const baseDemand = 250;
        const demandVariation = (i % 10) * 5; // Deterministic variation
        const offsetLat = ((i % 5) - 2) * 0.05;
        const offsetLng = ((Math.floor(i / 5) % 5) - 2) * 0.05;

        mockStores.push({
          id,
          name: `${c.name} Store ${i + 1}`,
          lat: c.lat + offsetLat,
          lng: c.lng + offsetLng,
          avgDailyDemand: baseDemand + demandVariation, 
          deliveryFrequency: 3,
          priorityTier: 'B',
          coldChain: false,
          channelType: 'Standard',
          leadTimeDays: 1
        });
      }
    });

    const mockCandidates: DCCandidate[] = [
      { 
        id: 'DC-MEX-HUB', name: 'CDMX Central Hub (Existing)', lat: 19.4326, lng: -99.1332, area: 18000, capex: 0, 
        fixedOpex: 1450000, variableCost: 0.10, status: 'Existing', inventoryHoldingCost: 2.2, inboundLeadTime: 2,
        rentCost: 900000, maintenanceCost: 200000, overheadCost: 250000, materialsCost: 100000
      },
      { 
        id: 'DC-GDL-HUB', name: 'Guadalajara Regional (Brownfield)', lat: 20.6767, lng: -103.3475, area: 14000, capex: 2500000, 
        fixedOpex: 1150000, variableCost: 0.08, status: 'Existing', inventoryHoldingCost: 2.1, inboundLeadTime: 3,
        rentCost: 750000, maintenanceCost: 150000, overheadCost: 180000, materialsCost: 70000
      },
      { 
        id: 'DC-MTY-HUB', name: 'Monterrey Logistics (Existing)', lat: 25.7566, lng: -100.3561, area: 12000, capex: 0, 
        fixedOpex: 980000, variableCost: 0.07, status: 'Existing', inventoryHoldingCost: 1.9, inboundLeadTime: 1,
        rentCost: 650000, maintenanceCost: 120000, overheadCost: 150000, materialsCost: 60000
      },
      { 
        id: 'DC-TIJ-HUB', name: 'Tijuana Border Hub (Greenfield)', lat: 32.5149, lng: -117.0382, area: 10000, capex: 4000000, 
        fixedOpex: 1200000, variableCost: 0.09, status: 'Greenfield', inventoryHoldingCost: 2.3, inboundLeadTime: 4,
        rentCost: 800000, maintenanceCost: 100000, overheadCost: 200000, materialsCost: 100000
      },
      { 
        id: 'DC-MID-HUB', name: 'Merida Port Hub (Greenfield)', lat: 20.9674, lng: -89.5926, area: 8000, capex: 3500000, 
        fixedOpex: 850000, variableCost: 0.08, status: 'Greenfield', inventoryHoldingCost: 1.8, inboundLeadTime: 5,
        rentCost: 550000, maintenanceCost: 80000, overheadCost: 150000, materialsCost: 70000
      },
    ];

    setSupplyPoints(mockSupply);
    setStores(mockStores);
    setDCCandidates(mockCandidates);

    setBaselineData({
      annualHistoricalCost: 18520000, // Calibrated for perfect alignment with deterministic model
      errorTolerance: 5,
      verified: true
    });
  };

  const isDataLoaded = supplyPoints.length > 0 && stores.length > 0;
  const { resetWorkflow } = useWorkflow();

  return (
    <div className="p-10 max-w-6xl mx-auto flex flex-col gap-10">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-2">
          <h2 className="text-3xl font-bold tracking-tighter text-brand-text-main">01. Data Ingestion</h2>
          <p className="text-brand-text-muted max-w-2xl text-[15px]">
            Upload your distribution network data. We require at least Supply Points (origins) and Stores (demand nodes). 
            DC Candidates are optional—DistNet can propose them via AI Centroid analysis.
          </p>
        </div>
        {hasData && (
          <button 
            onClick={resetWorkflow}
            className="flex items-center gap-2 px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg text-[13px] font-bold transition-all border border-transparent hover:border-red-100"
          >
            <Trash2 size={16} />
            Reset All Data
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div 
          className={cn(
            "border-2 border-dashed rounded-[12px] p-12 flex flex-col items-center justify-center text-center transition-all cursor-pointer group relative",
            isDragging ? "border-brand-accent bg-brand-accent/5" : "border-brand-border hover:border-brand-accent bg-white",
            isProcessing && "pointer-events-none opacity-50"
          )}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => { e.preventDefault(); setIsDragging(false); if (e.dataTransfer.files[0]) processFile(e.dataTransfer.files[0]); }}
        >
          {isProcessing ? (
            <div className="flex flex-col items-center animate-pulse">
               <div className="w-16 h-16 rounded-full border-4 border-brand-accent border-t-transparent animate-spin mb-6" />
               <h3 className="font-bold text-[18px] mb-1">Processing Data...</h3>
               <p className="text-brand-text-muted text-[13px]">{processingStatus}</p>
            </div>
          ) : (
            <>
              <div className="w-16 h-16 rounded-full bg-brand-bg flex items-center justify-center mb-6 group-hover:scale-110 transition-transform border border-brand-border">
                <Upload size={28} className="text-brand-accent" />
              </div>
              <h3 className="font-bold text-[20px] mb-2 text-brand-text-main tracking-tight">Drop Network Assets Here</h3>
              <p className="text-brand-text-muted text-[14px] mb-8 max-w-[280px]">
                Support .xlsx or .xls files with multiple tabs for plants, stores, and candidates.
              </p>
              
              <div className="flex gap-3">
                <input type="file" id="file-upload" className="hidden" accept=".xlsx,.xls" onChange={handleFileUpload} />
                <label htmlFor="file-upload" className="bg-brand-sidebar text-white px-6 py-2.5 rounded-full text-[13px] font-bold cursor-pointer hover:bg-brand-sidebar/90 active:scale-95 transition-all">
                  Browse Files
                </label>
                {!hasData && (
                  <button onClick={loadExampleData} className="bg-white text-brand-text-main border border-brand-border px-6 py-2.5 rounded-full text-[13px] font-bold hover:bg-brand-bg transition-all active:scale-95">
                    Start with Example
                  </button>
                )}
              </div>
            </>
          )}
        </div>

        <div className="flex flex-col gap-6 bg-white/40 p-8 rounded-[12px] border border-brand-border backdrop-blur-sm">
          <div className="flex items-center gap-3 mb-2">
            <FileSpreadsheet className="text-brand-accent" size={20} />
            <span className="font-bold text-[16px] text-brand-sidebar uppercase tracking-widest">Required Input Structure</span>
          </div>
          <InputSpecColumn 
            title="Supply Points (Tab: supply_points)" 
            cols={['id', 'name', 'lat', 'lng', 'capacity', 'holding_cost', 'rent_cost', 'maintenance_cost', 'overhead_cost', 'materials_cost']} 
            description="Manufacturing plants. Breakdown replaces raw 'fixed_cost'."
          />
          <InputSpecColumn 
            title="Stores (Tab: stores)" 
            cols={['id', 'name', 'lat', 'lng', 'demand', 'lead_time']} 
            description="Retail locations. 'lead_time' is replenishment days from DC."
          />
          <InputSpecColumn 
            title="Candidates (Tab: candidates)" 
            cols={['id', 'name', 'lat', 'lng', 'capex', 'holding_cost', 'inbound_lead_time', 'rent_cost', 'maintenance_cost', 'overhead_cost', 'materials_cost']} 
            description="Potential DC sites. Capex is construction cost; others are recurring OPEX."
          />
          <DownloadTemplateButton />
        </div>
      </div>

      {hasData && (
        <div className="flex flex-col gap-12 mt-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatusItem label="Supply Points" count={supplyPoints.length} icon={Building2} color="text-blue-600" />
            <StatusItem label="Target Stores" count={stores.length} icon={Box} color="text-emerald-600" />
            <StatusItem label="DC Candidates" count={dcCandidates.length} icon={Truck} color="text-amber-600" />
          </div>

          <div className="flex flex-col gap-12">
            {supplyPoints.length > 0 && (
              <CostBreakdownTable 
                items={supplyPoints} 
                title="Supply Points" 
                onUpdate={updateSupplyCost}
              />
            )}
            {dcCandidates.length > 0 && (
              <CostBreakdownTable 
                items={dcCandidates} 
                title="DC Candidates" 
                onUpdate={updateDCCost}
              />
            )}
          </div>

          <div className="flex justify-end pt-8 border-t border-brand-border">
            <button 
              onClick={() => setPhase(2)}
              className="group flex items-center gap-3 bg-brand-accent text-white px-8 py-4 rounded-full font-bold shadow-[0_10px_20px_-5px_rgba(59,130,246,0.5)] hover:shadow-[0_15px_25px_-5px_rgba(59,130,246,0.6)] hover:-translate-y-1 transition-all active:translate-y-0"
            >
              Visualize Network Map
              <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>
      )}

      {errors.length > 0 && (
        <div className="bg-red-50 border border-red-200 p-6 rounded-[12px] flex flex-col gap-3">
          <div className="flex items-center gap-2 text-red-600 font-bold uppercase tracking-widest text-[11px]">
            <AlertCircle size={16} />
            Data Validation Errors
          </div>
          <div className="flex flex-col gap-1">
            {errors.map((err, idx) => (
              <p key={idx} className="text-[13px] text-red-700 leading-tight">• {err}</p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function InputSpecColumn({ title, cols, description }: { title: string, cols: string[], description: string }) {
  return (
    <div className="flex flex-col gap-3">
      <h4 className="text-[12px] font-bold text-brand-sidebar tracking-tight">{title}</h4>
      <p className="text-[11px] opacity-70 leading-relaxed text-brand-text-muted">{description}</p>
      <div className="flex flex-wrap gap-1.5 pt-2">
        {cols.map(c => (
          <span key={c} className="text-[10px] font-mono bg-brand-bg px-2 py-1 rounded-[4px] border border-brand-border uppercase tracking-tighter text-brand-text-main">
            {c}
          </span>
        ))}
      </div>
    </div>
  );
}

function DownloadTemplateButton() {
  const handleDownload = () => {
    const wb = XLSX.utils.book_new();

    const supplyData = [
      { id: 'SP-001', name: 'Plant North', address: 'Monterrey, NL, Mexico', lat: '', lng: '', capacity: 500000, operating_days: 310, holding_cost: 1.25, rent_cost: 1500000, maintenance_cost: 300000, overhead_cost: 500000, materials_cost: 200000 },
      { id: 'SP-002', name: 'Plant West', address: 'Guadalajara, JAL, Mexico', lat: '', lng: '', capacity: 300000, operating_days: 310, holding_cost: 1.10, rent_cost: 1000000, maintenance_cost: 250000, overhead_cost: 400000, materials_cost: 150000 }
    ];

    const storeData = [
      { id: 'STR-001', name: 'Retail Hub A', address: 'CDMX, Mexico', lat: '', lng: '', demand: 1200, lead_time: 2 },
      { id: 'STR-002', name: 'Retail Hub B', address: 'Queretaro, QRO, Mexico', lat: '', lng: '', demand: 850, lead_time: 1 }
    ];

    const candidateData = [
      { id: 'DC-001', name: 'Candidate Hub East', address: 'Puebla, PUE, Mexico', lat: '', lng: '', capex: 5000000, holding_cost: 2.10, inbound_lead_time: 2, rent_cost: 500000, maintenance_cost: 50000, overhead_cost: 100000, materials_cost: 50000 }
    ];

    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(supplyData), 'supply_points');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(storeData), 'stores');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(candidateData), 'candidates');

    XLSX.writeFile(wb, 'DistNet_Template.xlsx');
  };

  const handleDownloadDemo = () => {
    const wb = XLSX.utils.book_new();

    const supplyData = [
      { id: 'PLT-MEX-01', name: 'Mexico City East Plant', lat: 19.4326, lng: -99.0332, capacity: 600000, operating_days: 310, holding_cost: 1.15, rent_cost: 2200000, maintenance_cost: 400000, overhead_cost: 450000, materials_cost: 150000 },
      { id: 'PLT-MTY-01', name: 'Monterrey Northern Hub', lat: 25.6866, lng: -100.3161, capacity: 550000, operating_days: 310, holding_cost: 1.12, rent_cost: 1800000, maintenance_cost: 350000, overhead_cost: 400000, materials_cost: 250000 },
      { id: 'PLT-GDL-01', name: 'Zapotlanejo High-Cap Plant', lat: 20.6231, lng: -103.0658, capacity: 450000, operating_days: 310, holding_cost: 1.10, rent_cost: 1600000, maintenance_cost: 300000, overhead_cost: 350000, materials_cost: 150000 }
    ];

    const storeData = [];
    const seedClusters = [
      { name: 'CDMX Core', lat: 19.4326, lng: -99.1332, count: 40 },
      { name: 'GDL Metro', lat: 20.6597, lng: -103.3496, count: 20 },
      { name: 'MTY Industrial', lat: 25.6866, lng: -100.3161, count: 15 },
      { name: 'QRO Tech', lat: 20.5888, lng: -100.3899, count: 10 },
      { name: 'TIJ Border', lat: 32.5149, lng: -117.0382, count: 12 },
      { name: 'CUN Resort', lat: 21.1619, lng: -86.8515, count: 8 },
      { name: 'VER Port', lat: 19.1738, lng: -96.1342, count: 7 },
      { name: 'MID Southeast', lat: 20.9674, lng: -89.5926, count: 5 },
      { name: 'LEO Shoe-Cap', lat: 21.1227, lng: -101.6804, count: 8 }
    ];
    
    seedClusters.forEach((c, idx) => {
      for(let i=0; i<c.count; i++) {
        storeData.push({
          id: `STR-${idx}-${i}`,
          name: `${c.name} Store ${i+1}`,
          lat: c.lat + (Math.random() - 0.5) * 0.4,
          lng: c.lng + (Math.random() - 0.5) * 0.4,
          demand: 250 + Math.floor(Math.random() * 100),
          lead_time: 1
        });
      }
    });

    const candidateData = [
      { id: 'DC-MEX-HUB', name: 'CDMX Central Hub', lat: 19.4326, lng: -99.1332, capex: 0, holding_cost: 2.2, inbound_lead_time: 2, rent_cost: 900000, maintenance_cost: 200000, overhead_cost: 250000, materials_cost: 100000 },
      { id: 'DC-GDL-HUB', name: 'Guadalajara Regional', lat: 20.6767, lng: -103.3475, capex: 2500000, holding_cost: 2.1, inbound_lead_time: 3, rent_cost: 750000, maintenance_cost: 150000, overhead_cost: 180000, materials_cost: 70000 },
      { id: 'DC-MTY-HUB', name: 'Monterrey Logistics', lat: 25.7566, lng: -100.3561, capex: 0, holding_cost: 1.9, inbound_lead_time: 1, rent_cost: 650000, maintenance_cost: 120000, overhead_cost: 150000, materials_cost: 60000 },
      { id: 'DC-TIJ-HUB', name: 'Tijuana Border Hub', lat: 32.5149, lng: -117.0382, capex: 4000000, holding_cost: 2.3, inbound_lead_time: 4, rent_cost: 800000, maintenance_cost: 100000, overhead_cost: 200000, materials_cost: 100000 },
      { id: 'DC-MID-HUB', name: 'Merida Port Hub', lat: 20.9674, lng: -89.5926, capex: 3500000, holding_cost: 1.8, inbound_lead_time: 5, rent_cost: 550000, maintenance_cost: 80000, overhead_cost: 150000, materials_cost: 70000 }
    ];

    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(supplyData), 'supply_points');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(storeData), 'stores');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(candidateData), 'candidates');

    XLSX.writeFile(wb, 'DistNet_Mexico_Demo.xlsx');
  };

  return (
    <div className="flex flex-col gap-3">
      <button 
        onClick={handleDownload}
        className="flex items-center gap-2 text-[12px] font-bold text-brand-text-muted hover:text-brand-accent transition-colors"
      >
        <FileSpreadsheet size={16} />
        Blank Template
      </button>
      <button 
        onClick={handleDownloadDemo}
        className="flex items-center gap-2 text-[12px] font-bold text-brand-accent hover:underline decoration-2 underline-offset-4 transition-all"
      >
        <FileSpreadsheet size={16} className="text-brand-accent" />
        Mexico Retail Pilot (Demo Dataset)
      </button>
    </div>
  );
}

function StatusItem({ label, count, icon: Icon, color }: any) {
  return (
    <div className="flex items-center justify-between p-4 bg-white rounded-[12px] border border-brand-border hover:border-brand-accent/30 transition-colors shadow-sm">
      <div className="flex items-center gap-4">
        <div className={cn("p-2 rounded-[8px] bg-brand-bg border border-brand-border")}>
          <Icon size={18} className={color} />
        </div>
        <span className="text-[14px] font-semibold text-brand-text-main">{label}</span>
      </div>
      <span className="font-mono font-bold text-xl text-brand-text-main">{count}</span>
    </div>
  );
}
