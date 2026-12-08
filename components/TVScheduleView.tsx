import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { TVScheduleItem } from '../types';
import { generateId } from '../utils';
import {
  RiTvLine,
  RiAddLine,
  RiCalendarLine,
  RiRadioLine,
  RiRefreshLine,
  RiDeleteBinLine,
  RiCloseLine,
  RiTrophyLine,
  RiExternalLinkLine,
  RiTimeLine,
  RiFlagLine,
} from '@remixicon/react';

interface TVScheduleViewProps {
  schedule: TVScheduleItem[];
  onSave: (item: TVScheduleItem) => void;
  onDelete?: (id: string) => void;
}

interface TabRace {
  id: string;
  race_number: number;
  name: string;
  start_time: string;
  track_condition?: string;
  distance?: number;
  status?: string;
}

interface TabMeeting {
  meeting: string;
  name: string;
  date: string;
  track_condition?: string;
  category: 'T' | 'H' | 'G' | string;
  category_name: string;
  country: string;
  state?: string;
  races: TabRace[];
  tracksideChannel: 'Trackside 1' | 'Trackside 2';
}

const SKY_CHANNELS = [
  { ch: '50', name: 'Sky Sport Select', focus: 'Featured NZ Live' },
  { ch: '51', name: 'Sky Sport 1', focus: 'All Blacks & Super Rugby' },
  { ch: '52', name: 'Sky Sport 2', focus: 'Black Caps & Cricket' },
  { ch: '53', name: 'Sky Sport 3', focus: 'Premier League & Football' },
  { ch: '54', name: 'Sky Sport 4', focus: 'NRL & Warriors' },
  { ch: '55', name: 'Sky Sport 5', focus: 'Netball & Motorsport' },
  { ch: '56', name: 'Sky Sport 6', focus: 'Golf & Tennis' },
  { ch: '57', name: 'Sky Sport 7', focus: 'Live Overflow / UFC' },
  { ch: '60', name: 'ESPN', focus: 'NBA, NFL & US Sports' },
  { ch: '62', name: 'Trackside 1', focus: 'NZ Thoroughbred, Harness & Dogs' },
  { ch: '63', name: 'Trackside 2', focus: 'AUS & International Racing' },
];

const getLanBase = () => {
  if (typeof window === 'undefined') return 'http://localhost:5000';
  const h = window.location.hostname;
  return !h || h === 'localhost' || h === '127.0.0.1' ? 'http://localhost:5000' : `http://${h}:5000`;
};

const assignTracksideChannel = (meeting: any): 'Trackside 1' | 'Trackside 2' => {
  const country = (meeting.country || '').toUpperCase();
  if (country === 'NZL' || country === 'NZ') return 'Trackside 1';
  return 'Trackside 2';
};

const formatDateYMD = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const formatNZTime = (isoOrDate: string | Date) => {
  const d = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  if (isNaN(d.getTime())) return '--:--';
  return d.toLocaleTimeString('en-NZ', { hour: '2-digit', minute: '2-digit', hour12: false });
};

