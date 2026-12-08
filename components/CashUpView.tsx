import React, { useState, useEffect } from 'react';
import { RiCalculatorLine, RiSaveLine } from '@remixicon/react';
import { DetailedCashUpRecord, Denominations, DenominationCounts, TillReconciliation, SafeCounts, CashUpRecord, BudgetTracker } from '../types';
import { db } from '../services/database';
import { generateId } from '../utils';

const INITIAL_DENOMINATIONS: DenominationCounts = {
  '100': 0, '50': 0, '20': 0, '10': 0, '5': 0, '2': 0, '1': 0, '0.5': 0, '0.2': 0, '0.1': 0
};

const DENOM_VALUES: { [key in Denominations]: number } = {
  '100': 100, '50': 50, '20': 20, '10': 10, '5': 5, '2': 2, '1': 1, '0.5': 0.5, '0.2': 0.2, '0.1': 0.1
};

const DENOM_KEYS: Denominations[] = ['100', '50', '20', '10', '5', '2', '1', '0.5', '0.2', '0.1'];

const DEFAULT_RECORD: DetailedCashUpRecord = {
  id: '',
  date: new Date().toISOString().split('T')[0],
  tills: {
    fb1: { expectedFloat: 500, counts: { open: { ...INITIAL_DENOMINATIONS }, close: { ...INITIAL_DENOMINATIONS } } },
    fb2: { expectedFloat: 700, counts: { open: { ...INITIAL_DENOMINATIONS }, close: { ...INITIAL_DENOMINATIONS } } },
    fb3: { expectedFloat: 300, counts: { open: { ...INITIAL_DENOMINATIONS }, close: { ...INITIAL_DENOMINATIONS } } },
    gaming: { expectedFloat: 5000, counts: { open: { ...INITIAL_DENOMINATIONS }, close: { ...INITIAL_DENOMINATIONS } } },
    tab: { expectedFloat: 1000, counts: { open: { ...INITIAL_DENOMINATIONS }, close: { ...INITIAL_DENOMINATIONS } } },
    crt: { expectedFloat: 40000, counts: { open: { ...INITIAL_DENOMINATIONS }, close: { ...INITIAL_DENOMINATIONS } } },
  },
  safes: {
    officeOpen: { counts: { denominations: { ...INITIAL_DENOMINATIONS }, looseNotes: 0, looseCoins: 0, pettyCash: 0, hoppers: 0, gamingTill: 0, banking: 0 }, float: 2000, expectedTotal: 2500 },
    gaming: { counts: { denominations: { ...INITIAL_DENOMINATIONS }, looseNotes: 0, looseCoins: 0, pettyCash: 0, hoppers: 0, gamingTill: 0, banking: 0 }, float: 0, expectedTotal: 50000 },
    tabOffice: { counts: { denominations: { ...INITIAL_DENOMINATIONS }, looseNotes: 0, looseCoins: 0, pettyCash: 0, hoppers: 0, gamingTill: 0, banking: 0 }, float: 0, expectedTotal: 3000 },
  },
  notes: {
    day: '',
    night: ''
  }
};

