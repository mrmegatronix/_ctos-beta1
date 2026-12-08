import React, { useEffect } from 'react';
import { RiCloseLine, RiPrinterLine } from '@remixicon/react';

interface TemplateViewerModalProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

const TemplateViewerModal: React.FC<TemplateViewerModalProps> = ({ title, onClose, children }) => {
  useEffect(() => {
    const originalTitle = document.title;
    document.title = `${title} - CTOS`;
    return () => {
      document.title = originalTitle;
    };
  }, [title]);

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-background/80 backdrop-blur-sm print:bg-white print:backdrop-blur-none">
      {/* Non-printable Header */}
      <div className="flex-none bg-card p-4 flex justify-between items-center print:hidden border-b border-border">
        <h2 className="text-xl font-bold text-card-foreground">{title}</h2>
        <div className="flex space-x-4">
          <button 
            onClick={() => window.print()}
            className="flex items-center space-x-2 bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2 rounded-lg font-medium shadow"
          >
            <RiPrinterLine className="w-5 h-5" />
            <span>Print Document</span>
          </button>
          <button 
            onClick={onClose}
            className="p-2 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted"
          >
            <RiCloseLine className="w-6 h-6" />
          </button>
        </div>
      </div>
      
      {/* Printable Area - A4 Size Simulation */}
      <div className="flex-1 overflow-auto bg-muted p-8 print:p-0 print:bg-white flex justify-center custom-scrollbar">
        <div className="bg-white w-[210mm] min-h-[297mm] shadow-2xl print:shadow-none print:w-full print:min-h-0 text-black">
          {children}
        </div>
      </div>
    </div>
  );
};

export default TemplateViewerModal;
