import React, { useState } from 'react';
import { RiSparklingLine, RiSendPlaneLine, RiLoader4Line, RiCloseLine } from '@remixicon/react';

interface AIAssistantProps {
  onCommand: (cmd: string) => Promise<string>;
  isProcessing: boolean;
}

const AIAssistant: React.FC<AIAssistantProps> = ({ onCommand, isProcessing }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [lastResponse, setLastResponse] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isProcessing) return;
    
    // Clear previous response while processing
    setLastResponse(null);
    const cmd = input;
    setInput('');
    
    // Parent handles the actual API call
    const response = await onCommand(cmd);
    setLastResponse(response);
  };

  return (
    <div className={`fixed bottom-6 right-6 z-40 flex flex-col items-end transition-all duration-300 ${isOpen ? 'w-96' : 'w-auto'}`}>
      
      {isOpen && (
        <div className="bg-card text-card-foreground backdrop-blur-xl rounded-2xl shadow-2xl border border-border overflow-hidden w-full mb-4 animate-in slide-in-from-bottom-5 duration-200">
          <div className="bg-primary text-primary-foreground px-4 py-3 flex justify-between items-center">
            <div className="flex items-center space-x-2">
              <RiSparklingLine className="w-5 h-5" />
              <span className="font-medium">TeamSync AI</span>
            </div>
            <button onClick={() => setIsOpen(false)} className="text-primary-foreground/80 hover:text-primary-foreground">
              <RiCloseLine className="w-5 h-5" />
            </button>
          </div>
          
          <div className="p-4 bg-card min-h-[100px] max-h-[300px] overflow-y-auto text-card-foreground">
             {!lastResponse && !isProcessing && (
                 <p className="text-sm text-muted-foreground">
                    Ask me to schedule meetings, move events, or summarize the team's availability. <br/><br/>
                    <i>"Schedule a 30m sync with Alex and Sarah tomorrow morning."</i>
                 </p>
             )}
             {isProcessing && (
                 <div className="space-y-2.5">
                     <div className="flex items-center space-x-2 text-primary text-sm">
                         <RiLoader4Line className="w-4 h-4 animate-spin" />
                         <span>Thinking...</span>
                     </div>
                     <div aria-hidden="true" className="skeleton skeleton--text w-4/5" />
                     <div aria-hidden="true" className="skeleton skeleton--text-sm w-3/5" />
                 </div>
             )}
             {lastResponse && !isProcessing && (
                 <div className="text-sm text-foreground bg-muted p-3 rounded-lg border border-border">
                    {lastResponse}
                 </div>
             )}
          </div>

          <form onSubmit={handleSubmit} className="p-3 border-t border-border bg-card">
            <div className="relative">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type your request..."
                className="w-full pl-4 pr-12 py-3 bg-background border border-border rounded-xl text-foreground placeholder:text-muted-foreground focus:ring-2 focus:ring-primary outline-none text-sm transition-all"
              />
              <button 
                type="submit" 
                disabled={!input.trim() || isProcessing}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <RiSendPlaneLine className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      )}

      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="group flex items-center space-x-2 bg-primary text-primary-foreground px-4 py-3 rounded-full shadow-lg hover:bg-primary/90 transition-all hover:-translate-y-1"
        >
          <RiSparklingLine className="w-5 h-5 group-hover:animate-pulse" />
          <span className="font-medium">AI Assistant</span>
        </button>
      )}
    </div>
  );
};

export default AIAssistant;
