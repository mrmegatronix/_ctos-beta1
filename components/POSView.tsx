import React, { useState, useMemo } from 'react';
import { POS_MENU, POSMenuItem } from '../posData';
import { RiShoppingCartLine, RiAddLine, RiSubtractLine, RiDeleteBinLine, RiSearchLine, RiBankCardLine, RiPriceTag3Line, RiForbidLine, RiSendPlaneLine } from '@remixicon/react';

interface OrderLine {
  id: string;
  item: POSMenuItem;
  quantity: number;
}

const POSView: React.FC = () => {
  const [orderLines, setOrderLines] = useState<OrderLine[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // Group menu by categories
  const categories = useMemo(() => {
    const cats = new Set<string>();
    POS_MENU.forEach(item => cats.add(item.category));
    return Array.from(cats).sort();
  }, []);

  const filteredItems = useMemo(() => {
    let items = POS_MENU;
    if (selectedCategory) {
      items = items.filter(item => item.category === selectedCategory);
    }
    if (searchQuery) {
      const lowerQ = searchQuery.toLowerCase();
      items = items.filter(item => item.name.toLowerCase().includes(lowerQ));
    }
    return items;
  }, [searchQuery, selectedCategory]);

  const addToOrder = (item: POSMenuItem) => {
    setOrderLines(prev => {
      const existing = prev.find(line => line.item.id === item.id);
      if (existing) {
        return prev.map(line =>
          line.item.id === item.id ? { ...line, quantity: line.quantity + 1 } : line
        );
      }
      return [...prev, { id: crypto.randomUUID(), item, quantity: 1 }];
    });
  };

  const updateQuantity = (lineId: string, delta: number) => {
    setOrderLines(prev => prev.map(line => {
      if (line.id === lineId) {
        const newQuantity = line.quantity + delta;
        return newQuantity > 0 ? { ...line, quantity: newQuantity } : line;
      }
      return line;
    }));
  };

  const removeLine = (lineId: string) => {
    setOrderLines(prev => prev.filter(line => line.id !== lineId));
  };

  const clearOrder = () => {
    setOrderLines([]);
  };

  const subtotal = orderLines.reduce((sum, line) => sum + (line.item.price * line.quantity), 0);
  const tax = subtotal * 0.15; // 15% GST assumed
  const total = subtotal + tax;

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden relative">
      {/* Background Glow */}
      <div className="absolute top-0 left-0 w-full h-full bg-primary/10 blur-[120px] pointer-events-none"></div>

      {/* Left Pane - Order */}
      <div className="w-1/3 flex flex-col bg-card backdrop-blur-xl border-r border-border relative z-10 shadow-2xl">
        <div className="p-6 bg-muted/40 border-b border-border backdrop-blur-md">
          <h2 className="text-2xl font-bold text-foreground flex items-center">
            <RiShoppingCartLine className="mr-3 h-6 w-6 text-emerald-400" /> Current Order
          </h2>
        </div>
        
        <div className="flex-1 overflow-y-auto p-6 space-y-3 custom-scrollbar">
          {orderLines.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
              <RiShoppingCartLine className="h-16 w-16 mb-4 opacity-20" />
              <p className="font-medium tracking-wide">No items in order</p>
            </div>
          ) : (
            orderLines.map(line => (
              <div key={line.id} className="flex justify-between items-center bg-muted/40 hover:bg-muted/70 p-4 rounded-xl transition-all border border-border">
                <div className="flex-1">
                  <h3 className="font-semibold text-foreground truncate">{line.item.name}</h3>
                  <p className="text-sm text-emerald-400/80">${line.item.price.toFixed(2)} <span className="text-muted-foreground text-xs ml-1">each</span></p>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="flex items-center bg-background/60 rounded-lg p-1 border border-border">
                    <button onClick={() => updateQuantity(line.id, -1)} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-md transition-all active:scale-95">
                      <RiSubtractLine className="h-4 w-4" />
                    </button>
                    <span className="w-8 text-center font-mono font-medium">{line.quantity}</span>
                    <button onClick={() => updateQuantity(line.id, 1)} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-md transition-all active:scale-95">
                      <RiAddLine className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="w-20 text-right font-mono font-bold text-foreground tracking-wider">
                    ${(line.item.price * line.quantity).toFixed(2)}
                  </div>
                  <button onClick={() => removeLine(line.id)} className="p-2 text-rose-400 hover:text-rose-300 hover:bg-rose-500/20 rounded-lg transition-all active:scale-95">
                    <RiDeleteBinLine className="h-5 w-5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-6 bg-card/90 backdrop-blur-xl border-t border-border space-y-4">
          <div className="flex justify-between text-muted-foreground font-medium tracking-wide">
            <span>Subtotal</span>
            <span className="font-mono text-foreground">${subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-muted-foreground font-medium tracking-wide">
            <span>Tax (15%)</span>
            <span className="font-mono text-foreground">${tax.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-3xl font-bold text-foreground pt-4 border-t border-border">
            <span>Total</span>
            <span className="font-mono text-emerald-400">${total.toFixed(2)}</span>
          </div>
          
          <div className="grid grid-cols-4 gap-3 pt-6">
            <button onClick={clearOrder} className="col-span-1 py-4 bg-muted hover:bg-rose-600 border border-border hover:border-transparent rounded-xl font-bold flex flex-col items-center justify-center transition-all hover:scale-[1.02] active:scale-95 group">
              <RiForbidLine className="h-6 w-6 mb-2 text-rose-400 group-hover:text-white transition-colors" />
              <span className="text-sm tracking-wider group-hover:text-white">VOID</span>
            </button>
            <button className="col-span-1 py-4 bg-muted hover:bg-amber-500 border border-border hover:border-transparent rounded-xl font-bold flex flex-col items-center justify-center transition-all hover:scale-[1.02] active:scale-95 group">
              <RiPriceTag3Line className="h-6 w-6 mb-2 text-amber-400 group-hover:text-white transition-colors" />
              <span className="text-sm tracking-wider group-hover:text-white">DISC</span>
            </button>
            <button className="col-span-1 py-4 bg-muted hover:bg-primary border border-border hover:border-transparent rounded-xl font-bold flex flex-col items-center justify-center transition-all hover:scale-[1.02] active:scale-95 group">
              <RiSendPlaneLine className="h-6 w-6 mb-2 text-primary group-hover:text-primary-foreground transition-colors" />
              <span className="text-sm tracking-wider group-hover:text-primary-foreground">SEND</span>
            </button>
            <button className="col-span-1 py-4 bg-gradient-to-br from-emerald-500 to-emerald-700 hover:from-emerald-400 hover:to-emerald-600 shadow-lg shadow-emerald-500/20 border border-emerald-400/30 rounded-xl font-bold flex flex-col items-center justify-center transition-all hover:scale-[1.02] active:scale-95">
              <RiBankCardLine className="h-6 w-6 mb-2 text-white" />
              <span className="text-sm tracking-wider text-white">PAY</span>
            </button>
          </div>
        </div>
      </div>

      {/* Right Pane - Items & Categories */}
      <div className="w-2/3 flex flex-col relative z-10">
        {/* Top Bar - Search & Info */}
        <div className="p-6 bg-card/60 backdrop-blur-md border-b border-border flex justify-between items-center">
          <div className="relative w-1/2">
            <RiSearchLine className="absolute left-4 top-1/2 transform -translate-y-1/2 text-muted-foreground h-5 w-5" />
            <input
              type="text"
              placeholder="Search items..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-background border border-border rounded-xl pl-12 pr-4 py-3 text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all shadow-inner placeholder-muted-foreground"
            />
          </div>
          <div className="flex space-x-3">
            <button onClick={() => setSelectedCategory(null)} className={`px-6 py-3 rounded-xl font-bold tracking-wide transition-all ${!selectedCategory ? 'bg-primary text-primary-foreground shadow-lg' : 'bg-muted border border-border text-muted-foreground hover:bg-muted/80 hover:text-foreground'}`}>
              All Items
            </button>
          </div>
        </div>

        {/* Categories Bar */}
        <div className="p-4 bg-card/40 backdrop-blur-sm border-b border-border overflow-x-auto whitespace-nowrap custom-scrollbar">
          <div className="flex space-x-3 px-2">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-5 py-3 rounded-xl font-bold tracking-wide min-w-[130px] transition-all hover:scale-[1.02] active:scale-95 ${
                  selectedCategory === cat 
                    ? 'bg-primary text-primary-foreground shadow-lg border border-primary/50' 
                    : 'bg-muted/50 text-muted-foreground hover:bg-muted border border-border hover:text-foreground'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Product Grid */}
        <div className="flex-1 p-6 overflow-y-auto bg-transparent custom-scrollbar">
          <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {filteredItems.map(item => (
              <button
                key={item.id}
                onClick={() => addToOrder(item)}
                className="group bg-card hover:bg-muted/80 backdrop-blur-md border border-border hover:border-primary/50 rounded-2xl p-4 h-32 flex flex-col justify-between items-start text-left transition-all hover:-translate-y-1 hover:shadow-xl active:scale-95"
              >
                <span className="font-bold text-sm text-card-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors">{item.name}</span>
                <div className="w-full flex justify-between items-end mt-2">
                  <span className="text-xs font-medium text-muted-foreground truncate max-w-[50%] uppercase tracking-wider">{item.category}</span>
                  <span className="font-mono font-bold text-emerald-400 bg-emerald-400/10 px-2 py-1 rounded-md border border-emerald-400/20">${item.price.toFixed(2)}</span>
                </div>
              </button>
            ))}
          </div>
          {filteredItems.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground space-y-4">
              <div className="p-6 bg-card rounded-full border border-border">
                  <RiSearchLine className="h-12 w-12 text-muted-foreground" />
              </div>
              <p className="text-xl font-medium tracking-wide">No items found</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default POSView;
