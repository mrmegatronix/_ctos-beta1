import React, { useState, useEffect } from 'react';
import {
  AppMode,
  CalendarEvent,
  MaintenanceTask,
  StockItem,
  Booking,
  TeamMember,
  TVScheduleItem,
  EntertainmentEvent,
  AppModule,
  RosterShift,
  IncidentReport,
} from '../types';
import {
  RiGroupLine,
  RiCalendarLine,
  RiAlertLine,
  RiBookOpenLine,
  RiRestaurantLine,
  RiMusic2Line,
  RiTvLine,
  RiArchive2Line,
  RiComputerLine,
  RiShieldCheckLine,
  RiUmbrellaLine,
  RiTruckLine,
  RiClipboardLine,
  RiTimeLine,
  RiArrowRightUpLine,
  RiQrCodeLine,
  RiWrenchLine,
  RiMoneyDollarCircleLine,
  RiCheckDoubleLine,
  RiShoppingCartLine,
  RiFileTextLine,
} from '@remixicon/react';

interface DashboardViewProps {
  mode: AppMode;
  user: TeamMember;
  events: CalendarEvent[];
  entertainmentEvents?: EntertainmentEvent[];
  tasks: MaintenanceTask[];
  lowStock: StockItem[];
  bookings: Booking[];
  tvSchedule: TVScheduleItem[];
  shifts?: RosterShift[];
  incidents?: IncidentReport[];
  recipesCount?: number;
  onNavigate: (module: AppModule) => void;
}

const isSameCalendarDay = (a: Date, b: Date) =>
  a.getDate() === b.getDate() &&
  a.getMonth() === b.getMonth() &&
  a.getFullYear() === b.getFullYear();

const formatTimeShort = (d: Date | string) => {
  const dt = d instanceof Date ? d : new Date(d);
  if (isNaN(dt.getTime())) return '--:--';
  return dt.toLocaleTimeString('en-NZ', { hour: '2-digit', minute: '2-digit', hour12: false });
};

