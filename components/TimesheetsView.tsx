import React, { useState } from 'react';
import { RiFileTextLine, RiSaveLine, RiCheckboxCircleLine, RiErrorWarningLine, RiCalendarLine, RiGroupLine, RiTimeLine, RiTableLine } from '@remixicon/react';
import { TeamMember, TimesheetEntry, RosterShift, canViewWageRates } from '../types';
import { formatTime } from '../utils';
import { exportToGoogleSheets } from '../services/googleService';

interface TimesheetsViewProps {
  staff: TeamMember[];
  shifts: RosterShift[];
  currentUser?: TeamMember | null;
  onSave: (entry: TimesheetEntry) => void;
}

const TimesheetsView: React.FC<TimesheetsViewProps> = ({ staff, shifts, currentUser, onSave }) => {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [entries, setEntries] = useState<Record<string, number>>({});
  const [isExporting, setIsExporting] = useState(false);
  const canSeeWages = canViewWageRates(currentUser);

  const shiftsForDay = shifts.filter(s => 
    new Date(s.start).toISOString().split('T')[0] === selectedDate
  );

  const handleHourChange = (staffId: string, hours: string) => {
    setEntries(prev => ({ ...prev, [staffId]: parseFloat(hours) || 0 }));
  };

  const calculateRosteredHours = (start: Date, end: Date) => {
    const diff = (new Date(end).getTime() - new Date(start).getTime()) / (1000 * 60 * 60);
    return Math.round(diff * 10) / 10;
  };

  const handleExportSheets = async () => {
    setIsExporting(true);
    try {
      const headers = ['Date', 'Staff Member', 'Rostered Hours', 'Actual Hours'];
      const values = [
        headers,
        ...shiftsForDay.map(shift => {
          const staffMember = staff.find(s => s.id === shift.staffId);
          const rosteredHours = calculateRosteredHours(shift.start, shift.end);
          const actualHours = entries[shift.staffId] !== undefined ? entries[shift.staffId] : rosteredHours;
          return [
            selectedDate,
            staffMember?.name || 'Unknown',
            rosteredHours.toString(),
            actualHours.toString()
          ];
        })
      ];
      
      const result = await exportToGoogleSheets('', 'Timesheets!A1', values);
      alert(`Exported successfully! Spreadsheet ID: ${result.spreadsheetId}`);
    } catch (err) {
      console.error(err);
      alert("Failed to export to Google Sheets. Ensure you are connected to Google.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex h-full flex-col p-6 space-y-6 bg-background text-foreground overflow-y-auto">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Staff Timesheets</h2>
          <p className="text-sm text-muted-foreground">Verify worked hours against the rostered schedule</p>
        </div>
        <div className="flex space-x-3">
            <button 
              onClick={handleExportSheets}
              disabled={isExporting}
              className="flex items-center space-x-2 px-4 py-2 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-500 rounded-lg font-medium transition-colors text-sm disabled:opacity-50 border border-emerald-500/30"
            >
              <RiTableLine className={`w-4 h-4 ${isExporting ? 'animate-pulse' : ''}`} />
              <span>{isExporting ? 'Exporting...' : 'Export to Sheets'}</span>
            </button>
            <div className="relative">
                <RiCalendarLine className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input 
                    type="date" 
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="pl-10 pr-4 py-2 bg-card text-card-foreground border border-border rounded-lg text-sm focus:ring-2 focus:ring-primary outline-none"
                />
            </div>
            <button 
              className="flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg transition-colors shadow-lg"
              onClick={() => {
                let savedCount = 0;
                staff.filter(s => s.visible).forEach(member => {
                  const actualHrs = entries[member.id] || 0;
                  if (actualHrs > 0) {
                    onSave({
                      id: `ts-${Date.now()}-${member.id}`,
                      staffId: member.id,
                      date: new Date(selectedDate),
                      hoursWorked: actualHrs,
                      isVerified: true
                    });
                    savedCount++;
                  }
                });
                if (savedCount > 0) {
                  alert(`Saved ${savedCount} timesheet entries.`);
                } else {
                  alert('No hours entered to save.');
                }
              }}
            >
                <RiSaveLine className="w-4 h-4" />
                <span>Save All Entries</span>
            </button>
        </div>
      </div>

      <div className="bg-card text-card-foreground rounded-xl shadow-lg border border-border overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-muted/50 border-b border-border">
              <th className="px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Staff Member</th>
              <th className="px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Rostered Shift</th>
              <th className="px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider text-center">Rostered Hrs</th>
              <th className="px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider text-center">Actual Hours</th>
              <th className="px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider text-center">Rate</th>
              <th className="px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider text-center">Wage Cost</th>
              <th className="px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
              <th className="px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {staff.filter(s => s.visible).map(member => {
              const shift = shiftsForDay.find(s => s.staffId === member.id);
              const rosteredHrs = shift ? calculateRosteredHours(shift.start, shift.end) : 0;
              const actualHrs = entries[member.id] || 0;
              const variance = actualHrs - rosteredHrs;
              const rate = member.hourlyRate || 25.00;
              const unpaidBreak = actualHrs >= 5 ? 30 : 0;
              const paidHrs = Math.max(0, actualHrs - (unpaidBreak / 60));
              const wageCost = paidHrs * rate;
              
              return (
                <tr key={member.id} className="hover:bg-muted/40 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-3">
                      <div className={`w-8 h-8 rounded-full bg-${member.color}-100 flex items-center justify-center`}>
                        <img src={member.avatar} alt={member.name} className="w-6 h-6 rounded-full" />
                      </div>
                      <div>
                        <div className="text-sm font-bold text-foreground flex items-center">
                            {member.name}
                            {member.isDemo && <span className="ml-2 text-[8px] bg-lime-300 text-lime-900 px-1 py-0.5 rounded font-black uppercase">Demo</span>}
                        </div>
                        <div className="text-xs text-muted-foreground">{member.role}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {shift ? (
                      <div className="text-sm text-foreground flex items-center space-x-2">
                        <RiTimeLine className="w-3.5 h-3.5 opacity-50" />
                        <span>{formatTime(shift.start)} - {formatTime(shift.end)}</span>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground italic">No shift rostered</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className="text-sm font-medium text-muted-foreground">{rosteredHrs || '-'}</span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex justify-center">
                        <input 
                            type="number" 
                            step="0.5"
                            placeholder="0.0"
                            className="w-20 px-3 py-1 text-center bg-background text-foreground border border-border rounded-md text-sm font-bold focus:ring-2 focus:ring-primary outline-none"
                            onChange={(e) => handleHourChange(member.id, e.target.value)}
                        />
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center text-xs font-semibold text-foreground">
                    {canSeeWages ? `$${rate.toFixed(2)}` : '••••'}
                  </td>
                  <td className="px-6 py-4 text-center text-xs font-bold text-emerald-400">
                    {canSeeWages ? `$${wageCost.toFixed(2)}` : '••••'}
                  </td>
                  <td className="px-6 py-4">
                    {actualHrs > 0 ? (
                        <div className={`flex items-center space-x-1 text-xs font-bold ${Math.abs(variance) < 0.1 ? 'text-emerald-500' : 'text-amber-500'}`}>
                            {Math.abs(variance) < 0.1 ? <RiCheckboxCircleLine className="w-3 h-3" /> : <RiErrorWarningLine className="w-3 h-3" />}
                            <span>{Math.abs(variance) < 0.1 ? 'Matched' : `${variance > 0 ? '+' : ''}${variance}h variance`}</span>
                        </div>
                    ) : (
                        <span className="text-[10px] text-muted-foreground uppercase font-semibold">Pending Entry</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button 
                        className="text-primary hover:text-primary/80 text-xs font-bold uppercase tracking-wider"
                        onClick={() => actualHrs > 0 && onSave({
                            id: `ts-${Date.now()}-${member.id}`,
                            staffId: member.id,
                            employeeId: member.pinCode || member.id,
                            employeeName: member.name,
                            date: new Date(selectedDate),
                            hoursWorked: actualHrs,
                            unpaidBreakMinutes: unpaidBreak,
                            paidHours: paidHrs,
                            hourlyRate: rate,
                            totalWage: wageCost,
                            status: 'verified',
                            isVerified: true
                        })}
                    >
                        Verify
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-card text-card-foreground p-4 rounded-xl border border-border flex items-center space-x-4">
            <div className="p-3 bg-blue-500/15 rounded-lg">
                <RiGroupLine className="w-6 h-6 text-blue-500" />
            </div>
            <div>
                <div className="text-2xl font-bold">{staff.length}</div>
                <div className="text-xs text-muted-foreground uppercase font-bold tracking-tight">Total Staff</div>
            </div>
        </div>
        <div className="bg-card text-card-foreground p-4 rounded-xl border border-border flex items-center space-x-4">
            <div className="p-3 bg-emerald-500/15 rounded-lg">
                <RiTimeLine className="w-6 h-6 text-emerald-500" />
            </div>
            <div>
                <div className="text-2xl font-bold">
                    {(Object.values(entries) as number[]).reduce((sum: number, val: number) => sum + val, 0).toFixed(1)}
                </div>
                <div className="text-xs text-muted-foreground uppercase font-bold tracking-tight">Total Hours Today</div>
            </div>
        </div>
        <div className="bg-card text-card-foreground p-4 rounded-xl border border-border flex items-center space-x-4">
            <div className="p-3 bg-primary/15 rounded-lg">
                <RiFileTextLine className="w-6 h-6 text-primary" />
            </div>
            <div>
                <div className="text-2xl font-bold">
                    {shiftsForDay.length}
                </div>
                <div className="text-xs text-muted-foreground uppercase font-bold tracking-tight">Rostered Shifts</div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default TimesheetsView;