const CashUpView: React.FC = () => {
  const [record, setRecord] = useState<DetailedCashUpRecord>(DEFAULT_RECORD);

  const handleTillChange = (tillKey: keyof DetailedCashUpRecord['tills'], type: 'open' | 'close', denom: Denominations, value: string) => {
    const num = parseInt(value) || 0;
    setRecord(prev => ({
      ...prev,
      tills: {
        ...prev.tills,
        [tillKey]: {
          ...prev.tills[tillKey],
          counts: {
            ...prev.tills[tillKey].counts,
            [type]: {
              ...prev.tills[tillKey].counts[type],
              [denom]: num
            }
          }
        }
      }
    }));
  };

  const handleSafeChange = (safeKey: keyof DetailedCashUpRecord['safes'], field: keyof SafeCounts | string, value: string, denom?: Denominations) => {
    const num = parseFloat(value) || 0;
    setRecord(prev => {
      const updatedSafe = { ...prev.safes[safeKey] };
      if (denom) {
        updatedSafe.counts.denominations = { ...updatedSafe.counts.denominations, [denom]: num };
      } else {
        (updatedSafe.counts as any)[field] = num;
      }
      return {
        ...prev,
        safes: { ...prev.safes, [safeKey]: updatedSafe }
      };
    });
  };

  const calculateTillTotal = (till: TillReconciliation, type: 'open' | 'close') => {
    return DENOM_KEYS.reduce((acc, key) => acc + (till.counts[type][key] * DENOM_VALUES[key]), 0);
  };

  const calculateSafeTotal = (safe: { counts: SafeCounts }) => {
    const denomTotal = DENOM_KEYS.reduce((acc, key) => acc + (safe.counts.denominations[key] * DENOM_VALUES[key]), 0);
    const { looseNotes, looseCoins, pettyCash, hoppers = 0, gamingTill = 0, banking = 0 } = safe.counts;
    return denomTotal + looseNotes + looseCoins + pettyCash + hoppers + gamingTill + banking;
  };

  const formatMoney = (val: number) => `$${val.toFixed(2)}`;

  const renderTillTable = (title: string, tillKey: keyof DetailedCashUpRecord['tills']) => {
    const till = record.tills[tillKey];
    const totalOpen = calculateTillTotal(till, 'open');
    const totalClose = calculateTillTotal(till, 'close');
    const varOpen = totalOpen - till.expectedFloat;
    const varClose = totalClose - (tillKey === 'crt' ? -till.expectedFloat : till.expectedFloat); // special case CRT template has float at +40,000 for close?

    return (
      <div className="bg-card text-card-foreground backdrop-blur-xl overflow-hidden rounded-xl border border-border shadow-lg flex-1 min-w-[320px]">
        <div className="bg-muted/80 px-4 py-2 border-b border-border text-center font-bold text-foreground">{title}</div>
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-muted-foreground">
            <tr>
              <th className="px-2 py-1 text-left w-1/4">Denomination</th>
              <th className="px-2 py-1 text-center" colSpan={2}>OPEN</th>
              <th className="px-2 py-1 text-center" colSpan={2}>CLOSE</th>
            </tr>
            <tr className="text-xs bg-muted/30">
              <th className="px-2 py-1 text-left"></th>
              <th className="px-2 py-1 text-center">Count</th>
              <th className="px-2 py-1 text-right">$value</th>
              <th className="px-2 py-1 text-center">Count</th>
              <th className="px-2 py-1 text-right">$value</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/50">
            {DENOM_KEYS.map(d => (
              <tr key={d} className="hover:bg-muted/30">
                <td className="px-2 py-1 font-mono text-muted-foreground">${d}</td>
                <td className="px-1 py-1">
                  <input type="number" min="0" className="w-full bg-background/60 border border-border rounded px-2 py-1 text-center text-foreground focus:outline-none focus:border-primary" 
                    value={till.counts.open[d] || ''} onChange={e => handleTillChange(tillKey, 'open', d, e.target.value)} />
                </td>
                <td className="px-2 py-1 text-right text-foreground font-mono">{formatMoney(till.counts.open[d] * DENOM_VALUES[d])}</td>
                <td className="px-1 py-1">
                  <input type="number" min="0" className="w-full bg-background/60 border border-border rounded px-2 py-1 text-center text-foreground focus:outline-none focus:border-primary" 
                    value={till.counts.close[d] || ''} onChange={e => handleTillChange(tillKey, 'close', d, e.target.value)} />
                </td>
                <td className="px-2 py-1 text-right text-foreground font-mono">{formatMoney(till.counts.close[d] * DENOM_VALUES[d])}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-muted/60 font-bold border-t-2 border-border">
            <tr>
              <td className="px-2 py-2 text-foreground">TOTAL</td>
              <td colSpan={2} className="px-2 py-2 text-right text-emerald-400 font-mono">{formatMoney(totalOpen)}</td>
              <td colSpan={2} className="px-2 py-2 text-right text-emerald-400 font-mono">{formatMoney(totalClose)}</td>
            </tr>
            <tr className="bg-muted/80">
              <td className="px-2 py-2 text-muted-foreground">+/-</td>
              <td colSpan={2} className={`px-2 py-2 text-right font-mono ${varOpen < 0 ? 'text-rose-400' : 'text-foreground'}`}>{formatMoney(varOpen)}</td>
              <td colSpan={2} className={`px-2 py-2 text-right font-mono ${varClose < 0 ? 'text-rose-400' : 'text-foreground'}`}>{formatMoney(varClose)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    );
  };

  const renderSafeTable = (title: string, safeKey: keyof DetailedCashUpRecord['safes'], hideLeftCol?: boolean) => {
    const safe = record.safes[safeKey];
    const total = calculateSafeTotal(safe);
    const variance = total - safe.expectedTotal;
    
    // the layout from the template is a bit weird, it has denominations on the right side and loose notes on the left for Office Open.
    // We will standardise it into a vertical list.

    return (
      <div className="bg-card text-card-foreground backdrop-blur-xl overflow-hidden rounded-xl border border-border shadow-lg flex-1 min-w-[320px]">
        <div className="bg-muted/80 px-4 py-2 border-b border-border text-center font-bold text-foreground">{title}</div>
        <div className="p-4 flex flex-col md:flex-row gap-4">
            
            {/* Left Col - Extras */}
            <div className="flex-1 space-y-2">
                <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Loose notes</span>
                    <input type="number" className="w-24 bg-background/60 border border-border rounded px-2 py-1 text-right text-foreground focus:outline-none focus:border-primary" 
                           value={safe.counts.looseNotes || ''} onChange={e => handleSafeChange(safeKey, 'looseNotes', e.target.value)} />
                </div>
                <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Loose Coins</span>
                    <input type="number" className="w-24 bg-background/60 border border-border rounded px-2 py-1 text-right text-foreground focus:outline-none focus:border-primary" 
                           value={safe.counts.looseCoins || ''} onChange={e => handleSafeChange(safeKey, 'looseCoins', e.target.value)} />
                </div>
                <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Petty Cash/Sub</span>
                    <input type="number" className="w-24 bg-background/60 border border-border rounded px-2 py-1 text-right text-foreground focus:outline-none focus:border-primary" 
                           value={safe.counts.pettyCash || ''} onChange={e => handleSafeChange(safeKey, 'pettyCash', e.target.value)} />
                </div>

                {safeKey === 'gaming' && (
                    <>
                        <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">CRT</span>
                            <input type="number" className="w-24 bg-background/60 border border-border rounded px-2 py-1 text-right text-foreground focus:outline-none focus:border-primary" />
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Hoppers</span>
                            <input type="number" className="w-24 bg-background/60 border border-border rounded px-2 py-1 text-right text-foreground focus:outline-none focus:border-primary" 
                                value={safe.counts.hoppers || ''} onChange={e => handleSafeChange(safeKey, 'hoppers', e.target.value)} />
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Gaming Till</span>
                            <input type="number" className="w-24 bg-background/60 border border-border rounded px-2 py-1 text-right text-foreground focus:outline-none focus:border-primary" 
                                value={safe.counts.gamingTill || ''} onChange={e => handleSafeChange(safeKey, 'gamingTill', e.target.value)} />
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Banking</span>
                            <input type="number" className="w-24 bg-background/60 border border-border rounded px-2 py-1 text-right text-foreground focus:outline-none focus:border-primary" 
                                value={safe.counts.banking || ''} onChange={e => handleSafeChange(safeKey, 'banking', e.target.value)} />
                        </div>
                    </>
                )}
                
                <div className="pt-4 mt-4 border-t border-border">
                    <div className="flex justify-between items-center font-bold">
                        <span className="text-foreground">Total</span>
                        <span className="text-emerald-400 font-mono">{formatMoney(total)}</span>
                    </div>
                    <div className="flex justify-between items-center mt-2">
                        <span className="text-muted-foreground">Variance</span>
                        <span className={`font-mono font-bold ${variance < 0 ? 'text-rose-500 bg-rose-500/10 px-2 py-1 rounded' : 'text-foreground'}`}>
                            {formatMoney(variance)}
                        </span>
                    </div>
                </div>
            </div>

            {/* Right Col - Denoms (Only top 6 for safes usually, but we'll show all to be safe, filter > $2 in template) */}
            <div className="flex-1 space-y-1 border-l border-border pl-4">
                {['100', '50', '20', '10', '5', '2', '1', '0.5', '0.2', '0.1'].filter(d => safeKey === 'officeOpen' ? true : parseFloat(d) >= 5).map(d => (
                    <div key={d} className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground font-mono">${d}</span>
                        <input type="number" className="w-20 bg-background/60 border border-border rounded px-2 py-1 text-center text-foreground focus:outline-none focus:border-primary" 
                            value={safe.counts.denominations[d as Denominations] || ''} onChange={e => handleSafeChange(safeKey, 'denominations', e.target.value, d as Denominations)} />
                    </div>
                ))}
            </div>

        </div>
      </div>
    );
  };

  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const recordId = record.id || `cashup-${record.date}`;
      const toSave = { ...record, id: recordId };
      await db.saveDetailedCashup(toSave);

      // Compute takings per department
      const fb1Takings = Math.max(0, calculateTillTotal(record.tills.fb1.counts.close) - (calculateTillTotal(record.tills.fb1.counts.open) || record.tills.fb1.expectedFloat));
      const fb2Takings = Math.max(0, calculateTillTotal(record.tills.fb2.counts.close) - (calculateTillTotal(record.tills.fb2.counts.open) || record.tills.fb2.expectedFloat));
      const fb3Takings = Math.max(0, calculateTillTotal(record.tills.fb3.counts.close) - (calculateTillTotal(record.tills.fb3.counts.open) || record.tills.fb3.expectedFloat));
      const fbTotal = fb1Takings + fb2Takings + fb3Takings;

      const gamingTakings = Math.max(0, calculateTillTotal(record.tills.gaming.counts.close) - (calculateTillTotal(record.tills.gaming.counts.open) || record.tills.gaming.expectedFloat));
      const tabTakings = Math.max(0, calculateTillTotal(record.tills.tab.counts.close) - (calculateTillTotal(record.tills.tab.counts.open) || record.tills.tab.expectedFloat));
      const totalRevenue = fbTotal + gamingTakings + tabTakings;

      // Auto-post to Finance CashUpRecord
      const financeRecord: CashUpRecord = {
        id: `cashup-${record.date}`,
        date: new Date(record.date),
        staffId: 'admin',
        expectedCash: totalRevenue,
        actualCash: totalRevenue,
        variance: 0,
        breakdown: {
          fb: fbTotal,
          gaming: gamingTakings,
          tab: tabTakings
        },
        status: 'Approved'
      };
      await db.saveFinance(financeRecord);

      // Auto-update BudgetTracker actual revenue for period
      const period = record.date.substring(0, 7);
      const budgets = await db.getBudgets();
      const currentBudget = budgets.find(b => b.period === period);
      if (currentBudget) {
        await db.saveBudget({
          ...currentBudget,
          actualRevenue: (currentBudget.actualRevenue || 0) + totalRevenue
        });
      }

      alert(`Cashup reconciled successfully!\nActual Revenue: $${totalRevenue.toFixed(2)} posted to Finance and Budgeting.`);
    } catch (e: any) {
      console.error("Save cashup failed:", e);
      alert(`Failed to save cashup: ${e.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
       <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
           <h3 className="text-xl font-bold text-foreground flex items-center">
              <RiCalculatorLine className="w-6 h-6 mr-3 text-primary" /> End of Day Cash Up
           </h3>
           <div className="flex space-x-4 items-center">
               <span className="text-muted-foreground">Date:</span>
               <input type="date" className="bg-card border border-border rounded-lg px-4 py-2 text-foreground outline-none focus:border-primary" 
                      value={record.date} onChange={e => setRecord({...record, date: e.target.value})} />
               <button 
                  onClick={handleSave} 
                  disabled={isSaving}
                  className="bg-primary text-primary-foreground px-6 py-2 rounded-lg font-bold hover:bg-primary/90 disabled:opacity-50 shadow-lg transition-all flex items-center"
               >
                   <RiSaveLine className="w-4 h-4 mr-2" /> {isSaving ? 'Reconciling...' : 'Save & Reconcile'}
               </button>
           </div>
       </div>

       {/* TILLS */}
       <div className="space-y-4">
           <h4 className="text-lg font-semibold text-foreground border-b border-border pb-2">1. Tills (F&B / Gaming / TAB)</h4>
           
           <div className="flex flex-wrap gap-4">
               {renderTillTable("F&B Till 1", "fb1")}
               {renderTillTable("F&B Till 2", "fb2")}
               {renderTillTable("F&B Till 3", "fb3")}
           </div>
           
           <div className="flex flex-wrap gap-4 mt-4">
               {renderTillTable("Gaming Till", "gaming")}
               {renderTillTable("TAB", "tab")}
               {renderTillTable("CRT / Ticket Machine", "crt")}
           </div>
       </div>

       {/* SAFES */}
       <div className="space-y-4 mt-8">
           <h4 className="text-lg font-semibold text-foreground border-b border-border pb-2">2. Safes</h4>
           <div className="flex flex-wrap gap-4">
               {renderSafeTable("SAFE COUNT Office - OPEN", "officeOpen")}
               {renderSafeTable("GAMING SAFE", "gaming")}
               {renderSafeTable("TAB OFFICE SAFE", "tabOffice")}
           </div>
       </div>

       {/* NOTES */}
       <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
           <div className="bg-card text-card-foreground backdrop-blur-xl rounded-xl p-6 border border-border shadow-lg">
               <label className="block text-sm font-bold text-foreground mb-2">DAY NOTES:</label>
               <textarea rows={4} className="w-full bg-background/60 border border-border rounded-lg p-3 text-foreground outline-none focus:border-primary" 
                         value={record.notes.day} onChange={e => setRecord({...record, notes: {...record.notes, day: e.target.value}})}></textarea>
           </div>
           <div className="bg-card text-card-foreground backdrop-blur-xl rounded-xl p-6 border border-border shadow-lg">
               <label className="block text-sm font-bold text-foreground mb-2">NIGHT NOTES:</label>
               <textarea rows={4} className="w-full bg-background/60 border border-border rounded-lg p-3 text-foreground outline-none focus:border-primary" 
                         value={record.notes.night} onChange={e => setRecord({...record, notes: {...record.notes, night: e.target.value}})}></textarea>
           </div>
       </div>

    </div>
  );
};

export default CashUpView;
