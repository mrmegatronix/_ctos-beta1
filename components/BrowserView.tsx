import React, { useState } from 'react';
import { RiArrowLeftLine, RiArrowRightLine, RiRefreshLine, RiGlobalLine, RiShieldCheckLine } from '@remixicon/react';

const BrowserView: React.FC = () => {
  const [currentUrl, setCurrentUrl] = useState<string>('https://google.com/search?q=hospitality+news');
  const [inputUrl, setInputUrl] = useState<string>('https://google.com/search?q=hospitality+news');
  const [isLoading, setIsLoading] = useState(true);

  const handleNavigate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputUrl.trim()) return;
    
    setIsLoading(true);
    let url = inputUrl.trim();
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
        url = 'https://' + url;
    }
    setCurrentUrl(url);
    setInputUrl(url);
  };

  const handleRefresh = () => {
    setIsLoading(true);
    const u = currentUrl;
    setCurrentUrl('');
    setTimeout(() => setCurrentUrl(u), 50);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-background text-foreground overflow-hidden relative">
      {/* Background Glow */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/10 blur-[100px] rounded-full mix-blend-screen z-0 pointer-events-none"></div>

      {/* Browser Toolbar */}
      <div className="relative z-10 bg-card/80 backdrop-blur-xl border-b border-border p-3 flex items-center space-x-3 shrink-0 shadow-lg">
         <div className="flex items-center space-x-1">
             <button className="p-2 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground transition-all active:scale-95">
                 <RiArrowLeftLine className="w-5 h-5" />
             </button>
             <button className="p-2 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground transition-all active:scale-95">
                 <RiArrowRightLine className="w-5 h-5" />
             </button>
             <button onClick={handleRefresh} className="p-2 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground transition-all active:scale-95">
                 <RiRefreshLine className={`w-5 h-5 ${isLoading ? 'animate-spin text-primary' : ''}`} />
             </button>
         </div>
         
         <form onSubmit={handleNavigate} className="flex-1 max-w-4xl mx-auto">
            <div className="flex items-center bg-background/60 border border-border hover:border-primary/50 transition-colors rounded-xl px-4 py-2.5 shadow-inner">
               <RiShieldCheckLine className="w-4 h-4 text-emerald-400 mr-3" />
               <input 
                  type="text" 
                  value={inputUrl}
                  onChange={(e) => setInputUrl(e.target.value)}
                  className="bg-transparent border-none outline-none w-full text-sm text-foreground font-medium placeholder:text-muted-foreground tracking-wide"
                  placeholder="Search or enter web address"
               />
               <button type="submit" className="ml-2">
                 <RiGlobalLine className="w-4 h-4 text-muted-foreground hover:text-primary transition-colors" />
               </button>
            </div>
         </form>
      </div>

      {/* Frame Content */}
      <div className="flex-1 relative bg-card z-10">
         {isLoading && (
             <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/80 backdrop-blur-md z-20 transition-all p-8">
                 <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin mb-4"></div>
                 <p className="text-primary font-medium animate-pulse mb-6">Navigating...</p>
                 <div className="w-full max-w-lg space-y-3">
                   <div aria-hidden="true" className="skeleton skeleton--text w-3/4 mx-auto" />
                   <div aria-hidden="true" className="skeleton skeleton--text-sm w-1/2 mx-auto" />
                 </div>
             </div>
         )}
         {currentUrl && (
             <iframe 
                src={currentUrl} 
                className="w-full h-full border-none bg-white"
                onLoad={() => setIsLoading(false)}
                sandbox="allow-same-origin allow-scripts allow-popups allow-forms"
                title="Embedded Browser"
             />
         )}
      </div>
    </div>
  );
};

export default BrowserView;