const TVScheduleView: React.FC<TVScheduleViewProps> = ({ schedule, onSave, onDelete }) => {
  const [activeTab, setActiveTab] = useState<'sky' | 'trackside' | 'calendar'>('sky');
  const [filterSport, setFilterSport] = useState<string>('All');
  const [filterDay, setFilterDay] = useState<'Today' | 'Tomorrow' | 'Week' | 'All'>('All');
  const [liveSkyItems, setLiveSkyItems] = useState<TVScheduleItem[]>([]);
  const [tabMeetings, setTabMeetings] = useState<TabMeeting[]>([]);
  const [selectedRaceDate, setSelectedRaceDate] = useState<string>(formatDateYMD(new Date()));
  const [tracksideFilter, setTracksideFilter] = useState<'ALL' | 'Trackside 1' | 'Trackside 2'>('ALL');
  const [raceCodeFilter, setRaceCodeFilter] = useState<'ALL' | 'T' | 'H' | 'G'>('ALL');
  const [countryFilter, setCountryFilter] = useState<'ALL' | 'NZL' | 'AUS'>('ALL');
  const [isSyncingSky, setIsSyncingSky] = useState(false);
  const [isSyncingTab, setIsSyncingTab] = useState(false);
  const [lastTabSync, setLastTabSync] = useState<Date | null>(null);
  const [tabError, setTabError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newItem, setNewItem] = useState<Partial<TVScheduleItem>>({
    isLive: true,
    sport: 'Rugby',
    channel: 'Sky Sport 1',
    startTime: new Date(),
    endTime: new Date(Date.now() + 2 * 60 * 60 * 1000),
  });

  // Fetch live TAB NZ meetings & Trackside 1/2 schedule
  const fetchTabMeetings = useCallback(async (dateYmd: string) => {
    setIsSyncingTab(true);
    setTabError(null);
    try {
      let json: any = null;
      // Try direct TAB NZ public affiliates API first
      try {
        const directUrl = `https://api.tab.co.nz/affiliates/v1/racing/meetings?enc=json&date_from=${dateYmd}&date_to=${dateYmd}&limit=200`;
        const res = await fetch(directUrl, { headers: { Accept: 'application/json' } });
        if (res.ok) json = await res.json();
      } catch {
        // Fallback to LAN backend proxy
      }

      if (!json) {
        const proxyRes = await fetch(`${getLanBase()}/api/tab/meetings?date_from=${dateYmd}&date_to=${dateYmd}`);
        if (proxyRes.ok) json = await proxyRes.json();
      }

      const rawMeetings = json?.data?.meetings || [];
      const mapped: TabMeeting[] = rawMeetings.map((m: any) => ({
        meeting: m.meeting,
        name: m.name,
        date: m.date,
        track_condition: m.track_condition,
        category: m.category,
        category_name: m.category_name || (m.category === 'T' ? 'Thoroughbred' : m.category === 'H' ? 'Harness' : 'Greyhound'),
        country: (m.country || 'INT').toUpperCase(),
        state: m.state,
        races: Array.isArray(m.races) ? m.races : [],
        tracksideChannel: assignTracksideChannel(m),
      }));

      // Prioritize NZL first, then AUS, then international
      mapped.sort((a, b) => {
        const rank = (c: string) => (c === 'NZL' ? 0 : c === 'AUS' ? 1 : 2);
        return rank(a.country) - rank(b.country) || a.name.localeCompare(b.name);
      });

      setTabMeetings(mapped);
      setLastTabSync(new Date());
    } catch {
      setTabError('Unable to reach TAB NZ live racing API. Check network or start CTOS backend server.');
    } finally {
      setIsSyncingTab(false);
    }
  }, []);

  // Fetch live Sky Sport / Major NZ Sports scoreboards
  const fetchLiveSkySports = useCallback(async () => {
    setIsSyncingSky(true);
    const collected: TVScheduleItem[] = [];
    try {
      // Try LAN backend aggregator first
      const res = await fetch(`${getLanBase()}/api/sky/sports`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.items)) {
          data.items.forEach((it: any) =>
            collected.push({
              ...it,
              startTime: new Date(it.startTime),
              endTime: new Date(it.endTime),
            })
          );
        }
      }
    } catch {
      // Direct browser fetch to public ESPN scoreboards
      const directFeeds = [
        { sport: 'Rugby', channel: 'Sky Sport 1', url: 'https://site.api.espn.com/apis/site/v2/sports/rugby/scoreboard' },
        { sport: 'League', channel: 'Sky Sport 4', url: 'https://site.api.espn.com/apis/site/v2/sports/rugby-league/3/scoreboard' },
        { sport: 'Football', channel: 'Sky Sport 3', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard' },
        { sport: 'Basketball', channel: 'ESPN', url: 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard' },
        { sport: 'UFC', channel: 'Sky Sport 7', url: 'https://site.api.espn.com/apis/site/v2/sports/mma/ufc/scoreboard' },
      ];
      await Promise.all(
        directFeeds.map(async (f) => {
          try {
            const r = await fetch(f.url);
            if (!r.ok) return;
            const json = await r.json();
            for (const ev of json.events || []) {
              const start = new Date(ev.date);
              if (isNaN(start.getTime())) continue;
              const comp = ev.competitions?.[0];
              const detail = comp?.status?.type?.shortDetail || '';
              collected.push({
                id: `sky-live-${ev.id}`,
                sport: f.sport as any,
                match: ev.name || ev.shortName || 'Live Fixture',
                channel: f.channel,
                startTime: start,
                endTime: new Date(start.getTime() + 2.5 * 60 * 60 * 1000),
                isLive: ev.status?.type?.state === 'in',
                notes: [json.leagues?.[0]?.name, detail].filter(Boolean).join(' · '),
              });
            }
          } catch {
            // ignore
          }
        })
      );
    }
    setLiveSkyItems(collected);
    setIsSyncingSky(false);
  }, []);

  useEffect(() => {
    fetchLiveSkySports();
    fetchTabMeetings(selectedRaceDate);
    const tabInterval = setInterval(() => fetchTabMeetings(selectedRaceDate), 60000);
    return () => clearInterval(tabInterval);
  }, [fetchLiveSkySports, fetchTabMeetings, selectedRaceDate]);

  // Combined Sky Sport fixtures (saved venue schedule + live synced sports)
  const combinedSkySchedule = useMemo(() => {
    const map = new Map<string, TVScheduleItem>();
    for (const it of liveSkyItems) map.set(it.id, it);
    for (const it of schedule) map.set(it.id, it);
    return Array.from(map.values()).sort(
      (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
    );
  }, [schedule, liveSkyItems]);

  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const weekAhead = new Date(today);
  weekAhead.setDate(today.getDate() + 7);

  const isSameDay = (d1: Date, d2: Date) =>
    d1.getDate() === d2.getDate() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getFullYear() === d2.getFullYear();

  const filteredSky = useMemo(() => {
    return combinedSkySchedule.filter((item) => {
      const dt = new Date(item.startTime);
      const matchesSport =
        filterSport === 'All' || (item.sport || '').toLowerCase() === filterSport.toLowerCase();
      let matchesDay = true;
      if (filterDay === 'Today') matchesDay = isSameDay(dt, today);
      else if (filterDay === 'Tomorrow') matchesDay = isSameDay(dt, tomorrow);
      else if (filterDay === 'Week') matchesDay = dt >= new Date(today.setHours(0, 0, 0, 0)) && dt <= weekAhead;
      return matchesSport && matchesDay;
    });
  }, [combinedSkySchedule, filterSport, filterDay]);

  // Next-to-Jump across all TAB meetings
  const nextToJumpRaces = useMemo(() => {
    const nowMs = Date.now();
    const list: {
      meetingName: string;
      country: string;
      category: string;
      channel: 'Trackside 1' | 'Trackside 2';
      race: TabRace;
      minsAway: number;
    }[] = [];

    for (const m of tabMeetings) {
      for (const r of m.races) {
        const t = new Date(r.start_time).getTime();
        if (isNaN(t)) continue;
        const minsAway = Math.round((t - nowMs) / 60000);
        if (minsAway >= -2 && r.status !== 'Final' && r.status !== 'Abandoned') {
          list.push({
            meetingName: m.name,
            country: m.country,
            category: m.category,
            channel: m.tracksideChannel,
            race: r,
            minsAway,
          });
        }
      }
    }
    list.sort((a, b) => a.minsAway - b.minsAway);
    return list.slice(0, 8);
  }, [tabMeetings]);

  const filteredMeetings = useMemo(() => {
    return tabMeetings.filter((m) => {
      if (tracksideFilter !== 'ALL' && m.tracksideChannel !== tracksideFilter) return false;
      if (raceCodeFilter !== 'ALL' && m.category !== raceCodeFilter) return false;
      if (countryFilter !== 'ALL' && m.country !== countryFilter) return false;
      return true;
    });
  }, [tabMeetings, tracksideFilter, raceCodeFilter, countryFilter]);

  const calendarDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() + i);
      return {
        ymd: formatDateYMD(d),
        label: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : d.toLocaleDateString('en-NZ', { weekday: 'short', day: 'numeric', month: 'short' }),
      };
    });
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.match || !newItem.channel || !newItem.startTime) return;
    const start = newItem.startTime instanceof Date ? newItem.startTime : new Date(newItem.startTime);
    onSave({
      id: `tv-${generateId()}`,
      sport: (newItem.sport as any) || 'Rugby',
      match: newItem.match.trim(),
      channel: newItem.channel,
      startTime: start,
      endTime: newItem.endTime
        ? newItem.endTime instanceof Date
          ? newItem.endTime
          : new Date(newItem.endTime)
        : new Date(start.getTime() + 2 * 60 * 60 * 1000),
      isLive: newItem.isLive ?? true,
      notes: newItem.notes?.trim() || undefined,
    });
    setIsModalOpen(false);
    setNewItem({ isLive: true, sport: 'Rugby', channel: 'Sky Sport 1', startTime: new Date() });
  };

  return (
    <div className="flex flex-col h-full bg-background text-foreground overflow-hidden">
      {/* Header Toolbar */}
      <div className="bg-card border-b border-border px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 flex-shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-sky-500/15 text-sky-500 flex items-center justify-center flex-shrink-0">
            <RiTvLine className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-foreground truncate">Sky Sport NZ & TAB Trackside</h1>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-sky-500/15 text-sky-400 whitespace-nowrap">
                <RiRadioLine className="w-3 h-3 animate-pulse" />
                Live Feeds
              </span>
            </div>
            <p className="text-xs text-muted-foreground truncate">
              Sky Sport 1–9 · ESPN · TAB Trackside 1 (Ch 62) & Trackside 2 (Ch 63) · Race Calendars
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-muted p-0.5 rounded-lg border border-border">
            <button
              onClick={() => setActiveTab('sky')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'sky' ? 'bg-primary text-primary-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Sky Sports ({filteredSky.length})
            </button>
            <button
              onClick={() => setActiveTab('trackside')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'trackside' ? 'bg-primary text-primary-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              TAB Trackside 1 & 2 ({tabMeetings.length})
            </button>
            <button
              onClick={() => setActiveTab('calendar')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'calendar' ? 'bg-primary text-primary-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Race Calendar
            </button>
          </div>

          <button
            onClick={() => {
              fetchLiveSkySports();
              fetchTabMeetings(selectedRaceDate);
            }}
            disabled={isSyncingSky || isSyncingTab}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-muted hover:bg-muted/80 border border-border text-xs font-semibold text-foreground disabled:opacity-50 whitespace-nowrap"
          >
            <RiRefreshLine className={`w-3.5 h-3.5 ${isSyncingSky || isSyncingTab ? 'animate-spin' : ''}`} />
            <span>Sync Live</span>
          </button>

          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold whitespace-nowrap"
          >
            <RiAddLine className="w-3.5 h-3.5" />
            <span>Add Fixture</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-5">
        <div className="max-w-[1640px] mx-auto space-y-5">
          {/* TAB 1: SKY SPORTS NZ */}
          {activeTab === 'sky' && (
            <>
              {/* Sky Sport & Trackside Channel Directory */}
              <div className="bg-card border border-border rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Sky NZ Sports & Racing Channel Lineup
                  </h2>
                  <a
                    href="https://www.sky.co.nz/tv-guide"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold text-primary hover:underline flex items-center gap-1 whitespace-nowrap"
                  >
                    <span>Sky TV Guide</span>
                    <RiExternalLinkLine className="w-3.5 h-3.5" />
                  </a>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
                  {SKY_CHANNELS.map((c) => {
                    const nextOnCh = combinedSkySchedule.find(
                      (s) => s.channel.toLowerCase().includes(c.name.toLowerCase())
                    );
                    return (
                      <div
                        key={c.ch}
                        className="p-2.5 rounded-lg bg-muted/40 border border-border flex flex-col justify-between min-w-0"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-foreground truncate">{c.name}</span>
                          <span className="px-1.5 py-0.5 rounded bg-background border border-border text-[10px] font-mono font-bold text-primary flex-shrink-0">
                            CH {c.ch}
                          </span>
                        </div>
                        <div className="text-[11px] text-muted-foreground truncate mt-1">
                          {nextOnCh ? nextOnCh.match : c.focus}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {['All', 'Rugby', 'League', 'Cricket', 'Football', 'UFC', 'Basketball'].map((sp) => (
                    <button
                      key={sp}
                      onClick={() => setFilterSport(sp)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                        filterSport === sp
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-card text-muted-foreground border-border hover:text-foreground'
                      }`}
                    >
                      {sp}
                    </button>
                  ))}
                </div>
                <div className="flex bg-muted p-0.5 rounded-lg border border-border">
                  {(['Today', 'Tomorrow', 'Week', 'All'] as const).map((d) => (
                    <button
                      key={d}
                      onClick={() => setFilterDay(d)}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                        filterDay === d ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              {/* Fixtures List */}
              {filteredSky.length === 0 ? (
                <div className="bg-card border border-border rounded-xl p-10 text-center space-y-2">
                  <RiTvLine className="w-8 h-8 text-muted-foreground mx-auto" />
                  <p className="text-sm font-semibold text-foreground">No fixtures found for this filter</p>
                  <p className="text-xs text-muted-foreground">
                    Switch to "All" or click "Sync Live" / "+ Add Fixture" to populate Sky Sport NZ events.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {filteredSky.map((item) => {
                    const dt = new Date(item.startTime);
                    return (
                      <div
                        key={item.id}
                        className="bg-card border border-border hover:border-primary/40 rounded-xl p-4 flex flex-col justify-between gap-3 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 mb-1">
                              <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-400 text-[10px] font-bold uppercase whitespace-nowrap">
                                {item.channel}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-muted text-muted-foreground text-[10px] font-semibold uppercase whitespace-nowrap">
                                {item.sport}
                              </span>
                              {item.isLive && (
                                <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-500 text-[10px] font-bold uppercase animate-pulse whitespace-nowrap">
                                  LIVE
                                </span>
                              )}
                            </div>
                            <h3 className="text-sm font-bold text-foreground truncate">{item.match}</h3>
                            {item.notes && (
                              <p className="text-xs text-muted-foreground mt-0.5 truncate">{item.notes}</p>
                            )}
                          </div>
                          {onDelete && !item.id.startsWith('sky-live-') && (
                            <button
                              onClick={() => onDelete(item.id)}
                              className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 flex-shrink-0"
                            >
                              <RiDeleteBinLine className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                        <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t border-border">
                          <span className="flex items-center gap-1 whitespace-nowrap">
                            <RiCalendarLine className="w-3.5 h-3.5" />
                            {dt.toLocaleDateString('en-NZ', { weekday: 'short', day: 'numeric', month: 'short' })}
                          </span>
                          <span className="font-mono font-bold text-foreground whitespace-nowrap">
                            {formatNZTime(dt)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* TAB 2: TAB TRACKSIDE 1 & 2 LIVE */}
          {activeTab === 'trackside' && (
            <>
              {/* Next-To-Jump Live Strip */}
              <div className="bg-card border border-border rounded-xl p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <RiFlagLine className="w-4 h-4 text-emerald-500" />
                    <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">
                      TAB NZ Next-To-Jump (Live from tab.co.nz)
                    </h2>
                    {lastTabSync && (
                      <span className="text-[11px] font-mono text-muted-foreground">
                        · {lastTabSync.getHours().toString().padStart(2, '0')}
                        <span className="animate-pulse">:</span>
                        {lastTabSync.getMinutes().toString().padStart(2, '0')}
                      </span>
                    )}
                  </div>
                  <a
                    href="https://www.tab.co.nz/racing"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold text-primary hover:underline flex items-center gap-1 whitespace-nowrap"
                  >
                    <span>Open TAB.co.nz</span>
                    <RiExternalLinkLine className="w-3.5 h-3.5" />
                  </a>
                </div>

                {tabError && (
                  <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-400 mb-3">
                    {tabError}
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
                  {nextToJumpRaces.length === 0 ? (
                    <div className="col-span-full py-4 text-center text-xs text-muted-foreground">
                      {isSyncingTab ? 'Loading live TAB NZ races...' : 'No imminent races in next-to-jump window.'}
                    </div>
                  ) : (
                    nextToJumpRaces.map((r) => (
                      <div
                        key={r.race.id}
                        className="p-2.5 rounded-lg bg-muted/50 border border-border flex flex-col justify-between min-w-0"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase whitespace-nowrap ${
                              r.channel === 'Trackside 1'
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : 'bg-amber-500/20 text-amber-400'
                            }`}
                          >
                            {r.channel === 'Trackside 1' ? 'TS1' : 'TS2'}
                          </span>
                          <span className="text-[10px] font-mono text-muted-foreground">R{r.race.race_number}</span>
                        </div>
                        <div className="text-xs font-bold text-foreground truncate mt-1">{r.meetingName}</div>
                        <div className="flex items-center justify-between mt-1.5">
                          <span className="text-[10px] text-muted-foreground">{r.country}</span>
                          <span
                            className={`text-xs font-mono font-bold tabular-nums ${
                              r.minsAway <= 5 ? 'text-rose-500 animate-pulse' : 'text-emerald-400'
                            }`}
                          >
                            {r.minsAway <= 0 ? 'JUMP' : `${r.minsAway}m`}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Trackside Filters */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex bg-muted p-0.5 rounded-lg border border-border">
                    {(['ALL', 'Trackside 1', 'Trackside 2'] as const).map((ch) => (
                      <button
                        key={ch}
                        onClick={() => setTracksideFilter(ch)}
                        className={`px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap ${
                          tracksideFilter === ch ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {ch === 'ALL' ? 'All Channels' : ch === 'Trackside 1' ? 'Trackside 1 (Ch 62)' : 'Trackside 2 (Ch 63)'}
                      </button>
                    ))}
                  </div>

                  <div className="flex bg-muted p-0.5 rounded-lg border border-border">
                    {[
                      { id: 'ALL', label: 'All Codes' },
                      { id: 'T', label: 'Thoroughbred' },
                      { id: 'H', label: 'Harness' },
                      { id: 'G', label: 'Greyhounds' },
                    ].map((code) => (
                      <button
                        key={code.id}
                        onClick={() => setRaceCodeFilter(code.id as any)}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap ${
                          raceCodeFilter === code.id ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {code.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex bg-muted p-0.5 rounded-lg border border-border">
                  {(['ALL', 'NZL', 'AUS'] as const).map((c) => (
                    <button
                      key={c}
                      onClick={() => setCountryFilter(c)}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap ${
                        countryFilter === c ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              {/* Meetings Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filteredMeetings.map((m) => (
                  <div key={m.meeting} className="bg-card border border-border rounded-xl overflow-hidden flex flex-col">
                    <div className="px-4 py-3 border-b border-border bg-muted/40 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold text-foreground truncate">{m.name}</h3>
                          <span className="px-1.5 py-0.5 rounded bg-muted border border-border text-[10px] font-bold text-muted-foreground">
                            {m.country}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap ${
                              m.tracksideChannel === 'Trackside 1'
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : 'bg-amber-500/15 text-amber-400'
                            }`}
                          >
                            {m.tracksideChannel} ({m.tracksideChannel === 'Trackside 1' ? 'Ch 62' : 'Ch 63'})
                          </span>
                        </div>
                        <div className="text-[11px] text-muted-foreground mt-0.5 whitespace-nowrap truncate">
                          {m.category_name} · {m.races.length} Races {m.track_condition ? `· Track: ${m.track_condition}` : ''}
                        </div>
                      </div>
                    </div>

                    <div className="p-3 grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-56 overflow-y-auto custom-scrollbar">
                      {m.races.map((r) => (
                        <div
                          key={r.id}
                          className={`px-2.5 py-1.5 rounded-lg border text-xs flex items-center justify-between gap-2 ${
                            r.status === 'Final'
                              ? 'bg-muted/20 border-border/40 text-muted-foreground'
                              : 'bg-muted/50 border-border text-foreground'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-bold truncate">R{r.race_number}</div>
                            <div className="text-[10px] text-muted-foreground truncate">
                              {r.distance ? `${r.distance}m` : r.status || 'Open'}
                            </div>
                          </div>
                          <span className="font-mono font-semibold text-[11px] whitespace-nowrap">
                            {formatNZTime(r.start_time)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* TAB 3: MULTI-DAY RACE CALENDAR */}
          {activeTab === 'calendar' && (
            <div className="space-y-4">
              <div className="bg-card border border-border rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {calendarDays.map((d) => (
                    <button
                      key={d.ymd}
                      onClick={() => setSelectedRaceDate(d.ymd)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                        selectedRaceDate === d.ymd
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-muted/50 text-muted-foreground border-border hover:text-foreground'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
                <input
                  type="date"
                  value={selectedRaceDate}
                  onChange={(e) => setSelectedRaceDate(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-muted border border-border text-xs font-mono text-foreground outline-none focus:border-primary"
                />
              </div>

              <div className="bg-card border border-border rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                  <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                    <RiTrophyLine className="w-4 h-4 text-amber-500" />
                    <span>TAB NZ Race Calendar — {selectedRaceDate}</span>
                  </h3>
                  <span className="text-xs text-muted-foreground">{tabMeetings.length} Meetings</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted/60 border-b border-border text-muted-foreground uppercase text-[10px]">
                      <tr>
                        <th className="px-4 py-2.5">Meeting</th>
                        <th className="px-4 py-2.5">Country</th>
                        <th className="px-4 py-2.5">Code</th>
                        <th className="px-4 py-2.5">Channel</th>
                        <th className="px-4 py-2.5">Track</th>
                        <th className="px-4 py-2.5">First Race</th>
                        <th className="px-4 py-2.5">Races</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {tabMeetings.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                            {isSyncingTab ? 'Loading race calendar...' : 'No TAB meetings published yet for this date.'}
                          </td>
                        </tr>
                      ) : (
                        tabMeetings.map((m) => (
                          <tr key={m.meeting} className="hover:bg-muted/40 transition-colors">
                            <td className="px-4 py-2.5 font-semibold text-foreground whitespace-nowrap">{m.name}</td>
                            <td className="px-4 py-2.5 font-mono text-muted-foreground whitespace-nowrap">{m.country}</td>
                            <td className="px-4 py-2.5 whitespace-nowrap">{m.category_name}</td>
                            <td className="px-4 py-2.5 whitespace-nowrap">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  m.tracksideChannel === 'Trackside 1'
                                    ? 'bg-emerald-500/15 text-emerald-400'
                                    : 'bg-amber-500/15 text-amber-400'
                                }`}
                              >
                                {m.tracksideChannel}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-muted-foreground whitespace-nowrap">{m.track_condition || '—'}</td>
                            <td className="px-4 py-2.5 font-mono whitespace-nowrap">
                              {m.races[0]?.start_time ? formatNZTime(m.races[0].start_time) : '—'}
                            </td>
                            <td className="px-4 py-2.5 font-mono font-bold whitespace-nowrap">{m.races.length}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add TV Fixture Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
              <h3 className="text-sm font-bold text-foreground">Add Sky Sport / TAB Fixture</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                <RiCloseLine className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-3.5">
              <div>
                <label className="text-[11px] font-semibold uppercase text-muted-foreground block mb-1">Match / Event</label>
                <input
                  required
                  value={newItem.match || ''}
                  onChange={(e) => setNewItem({ ...newItem, match: e.target.value })}
                  placeholder="e.g. Crusaders vs Blues"
                  className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-xs text-foreground outline-none focus:border-primary"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold uppercase text-muted-foreground block mb-1">Sport</label>
                  <select
                    value={newItem.sport || 'Rugby'}
                    onChange={(e) => setNewItem({ ...newItem, sport: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-xs text-foreground outline-none focus:border-primary"
                  >
                    <option value="Rugby">Rugby</option>
                    <option value="League">League</option>
                    <option value="Cricket">Cricket</option>
                    <option value="Football">Football</option>
                    <option value="UFC">UFC / Boxing</option>
                    <option value="Basketball">Basketball</option>
                    <option value="Racing">TAB Racing</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold uppercase text-muted-foreground block mb-1">Channel</label>
                  <select
                    value={newItem.channel || 'Sky Sport 1'}
                    onChange={(e) => setNewItem({ ...newItem, channel: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-xs text-foreground outline-none focus:border-primary"
                  >
                    {SKY_CHANNELS.map((c) => (
                      <option key={c.ch} value={c.name}>
                        {c.name} (Ch {c.ch})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase text-muted-foreground block mb-1">Kickoff / Start Time</label>
                <input
                  type="datetime-local"
                  required
                  onChange={(e) => setNewItem({ ...newItem, startTime: new Date(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-xs text-foreground outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase text-muted-foreground block mb-1">Screen / Audio Notes</label>
                <input
                  value={newItem.notes || ''}
                  onChange={(e) => setNewItem({ ...newItem, notes: e.target.value })}
                  placeholder="e.g. Main Bar Screen 1 + Audio"
                  className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-xs text-foreground outline-none focus:border-primary"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-muted text-xs font-semibold text-foreground"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold"
                >
                  Save Fixture
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TVScheduleView;
