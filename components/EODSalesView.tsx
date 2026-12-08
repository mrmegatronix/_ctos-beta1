import React, { useState } from 'react';
import { StockItem, EODSalesData } from '../types';
import { generateId } from '../utils';
import { RiCalendarLine, RiCheckLine, RiAddLine, RiErrorWarningLine, RiDeleteBinLine } from '@remixicon/react';
import { db } from '../services/database';

interface EODSalesViewProps {
  stockItems: StockItem[];
  onSalesSubmitted: (data: EODSalesData) => void;
}

const EODSalesView: React.FC<EODSalesViewProps> = ({ stockItems, onSalesSubmitted }) => {
  const [date, setDate] = useState<string>(new Date().toISOString().substring(0, 10));
  const [salesLines, setSalesLines] = useState<{ stockId: string; quantity: number }[]>([
      { stockId: '', quantity: 0 }
  ]);

  const handleAddLine = () => {
      setSalesLines([...salesLines, { stockId: '', quantity: 0 }]);
  };

  const handleRemoveLine = (index: number) => {
      const newLines = [...salesLines];
      newLines.splice(index, 1);
      setSalesLines(newLines);
  };

  const handleLineChange = (index: number, field: 'stockId' | 'quantity', value: any) => {
      const newLines = [...salesLines];
      newLines[index] = { ...newLines[index], [field]: value };
      setSalesLines(newLines);
  };

  const handleSubmit = () => {
      // Filter out empty lines
      const validLines = salesLines.filter(line => line.stockId && line.quantity > 0);
      if (validLines.length === 0) return;

      const salesData: EODSalesData = {
          id: generateId(),
          date: new Date(date),
          staffId: 'admin',
          itemsSold: validLines
      };

      onSalesSubmitted(salesData);
      
      // Reset
      setSalesLines([{ stockId: '', quantity: 0 }]);
      alert('EOD Sales Data Submitted successfully. Stock quantities have been updated.');
  };

  return (
    <div className="flex-1 p-8 overflow-auto custom-scrollbar bg-background text-foreground">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-foreground">End of Day Sales Entry</h2>
        <p className="text-muted-foreground mt-2">Enter items sold today to automatically decrement stock quantities.</p>
      </div>

      <div className="bg-card text-card-foreground backdrop-blur-xl border border-border rounded-xl shadow-lg p-6 max-w-4xl">
        
        <div className="flex items-center space-x-4 mb-6 pb-6 border-b border-border">
            <div className="flex-1">
                <label className="block text-sm font-medium text-foreground mb-1">Sales Date</label>
                <div className="relative">
                    <RiCalendarLine className="w-5 h-5 absolute left-3 top-2.5 text-muted-foreground" />
                    <input 
                        type="date"
                        className="pl-10 pr-4 py-2 bg-background text-foreground border border-border rounded-lg text-sm outline-none focus:border-primary w-full md:w-64"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                    />
                </div>
            </div>
            <div className="flex items-center text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 px-4 py-2 rounded-lg mt-5 border border-amber-500/20">
                <RiErrorWarningLine className="w-5 h-5 mr-2 shrink-0" />
                <span className="text-sm font-medium">Quantities entered here will be directly subtracted from inventory counts.</span>
            </div>
        </div>

        <div className="space-y-4 mb-6">
            <div className="flex text-sm font-semibold text-muted-foreground px-2 uppercase tracking-wider">
                <div className="flex-[3]">Product</div>
                <div className="flex-1">Quantity Sold</div>
                <div className="w-10"></div>
            </div>
            
            {salesLines.map((line, idx) => (
                <div key={idx} className="flex space-x-4 items-center">
                    <div className="flex-[3]">
                        <select 
                            className="w-full px-3 py-2 bg-background text-foreground border border-border rounded-lg text-sm outline-none focus:border-primary"
                            value={line.stockId}
                            onChange={(e) => handleLineChange(idx, 'stockId', e.target.value)}
                        >
                            <option value="">Select a product...</option>
                            {stockItems.map(item => (
                                <option key={item.id} value={item.id}>
                                    {item.name} ({item.unit}) - Current Stock: {item.quantity}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="flex-1">
                        <input 
                            type="number"
                            min="1"
                            placeholder="Qty"
                            className="w-full px-3 py-2 bg-background text-foreground border border-border rounded-lg text-sm outline-none focus:border-primary"
                            value={line.quantity || ''}
                            onChange={(e) => handleLineChange(idx, 'quantity', parseInt(e.target.value) || 0)}
                        />
                    </div>
                    <div className="w-10 flex justify-center">
                        <button 
                            onClick={() => handleRemoveLine(idx)}
                            disabled={salesLines.length === 1}
                            className="p-2 text-muted-foreground hover:text-destructive disabled:opacity-50 transition-colors"
                        >
                            <RiDeleteBinLine className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            ))}
        </div>

        <div className="flex justify-between items-center pt-4 border-t border-border">
            <button 
                onClick={handleAddLine}
                className="flex items-center px-4 py-2 text-primary bg-primary/10 rounded-lg hover:bg-primary/20 transition-colors text-sm font-medium"
            >
                <RiAddLine className="w-4 h-4 mr-2" /> Add Another Line
            </button>
            
            <button 
                onClick={handleSubmit}
                className="flex items-center px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors shadow-md font-medium"
            >
                <RiCheckLine className="w-4 h-4 mr-2" /> Process Sales & Update Stock
            </button>
        </div>
      </div>
    </div>
  );
};

export default EODSalesView;
