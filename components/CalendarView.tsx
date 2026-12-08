import React, { useState, useMemo, useEffect, useRef } from 'react';
import { CalendarEvent, TeamMember } from '../types';
import { isSameDay, getStartOfWeek, addDays } from '../utils';
import { HOURS } from '../constants';
import {
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiAddLine,
  RiSearchLine,
  RiRefreshLine,
  RiPrinterLine,
  RiSidebarFoldLine,
  RiSidebarUnfoldLine,
  RiMapPinLine,
  RiTimeLine,
  RiCalendarLine,
  RiExternalLinkLine,
  RiComputerLine,
  RiCheckboxFill,
  RiCheckboxBlankLine,
} from '@remixicon/react';
import { Button } from '@/components/ui/button';

interface CalendarViewProps {
  events: CalendarEvent[];
  teamMembers: TeamMember[];
  isFohMode: boolean;
  onEditLocation: (event: CalendarEvent) => void;
  onCreateEvent: (initialStart?: Date) => void;
  onSync: () => void;
}

type CalViewMode = 'month' | 'week' | 'day' | 'agenda' | 'ctdate';

const WEEKDAYS_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const HOUR_HEIGHT = 56; // px per hour

const formatHourLabel = (h: number) => {
  if (h === 0) return '12 AM';
  if (h < 12) return `${h} AM`;
  if (h === 12) return '12 PM';
  return `${h - 12} PM`;
};

const formatEventTime = (d: Date) =>
  d.toLocaleTimeString('en-NZ', { hour: '2-digit', minute: '2-digit', hour12: false });

const getMonthMatrix = (anchor: Date): Date[] => {
  const year = anchor.getFullYear();
  const month = anchor.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const offset = (firstOfMonth.getDay() + 6) % 7; // Monday = 0
  const start = new Date(year, month, 1 - offset);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
};