const DashboardView: React.FC<DashboardViewProps> = ({
  mode,
  user,
  events = [],
  entertainmentEvents = [],
  tasks = [],
  lowStock = [],
  bookings = [],
  tvSchedule = [],
  shifts = [],
  incidents = [],
  recipesCount = 0,
  onNavigate,
}) => {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const todaysEvents = events
    .filter((e) => isSameCalendarDay(new Date(e.start), now))
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

  const todaysEntertainment = entertainmentEvents.filter((e) =>
    isSameCalendarDay(new Date(e.date), now)
  );

  const todaysBookings = bookings.filter((b) =>
    isSameCalendarDay(new Date(b.date || (b as any).time || now), now)
  );

  const totalCoversToday = todaysBookings.reduce(
    (sum, b) => sum + ((b as any).partySize || b.guests || 2),
    0
  );

  const todaysTv = tvSchedule
    .filter((item) => isSameCalendarDay(new Date(item.startTime), now))
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  const todaysShifts = shifts.filter((s) => isSameCalendarDay(new Date(s.start), now));
  const openTasks = tasks.filter((t) => t.status !== 'completed');
  const openIncidents = incidents.filter((i) => i.status !== 'resolved');

  const foodLowStock = lowStock.filter(
    (i) => (i.productType || '').toLowerCase() === 'food'
  );
  const barLowStock = lowStock.filter(
    (i) => (i.productType || '').toLowerCase() !== 'food'
  );

  const dateLine = now.toLocaleDateString('en-NZ', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  // =========================================================================
  // BOH MODE — CHEF & KITCHEN ONLY (Zero TV, Zero TAB, Zero Buses, Zero Signage)
  // =========================================================================
  if (mode === 'BOH') {
    const kitchenLow = foodLowStock.length > 0 ? foodLowStock : lowStock;
    return (
      <div className="flex-1 h-full overflow-y-auto custom-scrollbar bg-background text-foreground">
        <div className="max-w-[1680px] mx-auto px-5 py-4 space-y-4">
          {/* Kitchen Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl font-bold tracking-tight text-foreground whitespace-nowrap">
                  Kitchen & Prep Hub
                </h1>
                <span className="px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider bg-amber-500/15 text-amber-500 border border-amber-500/25 whitespace-nowrap">
                  BOH · Kitchen
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5 whitespace-nowrap truncate">
                Chef on duty: {user.name} · {dateLine}
              </p>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                onClick={() => onNavigate('menus')}
                className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <RiQrCodeLine className="w-3.5 h-3.5" />
                <span>Allergens Matrix</span>
              </button>
              <button
                onClick={() => onNavigate('stock')}
                className="px-3 py-1.5 rounded-lg bg-card border border-border hover:border-primary/50 text-xs font-semibold text-foreground flex items-center gap-1.5 whitespace-nowrap"
              >
                <RiArchive2Line className="w-3.5 h-3.5 text-amber-500" />
                <span>Kitchen Stock</span>
              </button>
              <button
                onClick={() => onNavigate('recipes')}
                className="px-3 py-1.5 rounded-lg bg-card border border-border hover:border-primary/50 text-xs font-semibold text-foreground flex items-center gap-1.5 whitespace-nowrap"
              >
                <RiRestaurantLine className="w-3.5 h-3.5 text-emerald-500" />
                <span>Recipes</span>
              </button>
            </div>
          </div>

          {/* Kitchen KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <button
              onClick={() => onNavigate('bookings')}
              className="text-left bg-card border border-border hover:border-primary/40 rounded-xl px-4 py-3.5 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                  Covers Today
                </span>
                <RiRestaurantLine className="w-4 h-4 text-amber-500" />
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-bold text-foreground tabular-nums">{totalCoversToday}</span>
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  {todaysBookings.length} tables
                </span>
              </div>
            </button>

            <button
              onClick={() => onNavigate('stock')}
              className="text-left bg-card border border-border hover:border-primary/40 rounded-xl px-4 py-3.5 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                  Low Kitchen Stock
                </span>
                <RiAlertLine className={`w-4 h-4 ${kitchenLow.length > 0 ? 'text-rose-500' : 'text-emerald-500'}`} />
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-bold text-foreground tabular-nums">{kitchenLow.length}</span>
                <span className="text-xs text-muted-foreground whitespace-nowrap">Below par</span>
              </div>
            </button>

            <button
              onClick={() => onNavigate('recipes')}
              className="text-left bg-card border border-border hover:border-primary/40 rounded-xl px-4 py-3.5 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                  Recipe Specs
                </span>
                <RiBookOpenLine className="w-4 h-4 text-emerald-500" />
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-bold text-foreground tabular-nums">{recipesCount}</span>
                <span className="text-xs text-muted-foreground whitespace-nowrap">Active dishes</span>
              </div>
            </button>

            <button
              onClick={() => onNavigate('maintenance')}
              className="text-left bg-card border border-border hover:border-primary/40 rounded-xl px-4 py-3.5 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                  Equipment Issues
                </span>
                <RiWrenchLine className={`w-4 h-4 ${openTasks.length > 0 ? 'text-amber-500' : 'text-emerald-500'}`} />
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-bold text-foreground tabular-nums">{openTasks.length}</span>
                <span className="text-xs text-muted-foreground whitespace-nowrap">Open tickets</span>
              </div>
            </button>
          </div>

          {/* Kitchen Quick Tools */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {[
              { label: 'Allergens QR', sub: '1-tap matrix', module: 'menus' as AppModule, icon: <RiBookOpenLine className="w-4 h-4" />, accent: 'text-emerald-500 bg-emerald-500/10' },
              { label: 'Stock & Par', sub: 'Inline edit + QR', module: 'stock' as AppModule, icon: <RiArchive2Line className="w-4 h-4" />, accent: 'text-amber-500 bg-amber-500/10' },
              { label: 'Recipes', sub: 'Prep & plating', module: 'recipes' as AppModule, icon: <RiRestaurantLine className="w-4 h-4" />, accent: 'text-sky-500 bg-sky-500/10' },
              { label: 'Stocktake', sub: 'Count sheet', module: 'stocktake' as AppModule, icon: <RiClipboardLine className="w-4 h-4" />, accent: 'text-purple-500 bg-purple-500/10' },
              { label: 'Order Stock', sub: 'Purchase orders', module: 'ordering' as AppModule, icon: <RiShoppingCartLine className="w-4 h-4" />, accent: 'text-rose-500 bg-rose-500/10' },
              { label: 'Timeclock', sub: 'Kitchen punch', module: 'timeclock' as AppModule, icon: <RiTimeLine className="w-4 h-4" />, accent: 'text-teal-500 bg-teal-500/10' },
            ].map((act) => (
              <button
                key={act.module}
                onClick={() => onNavigate(act.module)}
                className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border hover:border-primary/50 hover:bg-muted/40 transition-all text-left min-w-0"
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${act.accent}`}>
                  {act.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-foreground truncate">{act.label}</div>
                  <div className="text-[11px] text-muted-foreground truncate">{act.sub}</div>
                </div>
              </button>
            ))}
          </div>

          {/* 3-Column Kitchen Operations Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Col 1: Service Covers & Dietary Notes */}
            <section className="bg-card border border-border rounded-xl flex flex-col overflow-hidden">
              <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  <RiRestaurantLine className="w-4 h-4 text-amber-500 flex-shrink-0" />
                  <h2 className="text-sm font-semibold text-foreground truncate">Today's Service Covers</h2>
                </div>
                <button onClick={() => onNavigate('bookings')} className="text-xs font-medium text-primary hover:underline flex items-center gap-0.5 whitespace-nowrap">
                  <span>All Bookings</span>
                  <RiArrowRightUpLine className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="p-3.5 space-y-2 flex-1 max-h-[380px] overflow-y-auto custom-scrollbar">
                {todaysBookings.length === 0 ? (
                  <div className="py-12 text-center text-xs text-muted-foreground">
                    No table bookings logged for today's service.
                  </div>
                ) : (
                  todaysBookings.map((b) => (
                    <div key={b.id} className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-muted/40 border border-border/60">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-foreground truncate">
                          {b.customerName || (b as any).name || 'Table Booking'}
                        </div>
                        <div className="text-[11px] text-muted-foreground truncate">
                          {b.notes || b.dietaryNotes || 'Standard service'}
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <div className="text-xs font-mono font-bold text-amber-500 whitespace-nowrap">
                          {(b as any).partySize || b.guests || 2} pax
                        </div>
                        <div className="text-[10px] font-mono text-muted-foreground whitespace-nowrap">
                          {b.time || formatTimeShort(b.date)}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* Col 2: Low Stock & Prep Reorder */}
            <section className="bg-card border border-border rounded-xl flex flex-col overflow-hidden">
              <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  <RiAlertLine className="w-4 h-4 text-rose-500 flex-shrink-0" />
                  <h2 className="text-sm font-semibold text-foreground truncate">Low Stock & Par Alerts</h2>
                </div>
                <button onClick={() => onNavigate('ordering')} className="text-xs font-medium text-primary hover:underline flex items-center gap-0.5 whitespace-nowrap">
                  <span>Order Stock</span>
                  <RiArrowRightUpLine className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="p-3.5 space-y-2 flex-1 max-h-[380px] overflow-y-auto custom-scrollbar">
                {kitchenLow.length === 0 ? (
                  <div className="py-12 text-center flex flex-col items-center gap-1.5">
                    <RiCheckDoubleLine className="w-6 h-6 text-emerald-500" />
                    <p className="text-xs text-muted-foreground">All kitchen stock is above par level.</p>
                  </div>
                ) : (
                  kitchenLow.slice(0, 10).map((item) => (
                    <div
                      key={item.id}
                      onClick={() => onNavigate('stock')}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-rose-500/8 border border-rose-500/20 hover:bg-rose-500/15 cursor-pointer transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-foreground truncate">{item.name}</div>
                        <div className="text-[11px] text-muted-foreground truncate">{item.category}</div>
                      </div>
                      <span className="text-xs font-mono font-bold text-rose-500 whitespace-nowrap">
                        {item.quantity} / {item.minLevel} {item.unit}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* Col 3: Kitchen Maintenance & Equipment */}
            <section className="bg-card border border-border rounded-xl flex flex-col overflow-hidden">
              <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  <RiWrenchLine className="w-4 h-4 text-amber-500 flex-shrink-0" />
                  <h2 className="text-sm font-semibold text-foreground truncate">Equipment & Maintenance</h2>
                </div>
                <button onClick={() => onNavigate('maintenance')} className="text-xs font-medium text-primary hover:underline flex items-center gap-0.5 whitespace-nowrap">
                  <span>Log Issue</span>
                  <RiArrowRightUpLine className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="p-3.5 space-y-2 flex-1 max-h-[380px] overflow-y-auto custom-scrollbar">
                {openTasks.length === 0 ? (
                  <div className="py-12 text-center flex flex-col items-center gap-1.5">
                    <RiCheckDoubleLine className="w-6 h-6 text-emerald-500" />
                    <p className="text-xs text-muted-foreground">All kitchen equipment operational.</p>
                  </div>
                ) : (
                  openTasks.slice(0, 8).map((t) => (
                    <div
                      key={t.id}
                      onClick={() => onNavigate('maintenance')}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-foreground truncate">{t.title}</div>
                        <div className="text-[11px] text-muted-foreground truncate">Priority: {t.priority}</div>
                      </div>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-amber-500/20 text-amber-500 whitespace-nowrap">
                        {t.status}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // FOH MODE — RESTAURANT & BAR OPERATIONS
  // =========================================================================
  if (mode === 'FOH') {
    const fohLow = barLowStock.length > 0 ? barLowStock : lowStock;
    return (
      <div className="flex-1 h-full overflow-y-auto custom-scrollbar bg-background text-foreground">
        <div className="max-w-[1680px] mx-auto px-5 py-4 space-y-4">
          {/* FOH Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl font-bold tracking-tight text-foreground whitespace-nowrap">
                  Restaurant & Bar Service Hub
                </h1>
                <span className="px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 whitespace-nowrap">
                  FOH · Floor & Bar
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5 whitespace-nowrap truncate">
                {user.name} ({user.role}) · {dateLine}
              </p>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                onClick={() => onNavigate('bookings')}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
              >
                <RiRestaurantLine className="w-3.5 h-3.5" />
                <span>Reservations</span>
              </button>
              <button
                onClick={() => onNavigate('menus')}
                className="px-3 py-1.5 rounded-lg bg-card border border-border hover:border-primary/50 text-xs font-semibold text-foreground flex items-center gap-1.5 whitespace-nowrap"
              >
                <RiQrCodeLine className="w-3.5 h-3.5 text-amber-500" />
                <span>Allergens QR</span>
              </button>
              <button
                onClick={() => onNavigate('tvschedule')}
                className="px-3 py-1.5 rounded-lg bg-card border border-border hover:border-primary/50 text-xs font-semibold text-foreground flex items-center gap-1.5 whitespace-nowrap"
              >
                <RiTvLine className="w-3.5 h-3.5 text-sky-500" />
                <span>Sky & TAB</span>
              </button>
              <button
                onClick={() => onNavigate('transport')}
                className="px-3 py-1.5 rounded-lg bg-card border border-border hover:border-primary/50 text-xs font-semibold text-foreground flex items-center gap-1.5 whitespace-nowrap"
              >
                <RiTruckLine className="w-3.5 h-3.5 text-emerald-500" />
                <span>CT-TRIP Bus</span>
              </button>
            </div>
          </div>

          {/* FOH KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <button onClick={() => onNavigate('bookings')} className="text-left bg-card border border-border hover:border-primary/40 rounded-xl px-4 py-3.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap">Bookings Today</span>
                <RiRestaurantLine className="w-4 h-4 text-emerald-500" />
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-bold text-foreground tabular-nums">{todaysBookings.length}</span>
                <span className="text-xs text-muted-foreground whitespace-nowrap">{totalCoversToday} covers</span>
              </div>
            </button>

            <button onClick={() => onNavigate('stock')} className="text-left bg-card border border-border hover:border-primary/40 rounded-xl px-4 py-3.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap">Bar Low Stock</span>
                <RiAlertLine className={`w-4 h-4 ${fohLow.length > 0 ? 'text-rose-500' : 'text-emerald-500'}`} />
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-bold text-foreground tabular-nums">{fohLow.length}</span>
                <span className="text-xs text-muted-foreground whitespace-nowrap">Needs restock</span>
              </div>
            </button>

            <button onClick={() => onNavigate('tvschedule')} className="text-left bg-card border border-border hover:border-primary/40 rounded-xl px-4 py-3.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap">Live TV & Gigs</span>
                <RiTvLine className="w-4 h-4 text-sky-500" />
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-bold text-foreground tabular-nums">{todaysTv.length + todaysEntertainment.length}</span>
                <span className="text-xs text-muted-foreground whitespace-nowrap">Sky / TAB / Music</span>
              </div>
            </button>

            <button onClick={() => onNavigate('roster')} className="text-left bg-card border border-border hover:border-primary/40 rounded-xl px-4 py-3.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap">On Shift Today</span>
                <RiGroupLine className="w-4 h-4 text-indigo-400" />
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-bold text-foreground tabular-nums">{todaysShifts.length}</span>
                <span className="text-xs text-muted-foreground whitespace-nowrap">{openIncidents.length} incidents</span>
              </div>
            </button>
          </div>

          {/* FOH Quick Tools */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {[
              { label: 'POS System', sub: 'Tevalis', module: 'pos' as AppModule, icon: <RiComputerLine className="w-4 h-4" />, accent: 'text-sky-500 bg-sky-500/10' },
              { label: 'Allergens QR', sub: 'Guest lookup', module: 'menus' as AppModule, icon: <RiQrCodeLine className="w-4 h-4" />, accent: 'text-amber-500 bg-amber-500/10' },
              { label: 'Sky & TAB', sub: 'Trackside 1 & 2', module: 'tvschedule' as AppModule, icon: <RiTvLine className="w-4 h-4" />, accent: 'text-indigo-400 bg-indigo-500/10' },
              { label: 'CT-TRIP Bus', sub: 'Guest departures', module: 'transport' as AppModule, icon: <RiTruckLine className="w-4 h-4" />, accent: 'text-emerald-500 bg-emerald-500/10' },
              { label: 'Timeclock', sub: 'Staff punch', module: 'timeclock' as AppModule, icon: <RiTimeLine className="w-4 h-4" />, accent: 'text-teal-500 bg-teal-500/10' },
              { label: 'Lost & Found', sub: 'Guest items', module: 'lostfound' as AppModule, icon: <RiUmbrellaLine className="w-4 h-4" />, accent: 'text-rose-500 bg-rose-500/10' },
            ].map((act) => (
              <button
                key={act.module}
                onClick={() => onNavigate(act.module)}
                className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border hover:border-primary/50 hover:bg-muted/40 transition-all text-left min-w-0"
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${act.accent}`}>
                  {act.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-foreground truncate">{act.label}</div>
                  <div className="text-[11px] text-muted-foreground truncate">{act.sub}</div>
                </div>
              </button>
            ))}
          </div>

          {/* 3-Column FOH Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Col 1: Today's Reservations */}
            <section className="bg-card border border-border rounded-xl flex flex-col overflow-hidden">
              <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  <RiRestaurantLine className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                  <h2 className="text-sm font-semibold text-foreground truncate">Today's Reservations</h2>
                </div>
                <button onClick={() => onNavigate('bookings')} className="text-xs font-medium text-primary hover:underline flex items-center gap-0.5 whitespace-nowrap">
                  <span>Manage</span>
                  <RiArrowRightUpLine className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="p-3.5 space-y-2 flex-1 max-h-[360px] overflow-y-auto custom-scrollbar">
                {todaysBookings.length === 0 ? (
                  <div className="py-12 text-center text-xs text-muted-foreground">No table reservations logged today.</div>
                ) : (
                  todaysBookings.map((b) => (
                    <div key={b.id} className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-muted/40 border border-border/60">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-foreground truncate">{b.customerName || (b as any).name}</div>
                        <div className="text-[11px] text-muted-foreground truncate">{b.notes || 'Dining'}</div>
                      </div>
                      <span className="text-xs font-mono font-bold text-emerald-400 whitespace-nowrap">
                        {(b as any).partySize || b.guests || 2} pax · {b.time || formatTimeShort(b.date)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* Col 2: Bar TVs, TAB & Live Music */}
            <section className="bg-card border border-border rounded-xl flex flex-col overflow-hidden">
              <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  <RiTvLine className="w-4 h-4 text-sky-500 flex-shrink-0" />
                  <h2 className="text-sm font-semibold text-foreground truncate">Bar TVs, TAB & Entertainment</h2>
                </div>
                <button onClick={() => onNavigate('tvschedule')} className="text-xs font-medium text-primary hover:underline flex items-center gap-0.5 whitespace-nowrap">
                  <span>TV Guide</span>
                  <RiArrowRightUpLine className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="p-3.5 space-y-2 flex-1 max-h-[360px] overflow-y-auto custom-scrollbar">
                {todaysTv.length === 0 && todaysEntertainment.length === 0 ? (
                  <div className="py-10 text-center">
                    <p className="text-xs text-muted-foreground">Open TV Guide for live Sky Sport NZ & TAB Trackside 1/2.</p>
                    <button onClick={() => onNavigate('tvschedule')} className="mt-2.5 px-3 py-1.5 rounded-lg bg-primary/15 text-primary text-xs font-semibold">
                      Open Sky & TAB Live
                    </button>
                  </div>
                ) : (
                  <>
                    {todaysEntertainment.map((ent) => (
                      <div key={ent.id} onClick={() => onNavigate('entertainment')} className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-purple-500/10 border border-purple-500/20 cursor-pointer">
                        <div className="flex items-center gap-2 min-w-0">
                          <RiMusic2Line className="w-4 h-4 text-purple-400 flex-shrink-0" />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-foreground truncate">{ent.artist || ent.title}</div>
                            <div className="text-[11px] text-muted-foreground truncate">{ent.stage || 'Main Bar'}</div>
                          </div>
                        </div>
                        <span className="text-xs font-mono font-semibold text-purple-400 whitespace-nowrap">{ent.startTime || 'Live'}</span>
                      </div>
                    ))}
                    {todaysTv.slice(0, 6).map((tv) => (
                      <div key={tv.id} onClick={() => onNavigate('tvschedule')} className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-muted/40 border border-border/60 cursor-pointer">
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-foreground truncate">{tv.match}</div>
                          <div className="text-[11px] text-muted-foreground truncate">{tv.channel} · {tv.sport}</div>
                        </div>
                        <span className="text-xs font-mono font-bold text-sky-400 whitespace-nowrap">{formatTimeShort(tv.startTime)}</span>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </section>

            {/* Col 3: Bar Restock & Floor Incidents */}
            <section className="bg-card border border-border rounded-xl flex flex-col overflow-hidden">
              <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  <RiShieldCheckLine className="w-4 h-4 text-rose-500 flex-shrink-0" />
                  <h2 className="text-sm font-semibold text-foreground truncate">Bar Restock & Floor Queue</h2>
                </div>
                <button onClick={() => onNavigate('stock')} className="text-xs font-medium text-primary hover:underline flex items-center gap-0.5 whitespace-nowrap">
                  <span>Bar Stock</span>
                  <RiArrowRightUpLine className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="p-3.5 space-y-2 flex-1 max-h-[360px] overflow-y-auto custom-scrollbar">
                {fohLow.length === 0 && openIncidents.length === 0 ? (
                  <div className="py-12 text-center flex flex-col items-center gap-1.5">
                    <RiCheckDoubleLine className="w-6 h-6 text-emerald-500" />
                    <p className="text-xs text-muted-foreground">Bar stocked and zero open floor incidents.</p>
                  </div>
                ) : (
                  fohLow.slice(0, 8).map((item) => (
                    <div key={item.id} onClick={() => onNavigate('stock')} className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-rose-500/8 border border-rose-500/20 cursor-pointer">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-foreground truncate">{item.name}</div>
                        <div className="text-[11px] text-muted-foreground truncate">{item.category}</div>
                      </div>
                      <span className="text-xs font-mono font-bold text-rose-500 whitespace-nowrap">
                        {item.quantity} / {item.minLevel} {item.unit}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // OFFICE MODE — VENUE ADMIN & MANAGEMENT
  // =========================================================================
  return (
    <div className="flex-1 h-full overflow-y-auto custom-scrollbar bg-background text-foreground">
      <div className="max-w-[1680px] mx-auto px-5 py-4 space-y-4">
        {/* Office Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-bold tracking-tight text-foreground whitespace-nowrap">
                Venue Administration
              </h1>
              <span className="px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider bg-primary/15 text-primary border border-primary/25 whitespace-nowrap">
                OFFICE · Admin
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5 whitespace-nowrap truncate">
              Coasters Tavern · {user.name} ({user.role}) · {dateLine}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button onClick={() => onNavigate('calendar')} className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap">
              <RiCalendarLine className="w-3.5 h-3.5" />
              <span>_ct-DATE Calendar</span>
            </button>
            <button onClick={() => onNavigate('finance')} className="px-3 py-1.5 rounded-lg bg-card border border-border hover:border-primary/50 text-xs font-semibold text-foreground flex items-center gap-1.5 whitespace-nowrap">
              <RiMoneyDollarCircleLine className="w-3.5 h-3.5 text-emerald-500" />
              <span>Finance & Cash-Up</span>
            </button>
            <button onClick={() => onNavigate('roster')} className="px-3 py-1.5 rounded-lg bg-card border border-border hover:border-primary/50 text-xs font-semibold text-foreground flex items-center gap-1.5 whitespace-nowrap">
              <RiGroupLine className="w-3.5 h-3.5 text-sky-500" />
              <span>Rostering</span>
            </button>
            <button onClick={() => onNavigate('ordering')} className="px-3 py-1.5 rounded-lg bg-card border border-border hover:border-primary/50 text-xs font-semibold text-foreground flex items-center gap-1.5 whitespace-nowrap">
              <RiShoppingCartLine className="w-3.5 h-3.5 text-amber-500" />
              <span>Purchase Orders</span>
            </button>
          </div>
        </div>

        {/* Office KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <button onClick={() => onNavigate('calendar')} className="text-left bg-card border border-border hover:border-primary/40 rounded-xl px-4 py-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap">Venue Events Today</span>
              <RiCalendarLine className="w-4 h-4 text-sky-500" />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-foreground tabular-nums">{todaysEvents.length}</span>
              <span className="text-xs text-muted-foreground whitespace-nowrap">{todaysBookings.length} bookings</span>
            </div>
          </button>

          <button onClick={() => onNavigate('stock')} className="text-left bg-card border border-border hover:border-primary/40 rounded-xl px-4 py-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap">Low Stock Items</span>
              <RiAlertLine className={`w-4 h-4 ${lowStock.length > 0 ? 'text-rose-500' : 'text-emerald-500'}`} />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-foreground tabular-nums">{lowStock.length}</span>
              <span className="text-xs text-muted-foreground whitespace-nowrap">Across venue</span>
            </div>
          </button>

          <button onClick={() => onNavigate('roster')} className="text-left bg-card border border-border hover:border-primary/40 rounded-xl px-4 py-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap">Rostered Shifts</span>
              <RiGroupLine className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-foreground tabular-nums">{todaysShifts.length}</span>
              <span className="text-xs text-muted-foreground whitespace-nowrap">Scheduled today</span>
            </div>
          </button>

          <button onClick={() => onNavigate('maintenance')} className="text-left bg-card border border-border hover:border-primary/40 rounded-xl px-4 py-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap">Compliance & Ops</span>
              <RiWrenchLine className="w-4 h-4 text-amber-500" />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-foreground tabular-nums">{openTasks.length + openIncidents.length}</span>
              <span className="text-xs text-muted-foreground whitespace-nowrap">{openTasks.length} maint · {openIncidents.length} inc</span>
            </div>
          </button>
        </div>

        {/* Office Quick Admin Tools */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {[
            { label: 'Finance', sub: 'Cash-up & EOD', module: 'finance' as AppModule, icon: <RiMoneyDollarCircleLine className="w-4 h-4" />, accent: 'text-emerald-500 bg-emerald-500/10' },
            { label: 'Timesheets', sub: 'Payroll & hours', module: 'timesheets' as AppModule, icon: <RiClipboardLine className="w-4 h-4" />, accent: 'text-sky-500 bg-sky-500/10' },
            { label: 'Suppliers', sub: 'Vendors & POs', module: 'suppliers' as AppModule, icon: <RiTruckLine className="w-4 h-4" />, accent: 'text-amber-500 bg-amber-500/10' },
            { label: 'Stock & QR', sub: 'Inventory edit', module: 'stock' as AppModule, icon: <RiArchive2Line className="w-4 h-4" />, accent: 'text-purple-500 bg-purple-500/10' },
            { label: 'CT-Matrix', sub: 'Venue signage', module: 'ctmatrix' as AppModule, icon: <RiComputerLine className="w-4 h-4" />, accent: 'text-indigo-400 bg-indigo-500/10' },
            { label: 'Documents', sub: 'Filing cabinet', module: 'documents' as AppModule, icon: <RiFileTextLine className="w-4 h-4" />, accent: 'text-rose-500 bg-rose-500/10' },
          ].map((act) => (
            <button
              key={act.module}
              onClick={() => onNavigate(act.module)}
              className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border hover:border-primary/50 hover:bg-muted/40 transition-all text-left min-w-0"
            >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${act.accent}`}>
                {act.icon}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-foreground truncate">{act.label}</div>
                <div className="text-[11px] text-muted-foreground truncate">{act.sub}</div>
              </div>
            </button>
          ))}
        </div>

        {/* 3-Column Admin Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Col 1: Venue Calendar (_ct-DATE) */}
          <section className="bg-card border border-border rounded-xl flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <RiCalendarLine className="w-4 h-4 text-sky-500 flex-shrink-0" />
                <h2 className="text-sm font-semibold text-foreground truncate">Venue Calendar (_ct-DATE)</h2>
              </div>
              <button onClick={() => onNavigate('calendar')} className="text-xs font-medium text-primary hover:underline flex items-center gap-0.5 whitespace-nowrap">
                <span>Open Calendar</span>
                <RiArrowRightUpLine className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="p-3.5 space-y-2 flex-1 max-h-[340px] overflow-y-auto custom-scrollbar">
              {todaysEvents.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-xs text-muted-foreground">No calendar events logged for today.</p>
                  <button onClick={() => onNavigate('calendar')} className="mt-2 text-xs font-semibold text-primary hover:underline">
                    Sync coastersinfo@gmail.com
                  </button>
                </div>
              ) : (
                todaysEvents.map((ev) => (
                  <div key={ev.id} onClick={() => onNavigate('calendar')} className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-muted/40 border border-border/60 cursor-pointer">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-foreground truncate">{ev.title}</div>
                      <div className="text-[11px] text-muted-foreground truncate">{ev.location || 'Venue'}</div>
                    </div>
                    <span className="text-xs font-mono font-semibold text-primary whitespace-nowrap">{formatTimeShort(ev.start)}</span>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Col 2: Purchasing & Inventory Alerts */}
          <section className="bg-card border border-border rounded-xl flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <RiAlertLine className="w-4 h-4 text-rose-500 flex-shrink-0" />
                <h2 className="text-sm font-semibold text-foreground truncate">Purchasing & Low Stock</h2>
              </div>
              <button onClick={() => onNavigate('ordering')} className="text-xs font-medium text-primary hover:underline flex items-center gap-0.5 whitespace-nowrap">
                <span>Create PO</span>
                <RiArrowRightUpLine className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="p-3.5 space-y-2 flex-1 max-h-[340px] overflow-y-auto custom-scrollbar">
              {lowStock.length === 0 ? (
                <div className="py-10 text-center flex flex-col items-center gap-1.5">
                  <RiCheckDoubleLine className="w-6 h-6 text-emerald-500" />
                  <p className="text-xs text-muted-foreground">No items below par level.</p>
                </div>
              ) : (
                lowStock.slice(0, 7).map((item) => (
                  <div key={item.id} onClick={() => onNavigate('stock')} className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-rose-500/8 border border-rose-500/20 cursor-pointer">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-foreground truncate">{item.name}</div>
                      <div className="text-[11px] text-muted-foreground truncate">{item.category}</div>
                    </div>
                    <span className="text-xs font-mono font-bold text-rose-500 whitespace-nowrap">
                      {item.quantity} / {item.minLevel} {item.unit}
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Col 3: Maintenance & Incidents */}
          <section className="bg-card border border-border rounded-xl flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <RiWrenchLine className="w-4 h-4 text-amber-500 flex-shrink-0" />
                <h2 className="text-sm font-semibold text-foreground truncate">Maintenance & Compliance</h2>
              </div>
              <button onClick={() => onNavigate('maintenance')} className="text-xs font-medium text-primary hover:underline flex items-center gap-0.5 whitespace-nowrap">
                <span>View All</span>
                <RiArrowRightUpLine className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="p-3.5 space-y-2 flex-1 max-h-[340px] overflow-y-auto custom-scrollbar">
              {openTasks.length === 0 && openIncidents.length === 0 ? (
                <div className="py-10 text-center flex flex-col items-center gap-1.5">
                  <RiCheckDoubleLine className="w-6 h-6 text-emerald-500" />
                  <p className="text-xs text-muted-foreground">No open maintenance or incident reports.</p>
                </div>
              ) : (
                <>
                  {openTasks.slice(0, 5).map((t) => (
                    <div key={t.id} onClick={() => onNavigate('maintenance')} className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 cursor-pointer">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-foreground truncate">{t.title}</div>
                        <div className="text-[11px] text-muted-foreground truncate">Maintenance · {t.priority}</div>
                      </div>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-amber-500/20 text-amber-500 whitespace-nowrap">{t.status}</span>
                    </div>
                  ))}
                  {openIncidents.slice(0, 3).map((inc) => (
                    <div key={inc.id} onClick={() => onNavigate('incidents')} className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 cursor-pointer">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-foreground truncate">{inc.type || inc.title || 'Incident'}</div>
                        <div className="text-[11px] text-muted-foreground truncate">{inc.location || 'Venue'}</div>
                      </div>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-rose-500/20 text-rose-500 whitespace-nowrap">{inc.status}</span>
                    </div>
                  ))}
                </>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default DashboardView;
