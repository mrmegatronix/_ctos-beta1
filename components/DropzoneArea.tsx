import React, { useCallback, useState } from 'react';
import { RiUploadCloudLine, RiFileLine, RiCloseLine, RiCheckboxCircleLine } from '@remixicon/react';

interface DropzoneAreaProps {
  onFilesAccepted: (files: File[]) => void;
  maxFiles?: number;
}

const DropzoneArea: React.FC<DropzoneAreaProps> = ({ onFilesAccepted, maxFiles = 10 }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFiles = Array.from(e.dataTransfer.files);
      const validFiles = droppedFiles.slice(0, maxFiles);
      setSelectedFiles(prev => [...prev, ...validFiles].slice(0, maxFiles));
    }
  }, [maxFiles]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const chosenFiles = Array.from(e.target.files);
      const validFiles = chosenFiles.slice(0, maxFiles);
      setSelectedFiles(prev => [...prev, ...validFiles].slice(0, maxFiles));
    }
  }, [maxFiles]);

  const removeFile = (index: number) => {
      setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };
  
  const handleUploadClick = () => {
      if(selectedFiles.length > 0) {
          onFilesAccepted(selectedFiles);
          setSelectedFiles([]); // clear after sending
      }
  };

  return (
    <div className="w-full">
      <div 
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-2xl p-8 text-center transition-colors ${isDragging ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50 bg-card text-card-foreground backdrop-blur-xl shadow-sm'}`}
      >
        <RiUploadCloudLine className={`w-12 h-12 mx-auto mb-4 ${isDragging ? 'text-primary' : 'text-muted-foreground'}`} />
        <h3 className="text-lg font-semibold text-foreground mb-2">Drag & Drop files here</h3>
        <p className="text-sm text-muted-foreground mb-6">or click to browse from your computer</p>
        
        <label className="bg-muted text-foreground px-6 py-2.5 rounded-lg text-sm font-medium border border-border hover:bg-muted/80 cursor-pointer shadow-sm transition-colors">
            Browse Files
            <input type="file" className="hidden" multiple onChange={handleFileInput} />
        </label>
      </div>

      {selectedFiles.length > 0 && (
          <div className="mt-6">
              <h4 className="text-sm font-bold text-foreground mb-3 flex items-center justify-between">
                  <span>Selected Files ({selectedFiles.length})</span>
                  <button onClick={handleUploadClick} className="text-xs bg-primary text-primary-foreground px-3 py-1.5 rounded flex items-center gap-1 hover:bg-primary/90">
                      <RiCheckboxCircleLine className="w-3 h-3" /> Upload All
                  </button>
              </h4>
              <ul className="space-y-2 max-h-48 overflow-y-auto custom-scrollbar pr-2">
                  {selectedFiles.map((file, idx) => (
                      <li key={idx} className="flex items-center justify-between bg-card text-card-foreground backdrop-blur-xl p-3 rounded-lg border border-border text-sm shadow-sm hover:shadow transition-shadow">
                          <div className="flex items-center space-x-3 overflow-hidden">
                              <RiFileLine className="w-5 h-5 text-primary shrink-0" />
                              <div>
                                  <p className="font-medium text-foreground truncate max-w-[200px] sm:max-w-xs">{file.name}</p>
                                  <p className="text-xs text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                              </div>
                          </div>
                          <button onClick={() => removeFile(idx)} className="p-1.5 hover:bg-muted rounded-md text-muted-foreground hover:text-destructive transition-colors">
                              <RiCloseLine className="w-4 h-4" />
                          </button>
                      </li>
                  ))}
              </ul>
          </div>
      )}
    </div>
  );
};

export default DropzoneArea;
