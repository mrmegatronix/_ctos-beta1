import React, { useState, useEffect } from 'react';
import { TeamMember } from '../types';
import { RiTimeLine, RiCheckboxCircleLine, RiLoginBoxLine, RiLogoutBoxLine, RiCloseLine } from '@remixicon/react';
import DigitalClock from './DigitalClock';

interface TimeclockViewProps {
  user: TeamMember | null;
  staff: TeamMember[];
}

const TimeclockView: React.FC<TimeclockViewProps> = ({ staff }) => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [selectedStaff, setSelectedStaff] = useState<TeamMember | null>(null);
  const [pin, setPin] = useState('');
  const [clockedInStaff, setClockedInStaff] = useState<Record<string, Date>>({});
  const [message, setMessage] = useState<{text: string, type: 'success' | 'error'} | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleNumClick = (num: string) => {
    if (pin.length < 4) {
      setPin(prev => prev + num);
    }
  };

  const handleClear = () => setPin('');

  const handleAction = (action: 'in' | 'out') => {
    if (!selectedStaff) return;
    
    if (pin.length === 4 || selectedStaff.isDemo) {
        if (action === 'in') {
            setClockedInStaff(prev => ({ ...prev, [selectedStaff.id]: new Date() }));
            showMessage(`Welcome, ${selectedStaff.name}. You are clocked IN.`, 'success');
        } else {
            const newClockedIn = { ...clockedInStaff };
            delete newClockedIn[selectedStaff.id];
            setClockedInStaff(newClockedIn);
            showMessage(`Goodbye, ${selectedStaff.name}. You are clocked OUT.`, 'success');
        }
        setSelectedStaff(null);
        setPin('');
    } else {
        showMessage('Invalid PIN. Please try again.', 'error');
        setPin('');
    }
  };

  const showMessage = (text: string, type: 'success' | 'error') => {
      setMessage({ text, type });
      setTimeout(() => setMessage(null), 3000);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] w-full items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0 bg-background -z-10" />
        
        {message && (
            <div className={`absolute top-10 left-1/2 -translate-x-1/2 px-6 py-3 rounded-full shadow-2xl text-lg font-bold animate-in slide-in-from-top flex items-center space-x-2 ${message.type === 'success' ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'}`}>
                {message.type === 'success' ? <RiCheckboxCircleLine className="w-5 h-5" /> : <RiCloseLine className="w-5 h-5" />}
                <span>{message.text}</span>
            </div>
        )}

        <div className="text-center mb-8">
            <h1 className="text-6xl font-black text-foreground mb-2 drop-shadow-lg tracking-tighter tabular-nums">
                <DigitalClock date={currentTime} showSeconds />
            </h1>
            <p className="text-xl text-muted-foreground font-medium">CT-Clock Terminal</p>
        </div>

        <div className="flex gap-8 w-full max-w-5xl h-[500px]">
            <div className="flex-1 bg-card border border-border rounded-3xl p-6 backdrop-blur-md flex flex-col">
                <h3 className="text-xl font-bold text-card-foreground mb-4 flex items-center">
                    <RiTimeLine className="w-6 h-6 mr-3 text-primary" />
                    Select Your Name
                </h3>
                <div className="grid grid-cols-2 gap-3 overflow-y-auto custom-scrollbar pr-2 flex-1">
                    {staff.map(member => {
                        const isClockedIn = !!clockedInStaff[member.id];
                        return (
                            <button
                                key={member.id}
                                onClick={() => {
                                    setSelectedStaff(member);
                                    setPin('');
                                }}
                                className={`p-4 rounded-xl flex items-center space-x-3 transition-all text-left border ${
                                    selectedStaff?.id === member.id 
                                        ? 'bg-primary/20 border-primary shadow-md' 
                                        : 'bg-muted/50 border-border hover:bg-muted'
                                }`}
                            >
                                <img src={member.avatar} alt={member.name} className="w-10 h-10 rounded-full border border-border" />
                                <div className="flex-1 overflow-hidden">
                                    <div className="font-bold text-foreground truncate text-sm">{member.name}</div>
                                    <div className="text-xs text-muted-foreground flex items-center space-x-1 mt-1">
                                        <div className={`w-2 h-2 rounded-full ${isClockedIn ? 'bg-emerald-500' : 'bg-muted-foreground/40'}`} />
                                        <span className="text-[10px] uppercase tracking-wider">{isClockedIn ? 'IN' : 'OUT'}</span>
                                    </div>
                                </div>
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="w-[400px] flex flex-col bg-card border border-border rounded-3xl p-6 backdrop-blur-md">
                {selectedStaff ? (
                    <>
                        <div className="text-center mb-4">
                            <img src={selectedStaff.avatar} alt="Avatar" className="w-16 h-16 rounded-full mx-auto mb-2 border-2 border-border shadow-lg" />
                            <h3 className="text-xl font-bold text-card-foreground">{selectedStaff.name}</h3>
                            <p className="text-muted-foreground text-xs">{selectedStaff.role}</p>
                        </div>

                        <div className="flex justify-center space-x-3 mb-6">
                            {[...Array(4)].map((_, i) => (
                                <div key={i} className={`w-3 h-3 rounded-full border-2 transition-colors ${i < pin.length ? 'bg-primary border-primary shadow-sm' : 'border-muted-foreground/40'}`} />
                            ))}
                        </div>

                        <div className="grid grid-cols-3 gap-3 mb-6">
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
                                <button 
                                    key={num} 
                                    onClick={() => handleNumClick(num.toString())}
                                    className="h-12 rounded-xl bg-muted/50 hover:bg-muted border border-border text-xl font-bold text-foreground transition-all active:scale-95"
                                >
                                    {num}
                                </button>
                            ))}
                            <button onClick={handleClear} className="h-12 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 font-bold text-sm transition-all active:scale-95">CLR</button>
                            <button onClick={() => handleNumClick('0')} className="h-12 rounded-xl bg-muted/50 hover:bg-muted border border-border text-xl font-bold text-foreground transition-all active:scale-95">0</button>
                            <button onClick={() => setSelectedStaff(null)} className="h-12 rounded-xl bg-muted hover:bg-muted/80 border border-border text-muted-foreground font-bold transition-all active:scale-95 flex items-center justify-center">
                                <RiCloseLine className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="grid grid-cols-2 gap-3 mt-auto">
                            <button 
                                onClick={() => handleAction('in')}
                                disabled={pin.length < 4 && !selectedStaff.isDemo}
                                className="flex flex-col items-center py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:hover:bg-emerald-600 text-white rounded-xl transition-all shadow-lg active:scale-95 border border-emerald-500/50"
                            >
                                <RiLoginBoxLine className="w-5 h-5 mb-1" />
                                <span className="text-sm font-bold">CLOCK IN</span>
                            </button>
                            <button 
                                onClick={() => handleAction('out')}
                                disabled={pin.length < 4 && !selectedStaff.isDemo}
                                className="flex flex-col items-center py-3 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 disabled:hover:bg-rose-600 text-white rounded-xl transition-all shadow-lg active:scale-95 border border-rose-500/50"
                            >
                                <RiLogoutBoxLine className="w-5 h-5 mb-1" />
                                <span className="text-sm font-bold">CLOCK OUT</span>
                            </button>
                        </div>
                    </>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-center opacity-50">
                        <RiTimeLine className="w-16 h-16 text-muted-foreground mb-4" />
                        <h3 className="text-lg font-bold text-foreground mb-2">Select Your Profile</h3>
                        <p className="text-muted-foreground text-sm">Choose your name from the list to clock in or out.</p>
                    </div>
                )}
            </div>
        </div>
    </div>
  );
};

export default TimeclockView;
