import React, { useState, useEffect } from 'react';
import { TeamMember } from '../types';
import { RiVipCrownLine, RiDeleteBack2Line, RiCheckLine, RiTimeLine } from '@remixicon/react';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface LoginScreenProps {
  staff: TeamMember[];
  onLogin: (member: TeamMember) => void;
  resumeLabel?: string;
  onOpenCTClock?: () => void;
}

const LoginScreen: React.FC<LoginScreenProps> = ({ staff, onLogin, resumeLabel, onOpenCTClock }) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [matchedUser, setMatchedUser] = useState<TeamMember | null>(null);

  const attemptLogin = (code: string) => {
    const user = staff.find(s => s.pinCode === code);
    if (user) {
      setMatchedUser(user);
      setTimeout(() => {
        onLogin(user);
      }, 250);
    } else if (code.length === 4) {
      setError(true);
      setTimeout(() => {
        setPin('');
        setError(false);
      }, 1000);
    }
  };

  const handleNum = (num: string) => {
    if (pin.length < 4) {
      const newPin = pin + num;
      setPin(newPin);
      setError(false);
      attemptLogin(newPin);
    }
  };

  const handleBackspace = () => {
    setPin(prev => prev.slice(0, -1));
    setError(false);
    setMatchedUser(null);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        handleNum(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pin]);

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 relative bg-background text-foreground"
      style={{
        backgroundImage: `linear-gradient(rgba(9, 11, 12, 0.82), rgba(9, 11, 12, 0.94)), url(./login-bg.jpg)`,
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }}
    >
      <Card className="w-full max-w-md bg-card/90 backdrop-blur-xl border-border rounded-xl shadow-2xl overflow-hidden flex flex-col py-0 gap-0">
        <CardHeader className="p-6 bg-muted/40 text-center border-b border-border flex flex-col items-center gap-2">
          <div className="w-14 h-14 bg-primary/15 border border-primary/30 rounded-xl mx-auto flex items-center justify-center shadow-sm">
            <RiVipCrownLine className="w-7 h-7 text-primary" />
          </div>
          <h1 className="font-heading text-xl font-bold text-foreground tracking-wide">CTOS</h1>
          <p className="text-muted-foreground text-xs font-medium">
            {resumeLabel ? `Session Locked — Unlock to resume ${resumeLabel}` : 'Venue OS & Access Control'}
          </p>
        </CardHeader>

        <CardContent className="p-6 flex-1 flex flex-col items-center">
          {matchedUser ? (
            <Badge
              variant="secondary"
              className="mb-4 px-3 py-1.5 rounded-full bg-primary/15 text-primary border border-primary/30 text-xs font-semibold animate-pulse gap-1.5"
            >
              <RiCheckLine className="w-3.5 h-3.5" />
              <span>
                Authenticating {matchedUser.name} ({matchedUser.role})
              </span>
            </Badge>
          ) : (
            <div className="mb-5 flex space-x-3" role="group" aria-label="4-digit staff PIN">
              {[0, 1, 2, 3].map(i => (
                <div
                  key={i}
                  className={`w-3.5 h-3.5 rounded-full border-2 transition-all duration-200 ${
                    error
                      ? 'bg-destructive border-destructive scale-110'
                      : pin.length > i
                        ? 'bg-primary border-primary scale-110 shadow-sm'
                        : 'border-border bg-muted/40'
                  }`}
                />
              ))}
            </div>
          )}

          {error && (
            <div role="status" aria-live="polite" className="text-destructive text-xs font-bold mb-3 tracking-wide animate-bounce">
              INVALID PIN CODE — ACCESS DENIED
            </div>
          )}

          <div className="grid grid-cols-3 gap-2.5 w-full max-w-xs mb-2">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
              <Button
                key={n}
                type="button"
                variant="secondary"
                onClick={() => handleNum(n.toString())}
                className="h-12 rounded-md text-lg font-bold hover:bg-primary hover:text-primary-foreground active:scale-95 transition-all"
              >
                {n}
              </Button>
            ))}
            <div className="col-start-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => handleNum('0')}
                className="w-full h-12 rounded-md text-lg font-bold hover:bg-primary hover:text-primary-foreground active:scale-95 transition-all"
              >
                0
              </Button>
            </div>
            <div>
              <Button
                type="button"
                variant="destructive"
                onClick={handleBackspace}
                aria-label="Backspace"
                className="w-full h-12 rounded-md active:scale-95 transition-all"
              >
                <RiDeleteBack2Line className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </CardContent>

        <CardFooter className="p-4 bg-muted/30 border-t border-border flex flex-col items-center gap-2.5 text-center text-xs text-muted-foreground">
          {onOpenCTClock && (
            <button
              type="button"
              onClick={onOpenCTClock}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-400 font-bold text-xs transition-colors whitespace-nowrap"
            >
              <RiTimeLine className="w-4 h-4" />
              <span>CT-Clock · Quick Staff Clock-In / Out</span>
            </button>
          )}
          <span>Enter your authorized 4-digit staff PIN code to sign in.</span>
        </CardFooter>
      </Card>
    </div>
  );
};

export default LoginScreen;
