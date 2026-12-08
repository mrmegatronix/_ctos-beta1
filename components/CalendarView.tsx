import React, { useState } from 'react';
import { CalendarEvent, TeamMember } from '../types';
import ActionToolbar from './ActionToolbar';
import { formatDate, isSameDay, getStartOfWeek, addDays } from '../utils';
import { HOURS } from '../constants';
import { RiArrowLeftSLine, RiArrowRightSLine, RiCalendarLine, RiListUnordered, RiLayoutGridLine } from '@remixicon/react';
import DigitalClock from './DigitalClock';

interface CalendarViewProps {
  events: CalendarEvent[];
  teamMembers: TeamMember[];
  isFohMode: boolean;
  onEditLocation: (event: CalendarEvent) => void;
  onCreateEvent: () => void;
  onSync: () => void;
}

type CalViewMode = 'month' | 'week' | 'schedule';

const CalendarView: React.FC<CalendarViewProps> = ({ events, teamMembers, isFohMode, onEditLocation, onCreateEvent, onSync }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<CalViewMode>('week');

  const visibleMemberIds = teamMembers.filter(m => m.visible).map(m => m.id);
  const filteredEvents = events.filter(e => e.attendeeIds.length === 0 || e.attendeeIds.some(id => visibleMemberIds.includes(id)));

  // Theme Helpers
  const themeText = isFohMode ? 'text-amber-600' : 'text-indigo-600';
  const themeBg = isFohMode ? 'bg-amber-600' : 'bg-indigo-600';
  const themeLightBg = isFohMode ? 'bg-amber-100' : 'bg-indigo-100';
  const themeBorder = isFohMode ? 'border-amber-500' : 'border-indigo-500';

  // Week Helpers
  const weekStart = getStartOfWeek(currentDate);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  // Navigation
  const handlePrev = () => {
      if (viewMode === 'month') setCurrentDate(addDays(currentDate, -30));
      else if (viewMode === 'week') setCurrentDate(addDays(currentDate, -7));
      else setCurrentDate(addDays(currentDate, -1));
  };
  
  const handleNext = () => {
      if (viewMode === 'month') setCurrentDate(addDays(currentDate, 30));
      else if (viewMode === 'week') setCurrentDate(addDays(currentDate, 7));
      else setCurrentDate(addDays(currentDate, 1));
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-background text-foreground overflow-hidden">
      
      {/* Header Toolbar */}
      <div className="p-4 border-b border-border flex-shrink-0 bg-card/60 backdrop-blur-xl">
          <ActionToolbar 
              title="Venue Calendar" 
              onEdit={onCreateEvent} 
              onPrint={() => window.print()}
              onShare={async () => {
                  try {
                      if (navigator.share) {
                          await navigator.share({ title: 'Venue Calendar', text: 'Check out the venue calendar.', url: window.location.href });
                      } else {
                          await navigator.clipboard.writeText(window.location.href);
                          alert('Calendar link copied to clipboard!');
                      }
                  } catch (e) {
                      console.error("Share failed", e);
                  }
              }}
              onSync={onSync}
              isFohMode={isFohMode}
          />
          
          <div className="flex items-center justify-between mt-4">
              <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2 bg-muted rounded-lg p-1 border border-border">
                      <button onClick={handlePrev} className="p-1 hover:bg-card rounded transition-colors"><RiArrowLeftSLine className="w-5 h-5 text-muted-foreground" /></button>
                      <button onClick={() => setCurrentDate(new Date())} className="px-3 py-1 text-sm font-medium text-foreground hover:bg-card rounded transition-colors">Today</button>
                      <button onClick={handleNext} className="p-1 hover:bg-card rounded transition-colors"><RiArrowRightSLine className="w-5 h-5 text-muted-foreground" /></button>
                  </div>
                  <h2 className="text-lg font-bold text-foreground">
                      {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
                  </h2>
              </div>
              
              <div className="flex items-center space-x-2 bg-muted rounded-lg p-1 border border-border">
                  <button onClick={() => setViewMode('schedule')} className={`p-2 rounded-md transition-colors ${viewMode === 'schedule' ? 'bg-card shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`} title="Schedule View">
                      <RiListUnordered className="w-4 h-4" />
                  </button>
                  <button onClick={() => setViewMode('week')} className={`p-2 rounded-md transition-colors ${viewMode === 'week' ? 'bg-card shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`} title="Week View">
                      <RiCalendarLine className="w-4 h-4" />
                  </button>
                  <button onClick={() => setViewMode('month')} className={`p-2 rounded-md transition-colors ${viewMode === 'month' ? 'bg-card shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`} title="Month View">
                      <RiLayoutGridLine className="w-4 h-4" />
                  </button>
              </div>
          </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto custom-scrollbar relative">
          
          {/* WEEK VIEW */}
          {viewMode === 'week' && (
              <div className="flex min-h-[1000px] w-full min-w-[800px]">
                  <div className="w-14 flex-shrink-0 border-r border-border sticky left-0 z-20 bg-card/80 backdrop-blur-xl">
                      {HOURS.map(h => <div key={h} className="h-16 relative"><span className="absolute -top-3 right-2 text-xs text-muted-foreground">{h === 0 ? '12A' : h < 12 ? `${h}A` : h === 12 ? '12P' : `${h-12}P`}</span></div>)}
                  </div>
                  <div className="flex-1 flex relative">
                      {weekDays.map((day, i) => (
                          <div key={i} className="flex-1 border-l border-border relative group first:border-l-0">
                              <div className="sticky top-0 bg-card/90 backdrop-blur-xl z-10 text-center py-2 border-b border-border">
                                  <div className="text-xs font-bold uppercase text-muted-foreground">{day.toLocaleDateString('default', { weekday: 'short' })}</div>
                                  <div className={`text-xl font-black mt-1 ${isSameDay(day, new Date()) ? themeText : 'text-foreground'}`}>{day.getDate()}</div>
                              </div>
                              {HOURS.map(h => <div key={h} className="h-16 border-b border-border/40 hover:bg-muted/40" />)}
                              {filteredEvents.filter(e => isSameDay(e.start, day)).map(e => {
                                  const startHour = e.start.getHours() + e.start.getMinutes() / 60;
                                  const endHour = e.end.getHours() + e.end.getMinutes() / 60;
                                  const height = Math.max((endHour - startHour) * 64, 32);
                                  const top = startHour * 64 + 65; // +65 for robust header
                                  const styleClass = e.source === 'google' 
                                      ? 'bg-green-100 text-green-800 border-green-500 dark:bg-green-900/30 dark:text-green-200' 
                                      : `${themeLightBg} ${themeText} ${themeBorder}`;
                                  
                                  return (
                                      <div key={e.id} onClick={(ev) => { ev.stopPropagation(); onEditLocation(e); }} className={`absolute left-1 right-1 rounded-md p-1 text-xs cursor-pointer shadow-lg overflow-hidden border-l-4 ${styleClass}`} style={{ top: `${top}px`, height: `${height}px` }}>
                                          <div className="font-bold truncate">{e.title}</div>
                                          <div className="truncate opacity-80"><DigitalClock date={e.start} /></div>
                                      </div>
                                  );
                              })}
                          </div>
                      ))}
                  </div>
              </div>
          )}

          {/* SCHEDULE VIEW */}
          {viewMode === 'schedule' && (
              <div className="p-6 max-w-4xl mx-auto space-y-6">
                  {filteredEvents.length === 0 ? (
                      <div className="text-center py-20 text-muted-foreground">No events scheduled.</div>
                  ) : (
                      filteredEvents.slice().sort((a,b) => a.start.getTime() - b.start.getTime()).map(e => (
                          <div key={e.id} onClick={() => onEditLocation(e)} className="flex items-start p-4 rounded-xl border border-border hover:shadow-xl transition-shadow cursor-pointer bg-card text-card-foreground backdrop-blur-xl group">
                              <div className="w-32 flex-shrink-0 border-r border-border pr-4">
                                  <div className="text-sm font-bold text-muted-foreground">{e.start.toLocaleDateString('default', { weekday: 'short', month: 'short', day: 'numeric' })}</div>
                                  <div className="text-xl font-black text-foreground mt-1"><DigitalClock date={e.start} /></div>
                              </div>
                              <div className="flex-1 pl-6">
                                  <div className="flex justify-between items-start">
                                      <h3 className="text-xl font-bold text-foreground group-hover:text-primary transition-colors">{e.title}</h3>
                                      <span className={`text-xs px-2 py-1 rounded-full font-bold uppercase ${e.source==='google' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' : themeLightBg + ' ' + themeText}`}>{e.source === 'google' ? 'Google' : 'Internal'}</span>
                                  </div>
                                  {e.description && <p className="text-muted-foreground mt-2 line-clamp-2">{e.description}</p>}
                                  <div className="mt-4 flex -space-x-2">
                                      {e.attendeeIds.map(id => {
                                          const member = teamMembers.find(m => m.id === id);
                                          return member ? <img key={id} src={member.avatar} alt={member.name} className="w-8 h-8 rounded-full border-2 border-background" title={member.name} /> : null;
                                      })}
                                  </div>
                              </div>
                          </div>
                      ))
                  )}
              </div>
          )}

          {/* MONTH VIEW (Simplified representation) */}
          {viewMode === 'month' && (
              <div className="p-6">
                 <div className="grid grid-cols-7 gap-px bg-border border border-border rounded-2xl overflow-hidden shadow-inner">
                    {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
                        <div key={day} className="bg-muted p-3 text-center text-sm font-bold text-muted-foreground uppercase tracking-wider">{day}</div>
                    ))}
                    {Array.from({ length: 35 }).map((_, i) => {
                        const date = addDays(weekStart, i - weekStart.getDay() + 1); // rough month generation
                        const isToday = isSameDay(date, new Date());
                        const dayEvents = filteredEvents.filter(e => isSameDay(e.start, date));
                        return (
                           <div key={i} className={`bg-card min-h-[120px] p-2 ${isToday ? 'bg-primary/5' : ''}`}>
                               <div className={`text-sm font-bold w-7 h-7 flex items-center justify-center rounded-full mb-2 ${isToday ? themeBg + ' text-primary-foreground shadow-xl' : 'text-foreground'}`}>
                                   {date.getDate()}
                               </div>
                               <div className="space-y-1">
                                   {dayEvents.slice(0, 3).map(e => (
                                       <div key={e.id} onClick={() => onEditLocation(e)} className={`text-xs p-1 rounded font-medium truncate cursor-pointer hover:opacity-80 transition-opacity ${e.source==='google'?'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300':'bg-muted text-foreground'}`}>
                                           <DigitalClock date={e.start} /> {e.title}
                                       </div>
                                   ))}
                                   {dayEvents.length > 3 && <div className="text-xs text-muted-foreground font-medium pl-1">+{dayEvents.length - 3} more</div>}
                               </div>
                           </div>
                        )
                    })}
                 </div>
              </div>
          )}
          
      </div>
    </div>
  );
};

export default CalendarView;
