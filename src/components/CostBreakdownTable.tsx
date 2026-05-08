import React from 'react';
import { SupplyPoint, DCCandidate } from '../types';

interface CostBreakdownTableProps {
  items: (SupplyPoint | DCCandidate)[];
  title: string;
  onUpdate: (id: string, field: string, value: number) => void;
}

export function CostBreakdownTable({ items, title, onUpdate }: CostBreakdownTableProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h3 className="text-brand-sidebar font-bold text-[14px] uppercase tracking-widest">{title} - Fixed Cost Breakdown</h3>
        <span className="text-[10px] text-brand-text-muted bg-brand-bg px-3 py-1 rounded-full uppercase font-mono">Editable Fields</span>
      </div>
      <div className="overflow-x-auto rounded-lg border border-brand-sidebar/10 shadow-sm bg-white">
        <table className="w-full text-left text-[13px] border-collapse">
          <thead className="bg-brand-sidebar text-white uppercase tracking-wider text-[11px]">
            <tr>
              <th className="px-4 py-4 font-semibold w-[25%]">Location</th>
              <th className="px-4 py-4 font-semibold text-right">Rent/Own ($)</th>
              <th className="px-4 py-4 font-semibold text-right">Maintenance ($)</th>
              <th className="px-4 py-4 font-semibold text-right">Overhead ($)</th>
              <th className="px-4 py-4 font-semibold text-right">Materials ($)</th>
              <th className="px-4 py-4 font-semibold text-right bg-brand-accent/20">Total Fixed ($)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-sidebar/5">
            {items.map((item) => {
              const total = (('fixedCost' in item ? item.fixedCost : item.fixedOpex) || 0);
              return (
                <tr key={item.id} className="hover:bg-brand-accent/5 transition-colors group">
                  <td className="px-4 py-3 align-middle">
                    <div className="flex flex-col">
                      <span className="font-bold text-brand-sidebar">{item.id}</span>
                      <span className="text-[11px] text-brand-text-muted truncate max-w-[150px]">{item.name}</span>
                    </div>
                  </td>
                  <td className="px-2 py-2">
                    <input 
                      type="number"
                      value={item.rentCost || 0}
                      onChange={(e) => onUpdate(item.id, 'rentCost', Number(e.target.value))}
                      className="w-full bg-transparent border-b border-transparent focus:border-brand-accent px-2 py-1 text-right focus:outline-none transition-all group-hover:bg-brand-accent/5 rounded"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input 
                      type="number"
                      value={item.maintenanceCost || 0}
                      onChange={(e) => onUpdate(item.id, 'maintenanceCost', Number(e.target.value))}
                      className="w-full bg-transparent border-b border-transparent focus:border-brand-accent px-2 py-1 text-right focus:outline-none transition-all group-hover:bg-brand-accent/5 rounded"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input 
                      type="number"
                      value={item.overheadCost || 0}
                      onChange={(e) => onUpdate(item.id, 'overheadCost', Number(e.target.value))}
                      className="w-full bg-transparent border-b border-transparent focus:border-brand-accent px-2 py-1 text-right focus:outline-none transition-all group-hover:bg-brand-accent/5 rounded"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input 
                      type="number"
                      value={item.materialsCost || 0}
                      onChange={(e) => onUpdate(item.id, 'materialsCost', Number(e.target.value))}
                      className="w-full bg-transparent border-b border-transparent focus:border-brand-accent px-2 py-1 text-right focus:outline-none transition-all group-hover:bg-brand-accent/5 rounded"
                    />
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-brand-sidebar bg-brand-accent/5 align-middle">
                    ${total.toLocaleString()}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