const CalendarView: React.FC<CalendarViewProps> = ({
  events,
  teamMembers,
  onEditLocation,
  onCreateEvent,
  onSync,
}) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [miniMonthDate, setMiniMonthDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<CalViewMode>('week');
  const [showSidebar, setShowSidebar] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showGoogleEvents, setShowGoogleEvents] = useState(true);
  const [showLocalEvents, setShowLocalEvents] = useState(true);
  const [now, setNow] = useState(new Date());
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Live minute ticker for current-time red indicator line
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(t);
  }, []);

  // Scroll timeline to 08:00 on initial mount / mode switch
  useEffect(() => {
    if ((viewMode === 'week' || viewMode === 'day') && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 8 * HOUR_HEIGHT - 24;
    }
  }, [viewMode]);

  const normalizedEvents = useMemo(() => {
    return (events || []).map((e) => ({
      ...e,
      start: e.start instanceof Date ? e.start : new Date(e.start),
      end: e.end instanceof Date ? e.end : new Date(e.end),
      attendeeIds: e.attendeeIds || [],
    }));
  }, [events]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return normalizedEvents.filter((e) => {
      const isGoogle = e.source === 'google';
      if (isGoogle && !showGoogleEvents) return false;
      if (!isGoogle && !showLocalEvents) return false;
      if (q) {
        const hay = `${e.title} ${e.description || ''} ${e.location || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [normalizedEvents, showGoogleEvents, showLocalEvents, searchQuery]);

  // Week range (Mon-Sun)
  const weekStart = useMemo(() => getStartOfWeek(currentDate), [currentDate]);
  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart]
  );

  const monthCells = useMemo(() => getMonthMatrix(currentDate), [currentDate]);
  const miniCells = useMemo(() => getMonthMatrix(miniMonthDate), [miniMonthDate]);

  // Navigation
  const handlePrev = () => {
    if (viewMode === 'month') {
      const d = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
      setCurrentDate(d);
      setMiniMonthDate(d);
    } else if (viewMode === 'week') {
      setCurrentDate(addDays(currentDate, -7));
    } else {
      setCurrentDate(addDays(currentDate, -1));
    }
  };

  const handleNext = () => {
    if (viewMode === 'month') {
      const d = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1);
      setCurrentDate(d);
      setMiniMonthDate(d);
    } else if (viewMode === 'week') {
      setCurrentDate(addDays(currentDate, 7));
    } else {
      setCurrentDate(addDays(currentDate, 1));
    }
  };

  const handleToday = () => {
    const today = new Date();
    setCurrentDate(today);
    setMiniMonthDate(today);
  };

  const headerRangeLabel = useMemo(() => {
    if (viewMode === 'month') {
      return currentDate.toLocaleDateString('en-NZ', { month: 'long', year: 'numeric' });
    }
    if (viewMode === 'week') {
      const startStr = weekDays[0].toLocaleDateString('en-NZ', { day: 'numeric', month: 'short' });
      const endStr = weekDays[6].toLocaleDateString('en-NZ', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
      return `${startStr} – ${endStr}`;
    }
    return currentDate.toLocaleDateString('en-NZ', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }, [viewMode, currentDate, weekDays]);

  // Current time line offset in px
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const nowTopPx = (nowMinutes / 60) * HOUR_HEIGHT;

  // Group events for Agenda View
  const agendaGroups = useMemo(() => {
    const sorted = [...filteredEvents].sort((a, b) => a.start.getTime() - b.start.getTime());
    const map = new Map<string, { date: Date; items: CalendarEvent[] }>();
    for (const ev of sorted) {
      const key = `${ev.start.getFullYear()}-${ev.start.getMonth()}-${ev.start.getDate()}`;
      if (!map.has(key)) map.set(key, { date: ev.start, items: [] });
      map.get(key)!.items.push(ev);
    }
    return Array.from(map.values());
  }, [filteredEvents]);

  const getEventStyle = (e: CalendarEvent) => {
    if (e.source === 'google') {
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/25';
    }
    return 'bg-primary/15 text-primary border-primary/40 hover:bg-primary/25';
  };

  const handleSlotClick = (day: Date, hour: number) => {
    const dt = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, 0, 0);
    onCreateEvent(dt);
  };

  return (
    <div className="flex flex-col h-full w-full bg-background text-foreground overflow-hidden">
      {/* Top shadcn Calendar Header */}
      <div className="h-14 px-4 border-b border-border bg-card flex items-center justify-between gap-3 flex-shrink-0 print:hidden">
        <div className="flex items-center gap-2 min-w-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowSidebar(!showSidebar)}
            className="h-8 w-8 text-muted-foreground hover:text-foreground"
            title="Toggle Calendar Sidebar"
          >
            {showSidebar ? (
              <RiSidebarFoldLine className="w-4 h-4" />
            ) : (
              <RiSidebarUnfoldLine className="w-4 h-4" />
            )}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleToday}
            className="h-8 px-3 text-xs font-semibold"
          >
            Today
          </Button>

          <div className="flex items-center rounded-md border border-border bg-background">
            <button
              onClick={handlePrev}
              className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors rounded-l-md"
              title="Previous"
            >
              <RiArrowLeftSLine className="w-4 h-4" />
            </button>
            <button
              onClick={handleNext}
              className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors rounded-r-md border-l border-border"
              title="Next"
            >
              <RiArrowRightSLine className="w-4 h-4" />
            </button>
          </div>

          <h2 className="text-sm sm:text-base font-bold tracking-tight text-foreground truncate whitespace-nowrap ml-1">
            {headerRangeLabel}
          </h2>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Search Input */}
          <div className="relative hidden xl:block">
            <RiSearchLine className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search events..."
              className="h-8 pl-8 pr-3 w-48 rounded-md bg-background border border-border text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-primary"
            />
          </div>

          {/* Segmented View Switcher */}
          <div className="flex bg-muted p-0.5 rounded-lg border border-border">
            {(
              [
                { id: 'day', label: 'Day' },
                { id: 'week', label: 'Week' },
                { id: 'month', label: 'Month' },
                { id: 'agenda', label: 'Agenda' },
                { id: 'ctdate', label: '_ct-DATE' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setViewMode(tab.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  viewMode === tab.id
                    ? 'bg-background text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={onSync}
            className="h-8 px-2.5 text-xs font-semibold gap-1.5 hidden sm:inline-flex"
            title="Sync coastersinfo@gmail.com"
          >
            <RiRefreshLine className="w-3.5 h-3.5" />
            <span>Sync</span>
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={() => window.print()}
            className="h-8 w-8 text-muted-foreground hover:text-foreground hidden md:inline-flex"
            title="Print Calendar"
          >
            <RiPrinterLine className="w-4 h-4" />
          </Button>

          <Button
            size="sm"
            onClick={() => onCreateEvent(new Date())}
            className="h-8 px-3 text-xs font-semibold gap-1.5"
          >
            <RiAddLine className="w-4 h-4" />
            <span>New Event</span>
          </Button>
        </div>
      </div>

      {/* Body: Mini Calendar Sidebar + Main Grid */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        {/* Left Sidebar */}
        {showSidebar && (
          <aside className="w-64 border-r border-border bg-card/50 flex flex-col overflow-y-auto custom-scrollbar p-3.5 space-y-5 flex-shrink-0 print:hidden">
            {/* Mini Month Calendar */}
            <div>
              <div className="flex items-center justify-between mb-2 px-1">
                <span className="text-xs font-bold text-foreground">
                  {miniMonthDate.toLocaleDateString('en-NZ', { month: 'long', year: 'numeric' })}
                </span>
                <div className="flex items-center gap-0.5">
                  <button
                    onClick={() =>
                      setMiniMonthDate(
                        new Date(miniMonthDate.getFullYear(), miniMonthDate.getMonth() - 1, 1)
                      )
                    }
                    className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground"
                  >
                    <RiArrowLeftSLine className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() =>
                      setMiniMonthDate(
                        new Date(miniMonthDate.getFullYear(), miniMonthDate.getMonth() + 1, 1)
                      )
                    }
                    className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground"
                  >
                    <RiArrowRightSLine className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 text-center text-[10px] font-semibold text-muted-foreground mb-1">
                {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                  <div key={i} className="py-1">
                    {d}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-0.5 text-center">
                {miniCells.map((day, idx) => {
                  const isCurrentMonth = day.getMonth() === miniMonthDate.getMonth();
                  const isSelected = isSameDay(day, currentDate);
                  const isToday = isSameDay(day, now);
                  const hasEv = normalizedEvents.some((e) => isSameDay(e.start, day));

                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        setCurrentDate(day);
                        if (viewMode === 'ctdate') setViewMode('day');
                      }}
                      className={`relative h-7 w-7 mx-auto rounded-md text-[11px] font-medium flex items-center justify-center transition-colors ${
                        isSelected
                          ? 'bg-primary text-primary-foreground font-bold'
                          : isToday
                          ? 'bg-primary/15 text-primary font-bold'
                          : isCurrentMonth
                          ? 'text-foreground hover:bg-muted'
                          : 'text-muted-foreground/40 hover:bg-muted/50'
                      }`}
                    >
                      {day.getDate()}
                      {hasEv && !isSelected && (
                        <span className="absolute bottom-0.5 w-1 h-1 rounded-full bg-primary" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Calendars Filter */}
            <div className="pt-3 border-t border-border space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-1">
                Calendars
              </div>
              <button
                onClick={() => setShowGoogleEvents(!showGoogleEvents)}
                className="w-full flex items-center gap-2 px-1.5 py-1.5 rounded-md hover:bg-muted text-xs text-foreground transition-colors"
              >
                {showGoogleEvents ? (
                  <RiCheckboxFill className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                ) : (
                  <RiCheckboxBlankLine className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                )}
                <span className="truncate font-medium">coastersinfo@gmail.com</span>
              </button>
              <button
                onClick={() => setShowLocalEvents(!showLocalEvents)}
                className="w-full flex items-center gap-2 px-1.5 py-1.5 rounded-md hover:bg-muted text-xs text-foreground transition-colors"
              >
                {showLocalEvents ? (
                  <RiCheckboxFill className="w-4 h-4 text-primary flex-shrink-0" />
                ) : (
                  <RiCheckboxBlankLine className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                )}
                <span className="truncate font-medium">CTOS Venue Events</span>
              </button>
            </div>

            {/* _ct-DATE Signage Links */}
            <div className="pt-3 border-t border-border space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-1">
                _ct-DATE Signage Module
              </div>
              <a
                href="/ct-date/index.html"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg bg-muted/60 hover:bg-muted border border-border text-xs font-semibold text-foreground transition-colors"
              >
                <span className="flex items-center gap-2">
                  <RiComputerLine className="w-3.5 h-3.5 text-primary" />
                  1080p Display
                </span>
                <RiExternalLinkLine className="w-3.5 h-3.5 text-muted-foreground" />
              </a>
              <div className="grid grid-cols-2 gap-1.5">
                <a
                  href="/ct-date/admin.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-center px-2 py-1.5 rounded-md bg-muted/40 hover:bg-muted border border-border text-[11px] font-semibold text-foreground"
                >
                  Admin (A)
                </a>
                <a
                  href="/ct-date/remote.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-center px-2 py-1.5 rounded-md bg-muted/40 hover:bg-muted border border-border text-[11px] font-semibold text-foreground"
                >
                  Remote (R)
                </a>
              </div>
            </div>
          </aside>
        )}

        {/* Main Calendar Viewport */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-background">
          {/* _ct-DATE EMBEDDED DISPLAY */}
          {viewMode === 'ctdate' && (
            <iframe
              src="/ct-date/index.html"
              title="_ct-DATE Coasters Tavern Calendar"
              className="w-full h-full border-0 bg-[#070b14]"
            />
          )}

          {/* MONTH VIEW (Google Calendar Grid) */}
          {viewMode === 'month' && (
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="grid grid-cols-7 border-b border-border bg-card/60 flex-shrink-0">
                {WEEKDAYS_SHORT.map((d) => (
                  <div
                    key={d}
                    className="py-2 text-center text-[11px] font-bold uppercase tracking-wider text-muted-foreground border-r border-border last:border-r-0"
                  >
                    {d}
                  </div>
                ))}
              </div>
              <div className="flex-1 grid grid-cols-7 grid-rows-6 overflow-hidden">
                {monthCells.map((day, idx) => {
                  const isCurrentMonth = day.getMonth() === currentDate.getMonth();
                  const isToday = isSameDay(day, now);
                  const dayEvents = filteredEvents
                    .filter((e) => isSameDay(e.start, day))
                    .sort((a, b) => a.start.getTime() - b.start.getTime());

                  return (
                    <div
                      key={idx}
                      onClick={() => handleSlotClick(day, 12)}
                      className={`border-b border-r border-border p-1.5 flex flex-col overflow-hidden cursor-pointer transition-colors hover:bg-muted/30 ${
                        !isCurrentMonth ? 'bg-muted/15 text-muted-foreground/50' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span
                          className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center ${
                            isToday
                              ? 'bg-primary text-primary-foreground'
                              : isCurrentMonth
                              ? 'text-foreground'
                              : 'text-muted-foreground/50'
                          }`}
                        >
                          {day.getDate()}
                        </span>
                        {dayEvents.length > 3 && (
                          <span className="text-[10px] font-semibold text-muted-foreground">
                            +{dayEvents.length - 3}
                          </span>
                        )}
                      </div>
                      <div className="space-y-1 overflow-hidden flex-1">
                        {dayEvents.slice(0, 3).map((ev) => (
                          <div
                            key={ev.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              onEditLocation(ev);
                            }}
                            className={`px-1.5 py-0.5 rounded border text-[11px] font-semibold truncate flex items-center gap-1 transition-colors ${getEventStyle(
                              ev
                            )}`}
                          >
                            <span className="font-mono text-[10px] opacity-80 flex-shrink-0">
                              {formatEventTime(ev.start)}
                            </span>
                            <span className="truncate">{ev.title}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* WEEK VIEW (Hourly Interactive Grid) */}
          {viewMode === 'week' && (
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Sticky Day Headers */}
              <div className="flex border-b border-border bg-card flex-shrink-0">
                <div className="w-16 flex-shrink-0 border-r border-border flex items-center justify-center text-[10px] font-mono text-muted-foreground">
                  NZT
                </div>
                <div className="flex-1 grid grid-cols-7">
                  {weekDays.map((day, i) => {
                    const isToday = isSameDay(day, now);
                    return (
                      <div
                        key={i}
                        onClick={() => {
                          setCurrentDate(day);
                          setViewMode('day');
                        }}
                        className="py-2.5 text-center border-r border-border last:border-r-0 cursor-pointer hover:bg-muted/40 transition-colors"
                      >
                        <div
                          className={`text-[10px] font-bold uppercase tracking-wider ${
                            isToday ? 'text-primary' : 'text-muted-foreground'
                          }`}
                        >
                          {day.toLocaleDateString('en-NZ', { weekday: 'short' })}
                        </div>
                        <div
                          className={`mt-1 w-8 h-8 mx-auto rounded-full flex items-center justify-center text-sm font-bold ${
                            isToday ? 'bg-primary text-primary-foreground' : 'text-foreground'
                          }`}
                        >
                          {day.getDate()}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Scrollable Timeline */}
              <div ref={scrollContainerRef} className="flex-1 overflow-y-auto custom-scrollbar">
                <div className="flex relative" style={{ height: `${24 * HOUR_HEIGHT}px` }}>
                  {/* Hour Gutter */}
                  <div className="w-16 flex-shrink-0 border-r border-border bg-card/30 select-none">
                    {HOURS.map((h) => (
                      <div
                        key={h}
                        style={{ height: `${HOUR_HEIGHT}px` }}
                        className="relative pr-2 text-right"
                      >
                        <span className="text-[10px] font-mono text-muted-foreground relative -top-2">
                          {h > 0 ? formatHourLabel(h) : ''}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* 7 Day Columns */}
                  <div className="flex-1 grid grid-cols-7 relative">
                    {weekDays.map((day, colIdx) => {
                      const isToday = isSameDay(day, now);
                      const colEvents = filteredEvents.filter((e) => isSameDay(e.start, day));

                      return (
                        <div
                          key={colIdx}
                          className="relative border-r border-border last:border-r-0"
                        >
                          {/* Clickable Hour Slots */}
                          {HOURS.map((h) => (
                            <div
                              key={h}
                              onClick={() => handleSlotClick(day, h)}
                              style={{ height: `${HOUR_HEIGHT}px` }}
                              className="border-b border-border/50 hover:bg-primary/5 cursor-pointer transition-colors"
                            />
                          ))}

                          {/* Live Current Time Indicator */}
                          {isToday && (
                            <div
                              className="absolute left-0 right-0 z-20 pointer-events-none flex items-center"
                              style={{ top: `${nowTopPx}px` }}
                            >
                              <span className="w-2.5 h-2.5 -ml-1.5 rounded-full bg-rose-500" />
                              <div className="flex-1 h-[2px] bg-rose-500" />
                            </div>
                          )}

                          {/* Event Cards */}
                          {colEvents.map((ev) => {
                            const startH = ev.start.getHours() + ev.start.getMinutes() / 60;
                            const endH = Math.max(
                              startH + 0.5,
                              ev.end.getHours() + ev.end.getMinutes() / 60
                            );
                            const top = startH * HOUR_HEIGHT;
                            const height = Math.max((endH - startH) * HOUR_HEIGHT, 26);

                            return (
                              <div
                                key={ev.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onEditLocation(ev);
                                }}
                                style={{ top: `${top}px`, height: `${height}px` }}
                                className={`absolute left-1 right-1 z-10 rounded-md border border-l-[3px] px-2 py-1 text-xs cursor-pointer overflow-hidden shadow-xs transition-all ${getEventStyle(
                                  ev
                                )}`}
                              >
                                <div className="font-bold truncate leading-tight">{ev.title}</div>
                                <div className="text-[10px] font-mono opacity-80 truncate">
                                  {formatEventTime(ev.start)} – {formatEventTime(ev.end)}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* DAY VIEW */}
          {viewMode === 'day' && (
            <div ref={scrollContainerRef} className="flex-1 overflow-y-auto custom-scrollbar">
              <div className="flex relative" style={{ height: `${24 * HOUR_HEIGHT}px` }}>
                <div className="w-16 flex-shrink-0 border-r border-border bg-card/30 select-none">
                  {HOURS.map((h) => (
                    <div
                      key={h}
                      style={{ height: `${HOUR_HEIGHT}px` }}
                      className="relative pr-2 text-right"
                    >
                      <span className="text-[10px] font-mono text-muted-foreground relative -top-2">
                        {h > 0 ? formatHourLabel(h) : ''}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="flex-1 relative">
                  {HOURS.map((h) => (
                    <div
                      key={h}
                      onClick={() => handleSlotClick(currentDate, h)}
                      style={{ height: `${HOUR_HEIGHT}px` }}
                      className="border-b border-border/50 hover:bg-primary/5 cursor-pointer transition-colors"
                    />
                  ))}

                  {isSameDay(currentDate, now) && (
                    <div
                      className="absolute left-0 right-0 z-20 pointer-events-none flex items-center"
                      style={{ top: `${nowTopPx}px` }}
                    >
                      <span className="w-2.5 h-2.5 -ml-1.5 rounded-full bg-rose-500" />
                      <div className="flex-1 h-[2px] bg-rose-500" />
                    </div>
                  )}

                  {filteredEvents
                    .filter((e) => isSameDay(e.start, currentDate))
                    .map((ev) => {
                      const startH = ev.start.getHours() + ev.start.getMinutes() / 60;
                      const endH = Math.max(
                        startH + 0.75,
                        ev.end.getHours() + ev.end.getMinutes() / 60
                      );
                      const top = startH * HOUR_HEIGHT;
                      const height = Math.max((endH - startH) * HOUR_HEIGHT, 40);

                      return (
                        <div
                          key={ev.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditLocation(ev);
                          }}
                          style={{ top: `${top}px`, height: `${height}px` }}
                          className={`absolute left-2 right-3 z-10 rounded-lg border border-l-4 px-3 py-1.5 cursor-pointer overflow-hidden shadow-sm ${getEventStyle(
                            ev
                          )}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold truncate">{ev.title}</span>
                            <span className="text-[11px] font-mono opacity-80 whitespace-nowrap">
                              {formatEventTime(ev.start)} – {formatEventTime(ev.end)}
                            </span>
                          </div>
                          {ev.location && (
                            <div className="text-[11px] opacity-80 truncate mt-0.5 flex items-center gap-1">
                              <RiMapPinLine className="w-3 h-3" />
                              {ev.location}
                            </div>
                          )}
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>
          )}

          {/* AGENDA VIEW */}
          {viewMode === 'agenda' && (
            <div className="flex-1 overflow-y-auto custom-scrollbar p-5">
              <div className="max-w-4xl mx-auto space-y-5">
                {agendaGroups.length === 0 ? (
                  <div className="bg-card border border-border rounded-xl p-12 text-center space-y-2">
                    <RiCalendarLine className="w-8 h-8 text-muted-foreground mx-auto" />
                    <p className="text-sm font-semibold text-foreground">No events scheduled</p>
                    <p className="text-xs text-muted-foreground">
                      Click "+ New Event" or "Sync" to load events from coastersinfo@gmail.com.
                    </p>
                  </div>
                ) : (
                  agendaGroups.map((group) => (
                    <div
                      key={group.date.toISOString()}
                      className="bg-card border border-border rounded-xl overflow-hidden"
                    >
                      <div className="px-4 py-2.5 bg-muted/50 border-b border-border flex items-center justify-between">
                        <span className="text-xs font-bold text-foreground">
                          {group.date.toLocaleDateString('en-NZ', {
                            weekday: 'long',
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })}
                        </span>
                        <span className="text-[11px] font-semibold text-muted-foreground">
                          {group.items.length} event{group.items.length === 1 ? '' : 's'}
                        </span>
                      </div>
                      <div className="divide-y divide-border">
                        {group.items.map((ev) => (
                          <div
                            key={ev.id}
                            onClick={() => onEditLocation(ev)}
                            className="px-4 py-3 flex items-center justify-between gap-4 hover:bg-muted/40 cursor-pointer transition-colors"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
                                  ev.source === 'google' ? 'bg-emerald-500' : 'bg-primary'
                                }`}
                              />
                              <div className="min-w-0">
                                <div className="text-sm font-semibold text-foreground truncate">
                                  {ev.title}
                                </div>
                                {(ev.location || ev.description) && (
                                  <div className="text-xs text-muted-foreground truncate">
                                    {ev.location || ev.description}
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-3 flex-shrink-0">
                              <span className="text-xs font-mono font-semibold text-foreground flex items-center gap-1 whitespace-nowrap">
                                <RiTimeLine className="w-3.5 h-3.5 text-muted-foreground" />
                                {formatEventTime(ev.start)} – {formatEventTime(ev.end)}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase whitespace-nowrap ${
                                  ev.source === 'google'
                                    ? 'bg-emerald-500/15 text-emerald-500'
                                    : 'bg-primary/15 text-primary'
                                }`}
                              >
                                {ev.source === 'google' ? 'Google' : 'Venue'}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CalendarView;
