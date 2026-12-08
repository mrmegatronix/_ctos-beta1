import React, { useState, useEffect, useCallback } from 'react';
import {
  RiBusLine,
  RiCarLine,
  RiMapPin2Line,
  RiPhoneLine,
  RiRefreshLine,
  RiExternalLinkLine,
  RiQrCodeLine,
  RiWalkLine,
  RiTimeLine,
  RiRadioLine,
} from '@remixicon/react';
import { MobileQRModal } from './MobileQRModal';

interface BusEta {
  route: string;
  destination: string;
  time: string;
  diffMins: number;
  timestamp: number;
}

interface BusStopDef {
  key: 'north' | 'south' | 'east' | 'west';
  id: string;
  name: string;
  road: string;
  distanceM: number;
  walkMin: number;
  routes: string[];
}

const CT_TRIP_STOPS: BusStopDef[] = [
  {
    key: 'north',
    id: '13347',
    name: 'Northbound',
    road: 'Main North Rd (West side)',
    distanceM: 115,
    walkMin: 2,
    routes: ['1', '95'],
  },
  {
    key: 'south',
    id: '15319',
    name: 'Southbound (To City)',
    road: 'Main North Rd (East side)',
    distanceM: 103,
    walkMin: 2,
    routes: ['1', '95'],
  },
  {
    key: 'east',
    id: '29195',
    name: 'Eastbound',
    road: 'Daniels Rd (North side)',
    distanceM: 35,
    walkMin: 1,
    routes: ['125'],
  },
  {
    key: 'west',
    id: '29900',
    name: 'Westbound',
    road: 'Daniels Rd (South side)',
    distanceM: 28,
    walkMin: 1,
    routes: ['125'],
  },
];

const METRO_API_KEY = 'ApiKey 5vgJIJQTkmeJXN7h2n9drK0UuqrSoWOW';

const getRouteBadgeStyle = (route: string) => {
  if (route === '1') return 'bg-sky-600 text-white';
  if (route === '95') return 'bg-emerald-600 text-white';
  if (route === '125') return 'bg-amber-500 text-slate-950';
  return 'bg-slate-600 text-white';
};

const getEtaTextColor = (diffMins: number) => {
  if (diffMins <= 2) return 'text-rose-500 animate-pulse';
  if (diffMins <= 5) return 'text-amber-500';
  if (diffMins <= 10) return 'text-emerald-400';
  return 'text-foreground';
};

