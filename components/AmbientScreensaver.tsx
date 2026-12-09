import React, { useState, useEffect, useRef } from 'react';
import {
  CalendarEvent,
  MaintenanceTask,
  StockItem,
  IncidentReport,
  LeaveRequest,
  Booking,
  EntertainmentEvent,
} from '../types';
import {
  RiToolsLine,
  RiArchiveLine,
  RiAlertLine,
  RiCalendarEventLine,
  RiRestaurantLine,
  RiLock2Line,
  RiMapPinLine,
  RiTimeLine,
  RiMusic2Line,
  RiCheckboxCircleLine,
  RiSunLine,
  RiCloudyLine,
  RiRainyLine,
  RiThunderstormsLine,
  RiSnowyLine,
  RiMistLine,
  RiWindyLine,
} from '@remixicon/react';

interface ForecastDay {
  date: Date;
  code: number;
  high: number;
  low: number;
  rainPct?: number;
}

interface LiveWeather {
  temp: number;
  feelsLike: number;
  windKmh: number;
  code: number;
  high?: number;
  low?: number;
  forecast: ForecastDay[];
}

const getWeatherMeta = (code: number, size = 'w-7 h-7'): { label: string; icon: React.ReactNode } => {
  if (code === 0) return { label: 'Clear Sky', icon: <RiSunLine className={`${size} text-amber-400`} /> };
  if ([1, 2, 3].includes(code)) return { label: code === 1 ? 'Mainly Clear' : code === 2 ? 'Partly Cloudy' : 'Overcast', icon: <RiCloudyLine className={`${size} text-sky-300`} /> };
  if ([45, 48].includes(code)) return { label: 'Foggy', icon: <RiMistLine className={`${size} text-slate-300`} /> };
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return { label: 'Rain / Showers', icon: <RiRainyLine className={`${size} text-sky-400`} /> };
  if ([71, 73, 75, 77, 85, 86].includes(code)) return { label: 'Snow', icon: <RiSnowyLine className={`${size} text-cyan-200`} /> };
  if ([95, 96, 99].includes(code)) return { label: 'Thunderstorm', icon: <RiThunderstormsLine className={`${size} text-amber-500`} /> };
  return { label: 'Christchurch', icon: <RiCloudyLine className={`${size} text-sky-300`} /> };
};

interface AmbientScreensaverProps {
  events: CalendarEvent[];
  entertainmentEvents?: EntertainmentEvent[];
  tasks: MaintenanceTask[];
  lowStock: StockItem[];
  incidents: IncidentReport[];
  leaveRequests: LeaveRequest[];
  bookings: Booking[];
  onWake: () => void;
  onOpenCTClock?: () => void;
}

const isSameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

const formatHHMM = (d: Date) =>
  d.toLocaleTimeString('en-NZ', { hour: '2-digit', minute: '2-digit', hour12: false });