const TransportView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'live' | 'map' | 'taxis'>('live');
  const [etasByStop, setEtasByStop] = useState<Record<string, BusEta[]>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [lastSynced, setLastSynced] = useState<Date | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showMobileQR, setShowMobileQR] = useState(false);

  const fetchLiveEtas = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    const timestamp = Math.floor(Date.now() / 1000);
    const nextData: Record<string, BusEta[]> = {};
    let anySuccess = false;

    await Promise.all(
      CT_TRIP_STOPS.map(async (stop) => {
        try {
          const url = `https://go.metroinfo.co.nz/mtbp/service/ui/eta/stop/Metro%20Canterbury%3A${stop.id}/${timestamp}/200?locale=en-gb`;
          const res = await fetch(url, {
            headers: { authorization: METRO_API_KEY },
          });
          if (!res.ok) {
            nextData[stop.key] = [];
            return;
          }
          anySuccess = true;
          const json = await res.json();
          const etas: BusEta[] = [];
          for (const routeTrips of Object.values(json) as any[]) {
            if (!Array.isArray(routeTrips)) continue;
            for (const trip of routeTrips) {
              const arrivalTime = new Date(trip.realtimeArrival || trip.scheduledArrival);
              const diffMins = Math.round((arrivalTime.getTime() - Date.now()) / 60000);
              if (diffMins >= 0) {
                const routeNum = (trip.routeId || '').split(':')[1]?.split('_')[0] || '?';
                let destName = trip.headSign;
                if (!destName) {
                  if (routeNum === '1') destName = stop.key === 'north' ? 'Rangiora' : 'City Centre';
                  else if (routeNum === '95') destName = stop.key === 'north' ? 'Pegasus' : 'City Centre';
                  else if (routeNum === '125') destName = stop.key === 'east' ? 'Redwood' : 'Westlake';
                  else destName = 'Metro Bus';
                }
                etas.push({
                  route: routeNum,
                  destination: destName.toUpperCase(),
                  time: diffMins === 0 ? 'DUE' : `${diffMins} min`,
                  diffMins,
                  timestamp: arrivalTime.getTime(),
                });
              }
            }
          }
          etas.sort((a, b) => a.timestamp - b.timestamp);
          nextData[stop.key] = etas.slice(0, 5);
        } catch {
          nextData[stop.key] = [];
        }
      })
    );

    setEtasByStop(nextData);
    if (anySuccess) {
      setLastSynced(new Date());
    } else {
      setErrorMsg('Metro Canterbury live feed temporarily unreachable. Use CT-TRIP Map or retry.');
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchLiveEtas();
    const interval = setInterval(fetchLiveEtas, 30000);
    return () => clearInterval(interval);
  }, [fetchLiveEtas]);

  return (
    <div className="flex flex-col h-full bg-background text-foreground overflow-hidden">
      {showMobileQR && (
        <MobileQRModal
          title="CT-TRIP Mobile Bus Arrivals"
          subtitle="Scan on phone for live bus departures from Coasters Tavern"
          moduleParam="transport"
          onClose={() => setShowMobileQR(false)}
        />
      )}

      {/* Header Bar */}
      <div className="bg-card border-b border-border px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 flex-shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center flex-shrink-0">
            <RiBusLine className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-foreground truncate">CT-TRIP Live Transport</h1>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-500/15 text-emerald-400 whitespace-nowrap">
                <RiRadioLine className="w-3 h-3 animate-pulse" />
                Metro Canterbury Live
              </span>
            </div>
            <div className="text-xs text-muted-foreground flex items-center gap-2 whitespace-nowrap">
              <span>4 Stops · Main North Rd & Daniels Rd</span>
              {lastSynced && (
                <>
                  <span>·</span>
                  <span className="font-mono">
                    Synced {lastSynced.getHours().toString().padStart(2, '0')}
                    <span className="animate-pulse">:</span>
                    {lastSynced.getMinutes().toString().padStart(2, '0')}
                    <span className="animate-pulse">:</span>
                    {lastSynced.getSeconds().toString().padStart(2, '0')}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-muted p-0.5 rounded-lg border border-border">
            <button
              onClick={() => setActiveTab('live')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'live' ? 'bg-primary text-primary-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Live Arrivals
            </button>
            <button
              onClick={() => setActiveTab('map')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'map' ? 'bg-primary text-primary-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              CT-TRIP Map
            </button>
            <button
              onClick={() => setActiveTab('taxis')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'taxis' ? 'bg-primary text-primary-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Taxis & Shuttles
            </button>
          </div>

          <button
            onClick={() => setShowMobileQR(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25 text-xs font-semibold whitespace-nowrap"
          >
            <RiQrCodeLine className="w-3.5 h-3.5" />
            <span>Mobile QR</span>
          </button>

          <button
            onClick={fetchLiveEtas}
            disabled={isLoading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-muted hover:bg-muted/80 border border-border text-xs font-semibold text-foreground disabled:opacity-50 whitespace-nowrap"
          >
            <RiRefreshLine className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <a
            href="/ct-trip/index.html"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold whitespace-nowrap"
          >
            <RiExternalLinkLine className="w-3.5 h-3.5" />
            <span>Kiosk Fullscreen</span>
          </a>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-auto custom-scrollbar p-5">
        {activeTab === 'live' && (
          <div className="max-w-[1600px] mx-auto space-y-4">
            {errorMsg && (
              <div className="px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-400 font-medium">
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {CT_TRIP_STOPS.map((stop) => {
                const arrivals = etasByStop[stop.key] || [];
                return (
                  <div
                    key={stop.key}
                    className="bg-card border border-border rounded-xl overflow-hidden flex flex-col"
                  >
                    <div className="px-4 py-3 border-b border-border bg-muted/40 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <RiMapPin2Line className="w-4 h-4 text-primary flex-shrink-0" />
                          <h3 className="text-sm font-bold text-foreground truncate">{stop.name}</h3>
                          <span className="px-1.5 py-0.5 rounded bg-muted text-[10px] font-mono text-muted-foreground border border-border whitespace-nowrap">
                            Stop #{stop.id}
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5 flex items-center gap-2 whitespace-nowrap">
                          <span>{stop.road}</span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            <RiWalkLine className="w-3.5 h-3.5" />
                            {stop.distanceM}m ({stop.walkMin} min)
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        {stop.routes.map((r) => (
                          <span
                            key={r}
                            className={`px-2 py-0.5 rounded text-[11px] font-bold ${getRouteBadgeStyle(r)}`}
                          >
                            {r}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="p-3.5 space-y-2 flex-1">
                      {isLoading && arrivals.length === 0 ? (
                        <div className="py-6 text-center text-xs text-muted-foreground">
                          Fetching real-time Metro Canterbury arrivals...
                        </div>
                      ) : arrivals.length === 0 ? (
                        <div className="py-6 text-center text-xs text-muted-foreground">
                          No upcoming departures scheduled in the next window.
                        </div>
                      ) : (
                        arrivals.map((eta, i) => (
                          <div
                            key={`${stop.key}-${eta.route}-${i}`}
                            className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-muted/40 border border-border/60"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`w-9 text-center py-0.5 rounded font-bold text-xs flex-shrink-0 ${getRouteBadgeStyle(
                                  eta.route
                                )}`}
                              >
                                {eta.route}
                              </span>
                              <span className="text-xs font-semibold text-foreground truncate">
                                {eta.destination}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <RiTimeLine className="w-3.5 h-3.5 text-muted-foreground" />
                              <span className={`text-sm font-mono font-bold tabular-nums whitespace-nowrap ${getEtaTextColor(eta.diffMins)}`}>
                                {eta.time}
                              </span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'map' && (
          <div className="h-full min-h-[640px] bg-card border border-border rounded-xl overflow-hidden flex flex-col">
            <iframe
              src="/ct-trip/index.html"
              title="CT-TRIP Live Bus Map"
              className="w-full flex-1 border-0 bg-black"
            />
          </div>
        )}

        {activeTab === 'taxis' && (
          <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                name: 'Gold Band Taxis',
                subtitle: '24/7 Christchurch Fleet',
                accent: 'text-amber-500 bg-amber-500/10',
                numbers: [
                  { label: '(03) 379 5795', href: 'tel:033795795' },
                  { label: '0800 379 5795 (Free)', href: 'tel:08003795795' },
                ],
              },
              {
                name: 'Blue Star Taxis',
                subtitle: 'Local & Airport Transfers',
                accent: 'text-sky-500 bg-sky-500/10',
                numbers: [
                  { label: '(03) 379 9799', href: 'tel:033799799' },
                  { label: '0800 737 373 (Free)', href: 'tel:0800737373' },
                ],
              },
              {
                name: 'First Direct Taxis',
                subtitle: 'Christchurch Metro',
                accent: 'text-emerald-500 bg-emerald-500/10',
                numbers: [
                  { label: '(03) 377 5555', href: 'tel:033775555' },
                  { label: '0800 505 555 (Free)', href: 'tel:0800505555' },
                ],
              },
            ].map((taxi) => (
              <div
                key={taxi.name}
                className="bg-card border border-border rounded-xl p-5 flex flex-col justify-between space-y-4"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${taxi.accent}`}>
                    <RiCarLine className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-foreground">{taxi.name}</h3>
                    <p className="text-xs text-muted-foreground">{taxi.subtitle}</p>
                  </div>
                </div>
                <div className="space-y-2">
                  {taxi.numbers.map((n) => (
                    <a
                      key={n.href}
                      href={n.href}
                      className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg bg-muted hover:bg-muted/80 text-xs font-semibold text-foreground transition-colors"
                    >
                      <RiPhoneLine className="w-4 h-4 text-primary" />
                      <span>{n.label}</span>
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default TransportView;