const AmbientScreensaver: React.FC<AmbientScreensaverProps> = ({
  events = [],
  entertainmentEvents = [],
  tasks = [],
  lowStock = [],
  incidents = [],
  leaveRequests = [],
  bookings = [],
  onWake,
  onOpenCTClock,
}) => {
  const [now, setNow] = useState(new Date());
  const [weather, setWeather] = useState<LiveWeather | null>(null);
  const armedRef = useRef(false);

  // Live Christchurch / Coasters Tavern Weather (Open-Meteo, zero mock data)
  useEffect(() => {
    let active = true;
    const fetchWeather = async () => {
      try {
        const url =
          'https://api.open-meteo.com/v1/forecast?latitude=-43.4781&longitude=172.6174&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Pacific%2FAuckland&forecast_days=8';
        const res = await fetch(url);
        if (!res.ok) return;
        const data = await res.json();
        if (!active || !data?.current) return;
        setWeather({
          temp: Math.round(data.current.temperature_2m),
          feelsLike: Math.round(data.current.apparent_temperature),
          windKmh: Math.round(data.current.wind_speed_10m),
          code: Number(data.current.weather_code ?? 0),
          high: data.daily?.temperature_2m_max?.[0] !== undefined ? Math.round(data.daily.temperature_2m_max[0]) : undefined,
          low: data.daily?.temperature_2m_min?.[0] !== undefined ? Math.round(data.daily.temperature_2m_min[0]) : undefined,
          forecast: (data.daily?.time || []).slice(0, 8).map((t: string, i: number) => ({
            date: new Date(`${t}T12:00:00`),
            code: Number(data.daily.weather_code?.[i] ?? 0),
            high: Math.round(data.daily.temperature_2m_max?.[i] ?? 0),
            low: Math.round(data.daily.temperature_2m_min?.[i] ?? 0),
            rainPct: data.daily.precipitation_probability_max?.[i],
          })),
        });
      } catch {
        // offline
      }
    };
    fetchWeather();
    const interval = setInterval(fetchWeather, 15 * 60 * 1000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  // Brief arm delay so stray motion on entry doesn't immediately dismiss
  useEffect(() => {
    const armTimer = setTimeout(() => {
      armedRef.current = true;
    }, 500);
    return () => clearTimeout(armTimer);
  }, []);

  // 1-second live clock ticker
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Wake on any keyboard press
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (!armedRef.current) return;
      e.preventDefault();
      onWake();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onWake]);

  const handlePointerWake = () => {
    if (!armedRef.current) return;
    onWake();
  };

  // Current day upcoming/in-progress calendar events
  const todaysUpcomingEvents = events
    .map((e) => ({
      ...e,
      start: e.start instanceof Date ? e.start : new Date(e.start),
      end: e.end instanceof Date ? e.end : new Date(e.end),
    }))
    .filter((e) => !isNaN(e.start.getTime()) && isSameDay(e.start, now) && e.end.getTime() >= now.getTime())
    .sort((a, b) => a.start.getTime() - b.start.getTime());

  const todaysEntertainment = entertainmentEvents.filter((e) => {
    const d = new Date(e.date);
    return !isNaN(d.getTime()) && isSameDay(d, now);
  });

  // Pending task counts
  const pendingMaintenance = tasks.filter((t) => t.status !== 'completed').length;
  const lowStockCount = lowStock.length;
  const openIncidents = incidents.filter((i) => i.status !== 'resolved').length;
  const pendingLeave = leaveRequests.filter((l) => l.status === 'pending').length;
  const todaysBookingsCount = bookings.filter((b) => {
    const d = new Date(b.date || (b as any).time || '');
    return !isNaN(d.getTime()) && isSameDay(d, now);
  }).length;

  const taskBadges = [
    {
      id: 'maintenance',
      label: 'Maintenance',
      count: pendingMaintenance,
      icon: <RiToolsLine className="w-5 h-5" />,
      activeCls: 'border-amber-500/40 bg-amber-500/12 text-amber-400',
    },
    {
      id: 'stock',
      label: 'Low Stock',
      count: lowStockCount,
      icon: <RiArchiveLine className="w-5 h-5" />,
      activeCls: 'border-rose-500/40 bg-rose-500/12 text-rose-400',
    },
    {
      id: 'incidents',
      label: 'Incidents',
      count: openIncidents,
      icon: <RiAlertLine className="w-5 h-5" />,
      activeCls: 'border-red-500/40 bg-red-500/12 text-red-400',
    },
    {
      id: 'leave',
      label: 'Leave Req',
      count: pendingLeave,
      icon: <RiCalendarEventLine className="w-5 h-5" />,
      activeCls: 'border-sky-500/40 bg-sky-500/12 text-sky-400',
    },
    {
      id: 'bookings',
      label: 'Bookings',
      count: todaysBookingsCount,
      icon: <RiRestaurantLine className="w-5 h-5" />,
      activeCls: 'border-emerald-500/40 bg-emerald-500/12 text-emerald-400',
    },
  ];

  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  const fullDate = now.toLocaleDateString('en-NZ', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div
      onClick={handlePointerWake}
      onTouchStart={handlePointerWake}
      className="fixed inset-0 z-[100] bg-[#050810] text-slate-100 select-none overflow-hidden flex flex-col justify-between p-8 lg:p-14 cursor-pointer"
    >
      {/* Animated Ambient Aurora & Subtle Grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            'radial-gradient(rgba(255,255,255,0.45) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />
      <div className="pointer-events-none absolute -top-32 -left-32 w-[620px] h-[620px] rounded-full bg-sky-500/20 blur-[140px] ambient-orb-a" />
      <div className="pointer-events-none absolute -bottom-36 -right-32 w-[640px] h-[640px] rounded-full bg-amber-500/20 blur-[150px] ambient-orb-b" />
      <div className="pointer-events-none absolute top-1/2 left-1/2 w-[520px] h-[520px] rounded-full bg-emerald-500/12 blur-[150px] ambient-orb-c" />
      <div className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/10 to-transparent ambient-sweep" />

      {/* Top Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0b1120] border border-amber-500/50 flex items-center justify-center font-black text-amber-400 text-base tracking-wide shadow-lg shadow-amber-500/10">
            CT
          </div>
          <div>
            <div className="text-sm font-bold tracking-wider uppercase text-slate-200 whitespace-nowrap">
              Coasters Tavern · CTOS
            </div>
            <div className="text-xs text-slate-400 whitespace-nowrap">Ambient Standby</div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {onOpenCTClock && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenCTClock();
              }}
              onTouchStart={(e) => {
                e.stopPropagation();
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-bold transition-all shadow-lg shadow-emerald-500/10 cursor-pointer whitespace-nowrap"
            >
              <RiTimeLine className="w-4 h-4 text-emerald-400" />
              <span>CT-Clock · Staff Punch</span>
            </button>
          )}

          <div className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/5 border border-white/10 text-xs font-medium text-slate-300 whitespace-nowrap">
            <RiLock2Line className="w-3.5 h-3.5 text-amber-400" />
            <span>Touch screen or press any key to unlock</span>
          </div>
        </div>
      </div>

      {/* Main Content: Left Clock + Pending Task Icons | Right Today's Upcoming Events */}
      <div className="relative z-10 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center my-6 min-h-0">
        {/* Left: Live Clock + Pending Task Icons */}
        <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
          <div className="ambient-float">
            <div className="font-mono font-black tracking-tight text-white leading-none flex items-baseline tabular-nums text-[76px] sm:text-[108px] lg:text-[136px]">
              <span>{hh}</span>
              <span className="animate-pulse text-amber-400 mx-1">:</span>
              <span>{mm}</span>
              <span className="text-3xl sm:text-4xl lg:text-5xl text-slate-400 ml-3 font-bold">
                <span className="animate-pulse text-amber-400/70 mr-1">:</span>
                {ss}
              </span>
            </div>
            <div className="mt-3 text-lg sm:text-2xl font-semibold text-slate-300 tracking-tight whitespace-nowrap truncate">
              {fullDate}
            </div>
          </div>

          {/* Live Christchurch Weather Strip */}
          {weather && (() => {
            const meta = getWeatherMeta(weather.code);
            return (
              <div className="inline-flex flex-wrap items-center gap-5 px-5 py-3.5 rounded-2xl bg-white/[0.04] border border-white/10 w-fit max-w-full">
                <div className="flex items-center gap-3">
                  {meta.icon}
                  <div>
                    <div className="text-3xl font-mono font-black text-white leading-none tabular-nums">
                      {weather.temp}°C
                    </div>
                    <div className="text-[11px] font-semibold text-slate-400 mt-1 whitespace-nowrap">
                      {meta.label} · Christchurch
                    </div>
                  </div>
                </div>
                <div className="h-9 w-px bg-white/10 hidden sm:block" />
                <div className="flex items-center gap-4 text-xs text-slate-300 whitespace-nowrap">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Feels</div>
                    <div className="font-mono font-bold text-slate-200 mt-0.5">{weather.feelsLike}°C</div>
                  </div>
                  {weather.high !== undefined && weather.low !== undefined && (
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">High / Low</div>
                      <div className="font-mono font-bold text-slate-200 mt-0.5">
                        {weather.high}° / {weather.low}°
                      </div>
                    </div>
                  )}
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Wind</div>
                    <div className="font-mono font-bold text-slate-200 mt-0.5 flex items-center gap-1">
                      <RiWindyLine className="w-3.5 h-3.5 text-sky-400" />
                      {weather.windKmh} km/h
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* 8-Day Forecast */}
          {weather && weather.forecast.length > 0 && (
            <div className="grid grid-cols-8 gap-2 w-full max-w-[860px]">
              {weather.forecast.map((d, i) => {
                const m = getWeatherMeta(d.code, 'w-6 h-6');
                return (
                  <div
                    key={d.date.toISOString()}
                    className={`flex flex-col items-center gap-1 px-1.5 py-2.5 rounded-xl border min-w-0 ${
                      i === 0 ? 'bg-amber-500/10 border-amber-500/30' : 'bg-white/[0.03] border-white/10'
                    }`}
                    title={m.label}
                  >
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 whitespace-nowrap">
                      {i === 0 ? 'Today' : d.date.toLocaleDateString('en-NZ', { weekday: 'short' })}
                    </div>
                    {m.icon}
                    <div className="text-xs font-mono font-bold text-white tabular-nums whitespace-nowrap">
                      {d.high}°<span className="text-slate-500 font-semibold"> / {d.low}°</span>
                    </div>
                    <div className="text-[10px] font-mono text-sky-400 whitespace-nowrap">
                      {d.rainPct !== undefined ? `${d.rainPct}%` : ' '}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pending Task Icons */}
          <div className="space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
              Pending Venue Tasks
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {taskBadges.map((b) => {
                const hasItems = b.count > 0;
                return (
                  <div
                    key={b.id}
                    className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border transition-all ${
                      hasItems
                        ? b.activeCls
                        : 'border-white/8 bg-white/[0.02] text-slate-500'
                    }`}
                  >
                    {b.icon}
                    <div className="min-w-0">
                      <div className="text-lg font-mono font-black leading-none tabular-nums">
                        {b.count}
                      </div>
                      <div className="text-[10px] font-semibold uppercase tracking-wider mt-1 whitespace-nowrap">
                        {b.label}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Upcoming Calendar Events for Current Day */}
        <div className="lg:col-span-5 h-full max-h-[540px] flex flex-col bg-white/[0.03] border border-white/10 rounded-2xl overflow-hidden backdrop-blur-md">
          <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              <RiTimeLine className="w-4 h-4 text-sky-400 flex-shrink-0" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200 truncate">
                Today's Upcoming Schedule
              </h2>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-white/8 text-[11px] font-mono font-bold text-slate-300 whitespace-nowrap">
              {todaysUpcomingEvents.length + todaysEntertainment.length} left
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-2.5 custom-scrollbar">
            {todaysUpcomingEvents.length === 0 && todaysEntertainment.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4 space-y-2">
                <RiCheckboxCircleLine className="w-8 h-8 text-emerald-500/70" />
                <div className="text-sm font-semibold text-slate-300">
                  No more calendar events today
                </div>
                <div className="text-xs text-slate-500">
                  All scheduled events for today have completed or none are booked.
                </div>
              </div>
            ) : (
              <>
                {todaysUpcomingEvents.slice(0, 7).map((ev) => {
                  const isLiveNow =
                    ev.start.getTime() <= now.getTime() && ev.end.getTime() >= now.getTime();
                  return (
                    <div
                      key={ev.id}
                      className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                        isLiveNow
                          ? 'bg-amber-500/12 border-amber-500/40'
                          : 'bg-white/[0.03] border-white/8'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          {isLiveNow && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-black uppercase whitespace-nowrap">
                              NOW
                            </span>
                          )}
                          <span className="text-sm font-bold text-white truncate">
                            {ev.title}
                          </span>
                        </div>
                        {ev.location && (
                          <div className="text-xs text-slate-400 mt-1 flex items-center gap-1 truncate">
                            <RiMapPinLine className="w-3.5 h-3.5 flex-shrink-0" />
                            <span className="truncate">{ev.location}</span>
                          </div>
                        )}
                      </div>
                      <div className="text-right font-mono flex-shrink-0 whitespace-nowrap">
                        <div className="text-sm font-bold text-sky-400">
                          {formatHHMM(ev.start)}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          to {formatHHMM(ev.end)}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {todaysEntertainment.map((ent) => (
                  <div
                    key={ent.id}
                    className="p-3.5 rounded-xl border border-purple-500/30 bg-purple-500/10 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <RiMusic2Line className="w-4 h-4 text-purple-400 flex-shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white truncate">
                          {ent.artist || ent.title}
                        </div>
                        <div className="text-xs text-slate-400 truncate">
                          {ent.stage || 'Live Entertainment'}
                        </div>
                      </div>
                    </div>
                    <span className="text-sm font-mono font-bold text-purple-300 whitespace-nowrap">
                      {ent.startTime || 'Tonight'}
                    </span>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Subtle Bottom Line */}
      <div className="relative z-10 flex items-center justify-between text-[11px] text-slate-500 border-t border-white/8 pt-3 whitespace-nowrap">
        <span>PIN authentication required on wake · Session view preserved</span>
        <span className="font-mono">Pacific/Auckland</span>
      </div>
    </div>
  );
};

export default AmbientScreensaver;
