import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  RiCalendarLine,
  RiMenuLine,
  RiSettings3Line,
  RiMoonLine,
  RiSunLine,
  RiLogoutBoxLine,
  RiGroupLine,
  RiClipboardLine,
  RiRestaurantLine,
  RiArchiveLine,
  RiTruckLine,
  RiToolsLine,
  RiMusic2Line,
  RiGlobalLine,
  RiComputerLine,
  RiHomeLine,
  RiBookOpenLine,
  RiAlertLine,
  RiUmbrellaLine,
  RiTvLine,
  RiTimeLine,
  RiVipCrownLine,
  RiUploadCloudLine,
  RiDatabase2Line,
  RiShoppingCartLine,
  RiSearchLine,
  RiLoader4Line,
  RiMoneyDollarCircleLine,
  RiFileTextLine,
  RiPlayList2Line,
  RiCloseLine,
  RiSmartphoneLine,
  RiLock2Line,
} from '@remixicon/react';
import SkeletonScreen from './components/SkeletonScreen';
import { Button } from '@/components/ui/button';
import {
  TeamMember,
  CalendarEvent,
  UserProfile,
  AppModule,
  AppMode,
  RosterShift,
  StockItem,
  Booking,
  Supplier,
  MaintenanceTask,
  EntertainmentEvent,
  FunctionBooking,
  CashUpRecord,
  FileItem,
  LeaveRequest,
  Recipe,
  IncidentReport,
  LostItem,
  TVScheduleItem,
  TimesheetEntry,
  isMasterAdmin,
  isAdminOrAbove,
  Invoice,
  canAccessOffice,
  StocktakeSession,
  PurchaseOrder,
  TimePunch,
  BudgetTracker,
} from './types';
import MediaView from './components/MediaView';
import TimesheetsView from './components/TimesheetsView';
import { db } from './services/database';
import { startAutoSync } from './services/sheetSync';
import { startCsvSync } from './services/csvSync';
import { startHourlyPublicScan } from './services/publicSync';
import { PublicFolderUploadModal } from './components/PublicFolderUploadModal';
import { addDays, getStartOfWeek, formatDate, generateId } from './utils';
import {
  INITIAL_SHIFTS,
  INITIAL_SUPPLIERS,
  INITIAL_STOCK,
  INITIAL_MENUS,
  INITIAL_FINANCE,
  TEAM_MEMBERS,
} from './constants';
import EventModal from './components/EventModal';
import AIAssistant from './components/AIAssistant';
import DashboardView from './components/DashboardView';
import RosterView from './components/RosterView';
import StaffDirectory from './components/StaffDirectory';
import FinanceView from './components/FinanceView';
import BookingsView from './components/BookingsView';
import VenueInfoView from './components/VenueInfoView';
import TransportView from './components/TransportView';
import EntertainmentView from './components/EntertainmentView';
import FunctionsView from './components/FunctionsView';
import TVScheduleView from './components/TVScheduleView';
import SettingsView from './components/SettingsView';
import RecipesView from './components/RecipesView';
import StockView from './components/StockView';
import SuppliersView from './components/SuppliersView';
import MaintenanceView from './components/MaintenanceView';
import IncidentLogView from './components/IncidentLogView';
import LostAndFoundView from './components/LostAndFoundView';
import CTSCAppView from './components/CTSCAppView';
import POSView from './components/POSView';
import GeminiNotebookView from './components/GeminiNotebookView';
import CTMatrixControlView from './components/CTMatrixControlView';
import BrowserView from './components/BrowserView';
import DocumentsView from './components/DocumentsView';
import LoginScreen from './components/LoginScreen';
import AmbientScreensaver from './components/AmbientScreensaver';
import ActionToolbar from './components/ActionToolbar';
import WeatherView from './components/WeatherView';
import CalendarView from './components/CalendarView';
import CategoryHubView, { CategoryHubLink } from './components/CategoryHubView';
import EODSalesView from './components/EODSalesView';
import MenuView from './components/MenuView';
import MasterDataView from './components/MasterDataView';
import { parseNaturalLanguageCommand } from './services/geminiService';
import {
  initGoogleClient,
  handleGoogleLogin,
  importGoogleCalendarEvents,
  exportEventToGoogleCalendar,
  sendEmailViaGmail,
} from './services/googleService';
import { CTClockView } from './components/CTClockView';
import StocktakeView from './components/StocktakeView';
import OrderingView from './components/OrderingView';
import BudgetingView from './components/BudgetingView';

interface NavItem {
  id: AppModule;
  label: string;
  icon: React.ReactNode;
  badge?: number;
  badgeTone?: 'danger' | 'info';
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const MODULE_META: Record<string, { title: string; section: string }> = {
  dashboard: { title: 'Command Center', section: 'Overview' },
  calendar: { title: '_ct-DATE Venue Calendar', section: 'Events & Schedule' },
  bookings: { title: 'Table Reservations', section: 'Events & Schedule' },
  functions: { title: 'Private Functions', section: 'Events & Schedule' },
  entertainment: { title: 'Live Entertainment', section: 'Events & Schedule' },
  tvschedule: { title: 'Sky Sport & TAB Trackside', section: 'Venue & Displays' },
  transport: { title: 'Local Transport (CT-TRIP)', section: 'Venue & Displays' },
  stock: { title: 'Stock & Inventory', section: 'Inventory & Kitchen' },
  menus: { title: 'Menus & Allergens', section: 'Inventory & Kitchen' },
  recipes: { title: 'Recipes & Specs', section: 'Inventory & Kitchen' },
  stocktake: { title: 'Stocktaking', section: 'Inventory & Kitchen' },
  ordering: { title: 'Purchase Orders', section: 'Inventory & Kitchen' },
  suppliers: { title: 'Suppliers', section: 'Inventory & Kitchen' },
  staff: { title: 'Team Directory', section: 'People & Labour' },
  roster: { title: 'Staff Roster', section: 'People & Labour' },
  timeclock: { title: 'CT-Clock Timeclock', section: 'People & Labour' },
  timesheets: { title: 'Timesheets', section: 'People & Labour' },
  finance: { title: 'Finance & Cash-Up', section: 'Office & Finance' },
  eodsales: { title: 'EOD Sales', section: 'Office & Finance' },
  budgeting: { title: 'Budgeting', section: 'Office & Finance' },
  pos: { title: 'POS System', section: 'Floor Operations' },
  ctmatrix: { title: 'CT-Matrix Signage', section: 'Venue & Displays' },
  ctsc: { title: 'CTSC Console', section: 'Venue & Displays' },
  media: { title: 'Adverts & Media', section: 'Venue & Displays' },
  incidents: { title: 'Incident Log', section: 'Compliance & Ops' },
  maintenance: { title: 'Maintenance', section: 'Compliance & Ops' },
  lostfound: { title: 'Lost & Found', section: 'Compliance & Ops' },
  documents: { title: 'Documents', section: 'Compliance & Ops' },
  venueinfo: { title: 'Venue Info', section: 'Venue & Displays' },
  settings: { title: 'System & Permissions', section: 'Master Admin' },
  masterdata: { title: 'Master Data Editor', section: 'Master Admin' },
};

const CTLogoMark: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 40 40" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="40" height="40" rx="10" fill="#0B1120" />
    <rect x="1.5" y="1.5" width="37" height="37" rx="8.5" stroke="#D4AF37" strokeWidth="1.5" />
    <text x="50%" y="54%" dominantBaseline="middle" textAnchor="middle" fill="#D4AF37" fontFamily="Inter, system-ui, sans-serif" fontWeight="900" fontSize="16" letterSpacing="0.5">
      CT
    </text>
  </svg>
);

const App: React.FC = () => {
  const urlParams = useMemo(() => new URLSearchParams(window.location.search), []);
  const isMobileDirect = urlParams.get('mobile') === '1';
  const initialModuleParam = (urlParams.get('module') as AppModule | null) || 'dashboard';

  // Auth & Mode State
  const [currentUser, setCurrentUser] = useState<TeamMember | null>(null);
  const [appMode, setAppMode] = useState<AppMode>('OFFICE');

  // Navigation State
  const [currentModule, setCurrentModule] = useState<AppModule>(initialModuleParam);
  const [isSidebarOpen, setIsSidebarOpen] = useState(!isMobileDirect);
  const [stockFilter] = useState<{ type: string; group: string } | null>(null);
  const [quickSearch, setQuickSearch] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Loading State
  const [isLoading, setIsLoading] = useState(true);

  // Data State (Loaded from LAN API / Firestore — no mock TV/events)
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [shifts, setShifts] = useState<RosterShift[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [stockItems, setStockItems] = useState<StockItem[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>(INITIAL_SUPPLIERS);
  const [maintenanceTasks, setMaintenanceTasks] = useState<MaintenanceTask[]>([]);
  const [entertainmentEvents, setEntertainmentEvents] = useState<EntertainmentEvent[]>([]);
  const [functionBookings, setFunctionBookings] = useState<FunctionBooking[]>([]);
  const [financeRecords, setFinanceRecords] = useState<CashUpRecord[]>([]);
  const [, setInvoices] = useState<Invoice[]>([]);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [incidents, setIncidents] = useState<IncidentReport[]>([]);
  const [lostFound, setLostFound] = useState<LostItem[]>([]);
  const [tvSchedule, setTVSchedule] = useState<TVScheduleItem[]>([]);
  const [timesheetEntries, setTimesheetEntries] = useState<TimesheetEntry[]>([]);
  const [stocktakes, setStocktakes] = useState<StocktakeSession[]>([]);
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [, setTimePunches] = useState<TimePunch[]>([]);
  const [budgets, setBudgets] = useState<BudgetTracker[]>([]);
  const [menus, setMenus] = useState<any[]>(INITIAL_MENUS);
  const [, setEodSales] = useState<any[]>([]);

  const [currentCategoryHub] = useState<{
    title: string;
    description: string;
    links: CategoryHubLink[];
  } | null>(null);

  const [currentDate] = useState(new Date());

  // UI State
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = localStorage.getItem('isDarkMode');
    if (saved !== null) return saved === 'true';
    return true;
  });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPublicUploadOpen, setIsPublicUploadOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Partial<CalendarEvent> | undefined>(undefined);
  const [isAIProcessing, setIsAIProcessing] = useState(false);
  const [notification, setNotification] = useState<{
    message: string;
    type: 'success' | 'error' | 'warning';
  } | null>(null);
  const [, setIsImporting] = useState(false);
  const [googleUser, setGoogleUser] = useState<UserProfile | null>(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isViewLoading, setIsViewLoading] = useState(false);
  const [isAmbientActive, setIsAmbientActive] = useState(() => urlParams.get('screensaver') === '1');
  const [isSessionLocked, setIsSessionLocked] = useState(false);
  const [isQuickClockOpen, setIsQuickClockOpen] = useState(false);

  // 2-minute inactivity timer -> Ambient Screensaver
  useEffect(() => {
    if (!currentUser || isAmbientActive || isSessionLocked || isMobileDirect) return;

    const IDLE_TIMEOUT_MS = 2 * 60 * 1000;
    let idleTimer = window.setTimeout(() => {
      setIsAmbientActive(true);
    }, IDLE_TIMEOUT_MS);

    const resetIdleTimer = () => {
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        setIsAmbientActive(true);
      }, IDLE_TIMEOUT_MS);
    };

    const activityEvents: (keyof WindowEventMap)[] = [
      'mousemove',
      'mousedown',
      'keydown',
      'touchstart',
      'wheel',
      'scroll',
    ];

    activityEvents.forEach((ev) => window.addEventListener(ev, resetIdleTimer, { passive: true }));
    return () => {
      window.clearTimeout(idleTimer);
      activityEvents.forEach((ev) => window.removeEventListener(ev, resetIdleTimer));
    };
  }, [currentUser, isAmbientActive, isSessionLocked, isMobileDirect]);

  const handleWakeFromAmbient = () => {
    setIsAmbientActive(false);
    setIsSessionLocked(true);
  };

  const handleUnlockFromPin = (member: TeamMember) => {
    setCurrentUser(member);
    if (appMode === 'OFFICE' && !canAccessOffice(member)) {
      const fallbackMode: AppMode = ['Head Chef', 'Chef', 'Kitchen Hand'].includes(member.role) ? 'BOH' : 'FOH';
      setAppMode(fallbackMode);
    }
    setIsSessionLocked(false);
    setIsAmbientActive(false);
    showNotification(`Unlocked as ${member.name}`, 'success');
  };

  // Sync data-mode attribute for FOH / BOH / Office theme tokens
  useEffect(() => {
    const modeAttr = appMode.toLowerCase();
    document.documentElement.setAttribute('data-mode', modeAttr);
    localStorage.setItem('ctos_mode', modeAttr);
  }, [appMode]);

  // Clock tick
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Dark Mode side-effect
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('isDarkMode', String(isDarkMode));
  }, [isDarkMode]);

  // Ctrl+K Quick Jump
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 40);
      } else if (e.key === 'Escape' && isSearchOpen) {
        setIsSearchOpen(false);
        setQuickSearch('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSearchOpen]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Print light mode switch
  useEffect(() => {
    let wasDark = false;
    const handleBeforePrint = () => {
      wasDark = document.documentElement.classList.contains('dark');
      if (wasDark) document.documentElement.classList.remove('dark');
    };
    const handleAfterPrint = () => {
      if (wasDark) document.documentElement.classList.add('dark');
    };
    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, []);

  // Auto-sync services
  useEffect(() => {
    const syncInterval = startAutoSync(15);
    return () => clearInterval(syncInterval);
  }, []);

  useEffect(() => {
    const csvInterval = startCsvSync(15, (data) => {
      if (data.tvSchedule.length > 0) setTVSchedule(data.tvSchedule);
      if (data.entertainment.length > 0) setEntertainmentEvents(data.entertainment);
      if (data.events.length > 0) {
        setEvents((prev) => {
          const nonCsvEvents = prev.filter((e) => e.source !== 'google');
          return [...nonCsvEvents, ...data.events];
        });
      }
    });
    return () => clearInterval(csvInterval);
  }, []);

  useEffect(() => {
    startHourlyPublicScan();
    const handleSyncComplete = async () => {
      try {
        const [staffData, filesData, financeData, punchesData] = await Promise.all([
          db.getStaff(),
          db.getFiles(),
          db.getFinance(),
          db.getTimePunches(),
        ]);
        setTeamMembers(staffData);
        setFiles(filesData);
        setFinanceRecords(financeData);
        setTimePunches(punchesData);
      } catch (err) {
        console.warn('[App] Error refreshing data after public sync:', err);
      }
    };
    window.addEventListener('ctos:public-sync-completed', handleSyncComplete);
    return () => window.removeEventListener('ctos:public-sync-completed', handleSyncComplete);
  }, []);

  // Initial DB load
  useEffect(() => {
    const loadData = async () => {
      const timeout = (ms: number) =>
        new Promise((_, reject) => setTimeout(() => reject(new Error('DB timeout')), ms));

      try {
        await Promise.race([db.init(), timeout(8000)]);
        const [
          staffData,
          eventsData,
          shiftsData,
          leaveData,
          stockData,
          bookingsData,
          suppliersData,
          maintenanceData,
          entertainmentData,
          functionsData,
          financeData,
          filesData,
          recipesData,
          incidentsData,
          lostFoundData,
          tvData,
          stocktakeData,
          orderData,
          timePunchData,
          budgetData,
          menusData,
        ] = await Promise.race([
          Promise.all([
            db.getStaff(),
            db.getEvents(),
            db.getShifts(),
            db.getLeaveRequests(),
            db.getStock(),
            db.getBookings(),
            db.getSuppliers(),
            db.getMaintenance(),
            db.getEntertainment(),
            db.getFunctions(),
            db.getFinance(),
            db.getFiles(),
            db.getRecipes(),
            db.getIncidents(),
            db.getLostFound(),
            db.getTVSchedule(),
            db.getStocktakes(),
            db.getOrders(),
            db.getTimePunches(),
            db.getBudgets(),
            db.getMenus(),
          ]),
          timeout(8000) as Promise<never>,
        ]);

        const mergedMenus = [...menusData];
        for (const seedMenu of INITIAL_MENUS) {
          if (!mergedMenus.some((m) => m.id === seedMenu.id)) {
            mergedMenus.unshift(seedMenu);
          }
        }
        setMenus(mergedMenus);
        const mergedStaff = [...staffData];
        for (const seedMember of TEAM_MEMBERS) {
          const idx = mergedStaff.findIndex((m) => m.id === seedMember.id);
          if (idx === -1) {
            mergedStaff.push(seedMember);
          } else {
            // Always overlay masked contact fields + day/month birthday from seed (never keep raw PII)
            mergedStaff[idx] = {
              ...mergedStaff[idx],
              email: seedMember.email ?? mergedStaff[idx].email,
              phone: seedMember.phone ?? mergedStaff[idx].phone,
              birthday: seedMember.birthday ?? mergedStaff[idx].birthday,
            };
          }
        }
        const mergedShifts = [...shiftsData];
        for (const seedShift of INITIAL_SHIFTS) {
          if (!mergedShifts.some((s) => s.id === seedShift.id)) {
            mergedShifts.push(seedShift);
          }
        }
        setTeamMembers(mergedStaff);
        setEvents(eventsData);
        setShifts(mergedShifts);
        setLeaveRequests(leaveData);
        setStockItems(stockData.length > 0 ? stockData : INITIAL_STOCK);
        setBookings(bookingsData);
        setSuppliers(suppliersData.length > 0 ? suppliersData : INITIAL_SUPPLIERS);
        setMaintenanceTasks(maintenanceData);
        setEntertainmentEvents(entertainmentData);
        setFunctionBookings(functionsData);
        setFinanceRecords(financeData);
        setFiles(filesData);
        setRecipes(recipesData);
        setIncidents(incidentsData);
        setLostFound(lostFoundData);
        setTVSchedule(tvData);
        setStocktakes(stocktakeData);
        setOrders(orderData);
        setTimePunches(timePunchData);
        setBudgets(budgetData);
      } catch (err) {
        console.warn('[CTOS] Fallback to local operational dataset:', err);
        setTeamMembers(TEAM_MEMBERS);
        setEvents([]);
        setShifts(INITIAL_SHIFTS);
        setLeaveRequests([]);
        setStockItems(INITIAL_STOCK);
        setBookings([]);
        setSuppliers(INITIAL_SUPPLIERS);
        setMaintenanceTasks([]);
        setEntertainmentEvents([]);
        setFunctionBookings([]);
        setFinanceRecords(INITIAL_FINANCE);
        setFiles([]);
        setRecipes([]);
        setIncidents([]);
        setLostFound([]);
        setTVSchedule([]);
        setStocktakes([]);
        setOrders([]);
        setTimePunches([]);
        setBudgets([]);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
    initGoogleClient(() => console.log('Google Client initialized'));
  }, []);

  // Auto login on Pi / localhost / mobile QR link
  useEffect(() => {
    if (!isLoading && !currentUser && teamMembers.length > 0) {
      if (
        isMobileDirect ||
        window.location.hostname === '192.168.1.97' ||
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1' ||
        window.location.search.includes('autologin=true')
      ) {
        const adminUser = teamMembers.find((m) => m.id === 'admin-nikko') || teamMembers[0];
        if (adminUser) {
          handleLogin(adminUser);
        }
      }
    }
  }, [isLoading, teamMembers, currentUser, isMobileDirect]);

  const weekStart = useMemo(() => getStartOfWeek(currentDate), [currentDate]);
  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart]
  );
  const isFohMode = appMode === 'FOH';
  const lowStockCount = useMemo(
    () => (stockItems || []).filter((i) => i.quantity <= i.minLevel).length,
    [stockItems]
  );
  const openIncidentsCount = useMemo(
    () => (incidents || []).filter((i) => i.status !== 'resolved').length,
    [incidents]
  );

  // Navigation Groups (Flat, scannable VMS sidebar)
  const navGroups: NavGroup[] = useMemo(() => {
    if (appMode === 'FOH') {
      return [
        {
          title: 'Restaurant & Bar',
          items: [
            { id: 'dashboard', label: 'Service Hub', icon: <RiHomeLine className="w-4 h-4" /> },
            { id: 'bookings', label: 'Table Reservations', icon: <RiRestaurantLine className="w-4 h-4" /> },
            { id: 'menus', label: 'Menus & Allergens', icon: <RiBookOpenLine className="w-4 h-4" /> },
            { id: 'stock', label: 'Bar Stock & QR', icon: <RiArchiveLine className="w-4 h-4" />, badge: lowStockCount, badgeTone: 'danger' },
            { id: 'pos', label: 'POS System', icon: <RiComputerLine className="w-4 h-4" /> },
          ],
        },
        {
          title: 'Floor & Guest',
          items: [
            { id: 'tvschedule', label: 'Sky & TAB TV', icon: <RiTvLine className="w-4 h-4" /> },
            { id: 'transport', label: 'CT-TRIP Bus', icon: <RiTruckLine className="w-4 h-4" /> },
            { id: 'entertainment', label: 'Live Entertainment', icon: <RiMusic2Line className="w-4 h-4" /> },
            { id: 'venueinfo', label: 'Venue Info', icon: <RiGlobalLine className="w-4 h-4" /> },
          ],
        },
        {
          title: 'Shift & Floor Ops',
          items: [
            { id: 'timeclock', label: 'Timeclock', icon: <RiTimeLine className="w-4 h-4" /> },
            { id: 'roster', label: 'Staff Roster', icon: <RiGroupLine className="w-4 h-4" /> },
            { id: 'incidents', label: 'Incident Log', icon: <RiAlertLine className="w-4 h-4" />, badge: openIncidentsCount, badgeTone: 'danger' },
            { id: 'lostfound', label: 'Lost & Found', icon: <RiUmbrellaLine className="w-4 h-4" /> },
          ],
        },
      ];
    }

    if (appMode === 'BOH') {
      return [
        {
          title: 'Kitchen Service',
          items: [
            { id: 'dashboard', label: 'Kitchen Hub', icon: <RiHomeLine className="w-4 h-4" /> },
            { id: 'bookings', label: 'Covers & Bookings', icon: <RiRestaurantLine className="w-4 h-4" /> },
            { id: 'menus', label: 'Menus & Allergens', icon: <RiBookOpenLine className="w-4 h-4" /> },
            { id: 'recipes', label: 'Recipes & Specs', icon: <RiClipboardLine className="w-4 h-4" /> },
            { id: 'timeclock', label: 'Timeclock', icon: <RiTimeLine className="w-4 h-4" /> },
          ],
        },
        {
          title: 'Kitchen Inventory',
          items: [
            { id: 'stock', label: 'Kitchen Stock & QR', icon: <RiArchiveLine className="w-4 h-4" />, badge: lowStockCount, badgeTone: 'danger' },
            { id: 'stocktake', label: 'Stocktaking', icon: <RiClipboardLine className="w-4 h-4" /> },
            { id: 'ordering', label: 'Purchase Orders', icon: <RiShoppingCartLine className="w-4 h-4" /> },
            { id: 'suppliers', label: 'Suppliers', icon: <RiTruckLine className="w-4 h-4" /> },
            { id: 'maintenance', label: 'Equipment Repairs', icon: <RiToolsLine className="w-4 h-4" /> },
          ],
        },
      ];
    }

    // OFFICE MODE
    const groups: NavGroup[] = [
      {
        title: 'Overview',
        items: [
          { id: 'dashboard', label: 'Command Center', icon: <RiHomeLine className="w-4 h-4" /> },
          { id: 'calendar', label: '_ct-DATE Calendar', icon: <RiCalendarLine className="w-4 h-4" /> },
          { id: 'bookings', label: 'Reservations', icon: <RiRestaurantLine className="w-4 h-4" /> },
          { id: 'functions', label: 'Private Functions', icon: <RiPlayList2Line className="w-4 h-4" /> },
          { id: 'entertainment', label: 'Entertainment', icon: <RiMusic2Line className="w-4 h-4" /> },
        ],
      },
      {
        title: 'Inventory & Menu',
        items: [
          { id: 'stock', label: 'Stock & QR Edit', icon: <RiArchiveLine className="w-4 h-4" />, badge: lowStockCount, badgeTone: 'danger' },
          { id: 'menus', label: 'Menus & Allergens', icon: <RiBookOpenLine className="w-4 h-4" /> },
          { id: 'recipes', label: 'Recipes', icon: <RiRestaurantLine className="w-4 h-4" /> },
          { id: 'stocktake', label: 'Stocktaking', icon: <RiClipboardLine className="w-4 h-4" /> },
          { id: 'ordering', label: 'Purchase Orders', icon: <RiShoppingCartLine className="w-4 h-4" /> },
          { id: 'suppliers', label: 'Suppliers', icon: <RiTruckLine className="w-4 h-4" /> },
        ],
      },
      {
        title: 'Live Venue & Displays',
        items: [
          { id: 'tvschedule', label: 'Sky & TAB Trackside', icon: <RiTvLine className="w-4 h-4" /> },
          { id: 'transport', label: 'CT-TRIP Transport', icon: <RiTruckLine className="w-4 h-4" /> },
          { id: 'ctmatrix', label: 'CT-Matrix Signage', icon: <RiComputerLine className="w-4 h-4" /> },
          { id: 'media', label: 'Adverts & Media', icon: <RiPlayList2Line className="w-4 h-4" /> },
          { id: 'ctsc', label: 'CTSC Console', icon: <RiGlobalLine className="w-4 h-4" /> },
        ],
      },
      {
        title: 'People & Finance',
        items: [
          { id: 'staff', label: 'Team Directory', icon: <RiGroupLine className="w-4 h-4" /> },
          { id: 'roster', label: 'Rostering', icon: <RiCalendarLine className="w-4 h-4" /> },
          { id: 'timeclock', label: 'CT-Clock', icon: <RiTimeLine className="w-4 h-4" /> },
          { id: 'timesheets', label: 'Timesheets', icon: <RiClipboardLine className="w-4 h-4" /> },
          { id: 'finance', label: 'Finance & Cash-Up', icon: <RiMoneyDollarCircleLine className="w-4 h-4" /> },
          { id: 'eodsales', label: 'EOD Sales', icon: <RiFileTextLine className="w-4 h-4" /> },
          { id: 'budgeting', label: 'Budgets', icon: <RiMoneyDollarCircleLine className="w-4 h-4" /> },
        ],
      },
      {
        title: 'Compliance & Ops',
        items: [
          { id: 'incidents', label: 'Incident Log', icon: <RiAlertLine className="w-4 h-4" />, badge: openIncidentsCount, badgeTone: 'danger' },
          { id: 'maintenance', label: 'Maintenance', icon: <RiToolsLine className="w-4 h-4" /> },
          { id: 'lostfound', label: 'Lost & Found', icon: <RiUmbrellaLine className="w-4 h-4" /> },
          { id: 'documents', label: 'Documents', icon: <RiFileTextLine className="w-4 h-4" /> },
          { id: 'venueinfo', label: 'Venue Info', icon: <RiGlobalLine className="w-4 h-4" /> },
        ],
      },
    ];

    if (currentUser && isMasterAdmin(currentUser)) {
      groups.push({
        title: 'Master Admin',
        items: [
          { id: 'settings', label: 'System & Permissions', icon: <RiSettings3Line className="w-4 h-4" /> },
          { id: 'masterdata', label: 'Master Data', icon: <RiDatabase2Line className="w-4 h-4" /> },
        ],
      });
    }

    return groups;
  }, [appMode, currentUser, lowStockCount, openIncidentsCount]);

  const allNavItems = useMemo(() => navGroups.flatMap((g) => g.items), [navGroups]);
  const searchResults = useMemo(() => {
    if (!quickSearch.trim()) return allNavItems.slice(0, 8);
    const q = quickSearch.toLowerCase();
    return allNavItems.filter(
      (i) => i.label.toLowerCase().includes(q) || i.id.toLowerCase().includes(q)
    );
  }, [allNavItems, quickSearch]);

  // --- Handlers ---
  const triggerViewSkeleton = () => {
    setIsViewLoading(true);
    setTimeout(() => setIsViewLoading(false), 160);
  };

  const navigateModule = (mod: AppModule) => {
    if (mod !== currentModule) triggerViewSkeleton();
    setCurrentModule(mod);
    setIsSearchOpen(false);
    setQuickSearch('');
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  };

  const showNotification = (message: string, type: 'success' | 'error' | 'warning') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3500);
  };

  const setExplicitMode = (mode: AppMode) => {
    if (mode === 'OFFICE' && currentUser && !canAccessOffice(currentUser)) {
      showNotification('Access Denied: Office Mode restricted to Supervisors & Admins.', 'error');
      return;
    }
    setAppMode(mode);
    triggerViewSkeleton();
    showNotification(`Switched to ${mode} Mode`, 'success');
    setCurrentModule('dashboard');
  };

  const handleLogin = (member: TeamMember) => {
    setCurrentUser(member);
    let mode: AppMode = 'OFFICE';
    if (member.role === 'Front of House') mode = 'FOH';
    else if (['Head Chef', 'Chef', 'Kitchen Hand'].includes(member.role)) mode = 'BOH';
    setAppMode(mode);

    const params = new URLSearchParams(window.location.search);
    const urlModule = params.get('module') as AppModule | null;
    setCurrentModule(urlModule || 'dashboard');
    if (!isMobileDirect) showNotification(`Signed in as ${member.name}`, 'success');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setAppMode('OFFICE');
    setCurrentModule('dashboard');
  };

  const handleSaveTimesheet = async (entry: TimesheetEntry) => {
    setTimesheetEntries((prev) => [...prev, entry]);
    showNotification('Timesheet saved', 'success');
  };

  const handleGoogleSync = async () => {
    setIsImporting(true);
    try {
      if (!googleUser) {
        const userData = await handleGoogleLogin();
        setGoogleUser(userData);
        showNotification(`Connected to ${userData.email}`, 'success');
      }
      const importedEvents = await importGoogleCalendarEvents();
      const newEvents = [...events];
      let addedCount = 0;
      for (const imp of importedEvents) {
        if (!newEvents.some((e) => e.id === imp.id)) {
          newEvents.push(imp);
          await db.saveEvent(imp);
          addedCount++;
        }
      }
      setEvents(newEvents);
      showNotification(
        addedCount > 0 ? `Synced ${addedCount} events from coastersinfo@gmail.com` : 'Calendar is up to date',
        'success'
      );
    } catch {
      showNotification('Google Calendar OAuth not configured — use _ct-DATE ICS sync', 'warning');
    } finally {
      setIsImporting(false);
    }
  };

  // CRUD handlers
  const handleEventClick = (event: CalendarEvent) => {
    setEditingEvent(event);
    setIsModalOpen(true);
  };
  const handleCreateEvent = (initialStart?: Date) => {
    if (initialStart instanceof Date && !isNaN(initialStart.getTime())) {
      const end = new Date(initialStart.getTime() + 60 * 60 * 1000);
      setEditingEvent({ start: initialStart, end, attendeeIds: [] });
    } else {
      setEditingEvent(undefined);
    }
    setIsModalOpen(true);
  };
  const handleSaveEvent = async (event: CalendarEvent) => {
    await db.saveEvent(event);
    setEvents(await db.getEvents());
    if (googleUser && event.source !== 'google') {
      try {
        await exportEventToGoogleCalendar(event);
      } catch (err) {
        console.warn('Failed to export to Google Calendar', err);
      }
    }
    showNotification('Event saved', 'success');
  };
  const handleDeleteEvent = async (id: string) => {
    await db.deleteEvent(id);
    setEvents(await db.getEvents());
    showNotification('Event deleted', 'success');
  };

  const handleAddShift = async (
    day: Date,
    memberId: string,
    startTime: string,
    endTime: string,
    role: string
  ) => {
    if (currentUser?.role !== 'Admin' && currentUser?.role !== 'Duty Manager' && !isMasterAdmin(currentUser)) {
      showNotification('Only Managers can add shifts.', 'error');
      return;
    }
    const startParts = startTime.split(':');
    const start = new Date(day);
    start.setHours(parseInt(startParts[0], 10), parseInt(startParts[1], 10), 0, 0);
    const endParts = endTime.split(':');
    const end = new Date(day);
    end.setHours(parseInt(endParts[0], 10), parseInt(endParts[1], 10), 0, 0);
    if (end < start) end.setDate(end.getDate() + 1);

    await db.saveShift({ id: generateId(), staffId: memberId, start, end, role });
    setShifts(await db.getShifts());
    showNotification('Shift added', 'success');
  };

  const handleRequestLeave = async (req: LeaveRequest) => {
    await db.saveLeaveRequest(req);
    setLeaveRequests(await db.getLeaveRequests());
    showNotification('Leave request submitted', 'success');
  };

  const handleSaveBooking = async (booking: Booking) => {
    await db.saveBooking(booking);
    setBookings(await db.getBookings());
    showNotification('Reservation saved', 'success');
  };

  const handleDeleteBooking = async (id: string) => {
    await db.deleteBooking(id);
    setBookings(await db.getBookings());
    showNotification('Reservation deleted', 'success');
  };

  const handleSaveFile = async (file: FileItem) => {
    await db.saveFile(file);
    setFiles(await db.getFiles());
    showNotification('Filing cabinet updated', 'success');
  };

  const handleDeleteFile = async (id: string) => {
    await db.deleteFile(id);
    setFiles(await db.getFiles());
    showNotification('File deleted', 'success');
  };

  const handleSaveStaff = async (member: TeamMember) => {
    await db.saveStaff(member);
    setTeamMembers(await db.getStaff());
    showNotification('Staff profile saved', 'success');
  };

  const handleDeleteStaff = async (id: string) => {
    await db.deleteStaff(id);
    setTeamMembers(await db.getStaff());
    showNotification('Staff member deleted', 'success');
  };

  const handleSaveRecipe = async (recipe: Recipe) => {
    await db.saveRecipe(recipe);
    setRecipes(await db.getRecipes());
    showNotification('Recipe saved', 'success');
  };

  const handleDeleteRecipe = async (id: string) => {
    await db.deleteRecipe(id);
    setRecipes(await db.getRecipes());
    showNotification('Recipe deleted', 'success');
  };

  const handleSaveEntertainment = async (event: EntertainmentEvent) => {
    await db.saveEntertainment(event);
    setEntertainmentEvents(await db.getEntertainment());
    showNotification('Entertainment event saved', 'success');
  };

  const handleDeleteEntertainment = async (id: string) => {
    await db.deleteEntertainment(id);
    setEntertainmentEvents(await db.getEntertainment());
    showNotification('Entertainment event removed', 'success');
  };

  const handleSaveSupplier = async (supplier: Supplier) => {
    await db.saveSupplier(supplier);
    setSuppliers(await db.getSuppliers());
    showNotification('Supplier saved', 'success');
  };

  const handleDeleteSupplier = async (id: string) => {
    await db.deleteSupplier(id);
    setSuppliers(await db.getSuppliers());
    showNotification('Supplier removed', 'success');
  };

  const handleSaveStockItem = async (item: StockItem) => {
    await db.saveStock(item);
    setStockItems(await db.getStock());
    showNotification('Stock updated', 'success');
  };

  const handleUpdateStock = async (id: string, delta: number) => {
    const item = stockItems.find((i) => i.id === id);
    if (item) {
      await db.updateStock(id, Math.max(0, item.quantity + delta));
      setStockItems(await db.getStock());
    }
  };

  const handleSaveFunction = async (func: FunctionBooking) => {
    await db.saveFunction(func);
    setFunctionBookings(await db.getFunctions());
    showNotification('Function saved', 'success');
  };

  const handleSaveIncident = async (report: IncidentReport) => {
    await db.saveIncident(report);
    setIncidents(await db.getIncidents());
    showNotification('Incident logged', 'success');
  };

  const handleSaveLostItem = async (item: LostItem) => {
    await db.saveLostItem(item);
    setLostFound(await db.getLostFound());
    showNotification('Lost & Found updated', 'success');
  };

  const handleSaveTVSchedule = async (item: TVScheduleItem) => {
    await db.saveTVScheduleItem(item);
    setTVSchedule(await db.getTVSchedule());
    showNotification('TV listing saved', 'success');
  };

  const handleDeleteTVSchedule = async (id: string) => {
    await db.deleteTVScheduleItem(id);
    setTVSchedule(await db.getTVSchedule());
    showNotification('TV listing removed', 'success');
  };

  const handleSaveStocktake = async (session: StocktakeSession) => {
    await db.saveStocktake(session);
    for (const item of session.items) {
      if (item.variance !== 0) {
        await db.updateStock(item.stockId, item.actual);
        if (item.variance < 0) {
          await db.saveWastage({
            id: `wst-${Date.now()}-${item.stockId}`,
            date: session.date,
            stockId: item.stockId,
            stockName: item.stockName || '',
            quantity: Math.abs(item.variance),
            unit: item.unit || 'units',
            cost: Math.abs(item.varianceCost || 0),
            reason: 'spoilage',
            staffId: session.staffId,
            notes: `Stocktake variance adjustment (${item.variance})`,
            isDemo: session.isDemo,
          });
        }
      }
    }
    setStocktakes(await db.getStocktakes());
    setStockItems(await db.getStock());
    showNotification('Stocktake committed', 'success');
  };

  const handleSaveOrder = async (order: PurchaseOrder) => {
    if (order.status === 'sent' && googleUser) {
      const supplier = suppliers.find((s) => s.id === order.supplierId);
      if (supplier?.email) {
        try {
          await sendEmailViaGmail(
            supplier.email,
            `Purchase Order #${order.id.slice(-8).toUpperCase()} - Coasters Tavern`,
            `Hello ${supplier.contactPerson || supplier.name},\n\nPurchase Order Total: $${order.total.toFixed(2)}\n\nRegards,\nCoasters Tavern`
          );
          showNotification(`Order emailed to ${supplier.name}`, 'success');
        } catch {
          showNotification('Failed to email PO via Gmail', 'error');
        }
      }
    } else if (order.status === 'received') {
      const currentStock = await db.getStock();
      for (const item of order.items) {
        const stock = currentStock.find((s) => s.id === item.stockId);
        if (stock) {
          await db.saveStock({
            ...stock,
            quantity: stock.quantity + item.quantity,
            cost: item.unitPrice > 0 ? item.unitPrice : stock.cost,
          });
        }
      }
      setStockItems(await db.getStock());
      const invoiceNumber = order.invoiceNumber || `PO-${order.id.slice(-6).toUpperCase()}`;
      await db.saveInvoice({
        id: `inv-${Date.now()}`,
        invoiceNumber,
        supplierId: order.supplierId,
        date: order.receivedDate || new Date(),
        dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        amount: order.total,
        status: 'Approved',
        category: 'Food & Beverage',
        isDemo: order.isDemo,
      });
      setInvoices(await db.getInvoices());
    }
    await db.saveOrder(order);
    setOrders(await db.getOrders());
    showNotification('Purchase order saved', 'success');
  };

  const handleSaveBudget = async (budget: BudgetTracker) => {
    await db.saveBudget(budget);
    setBudgets(await db.getBudgets());
    showNotification('Budget saved', 'success');
  };

  const handleAICommand = async (command: string): Promise<string> => {
    setIsAIProcessing(true);
    try {
      const result = await parseNaturalLanguageCommand(command, events, teamMembers);
      if (result.action === 'CREATE' && result.eventData) {
        setEditingEvent(result.eventData);
        setIsModalOpen(true);
      } else if (result.action === 'UPDATE' && result.eventData && result.targetEventId) {
        const target = events.find((e) => e.id === result.targetEventId);
        if (target) {
          setEditingEvent({ ...target, ...result.eventData });
          setIsModalOpen(true);
        }
      } else if (result.action === 'DELETE' && result.targetEventId) {
        await db.deleteEvent(result.targetEventId);
        setEvents(await db.getEvents());
      }
      setIsAIProcessing(false);
      return result.responseMessage;
    } catch {
      setIsAIProcessing(false);
      return 'Unable to process command.';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background text-foreground">
        <div className="text-center space-y-3">
          <CTLogoMark className="w-14 h-14 mx-auto shadow-lg" />
          <div className="flex items-center justify-center gap-2 text-muted-foreground">
            <RiLoader4Line className="w-4 h-4 animate-spin text-primary" />
            <span className="text-xs font-semibold uppercase tracking-widest">Loading CTOS Venue Management</span>
          </div>
        </div>
      </div>
    );
  }

  const activeMeta = MODULE_META[currentModule] || { title: currentModule, section: 'CTOS' };

  const handleOpenQuickClock = () => {
    setIsQuickClockOpen(true);
  };

  if (isQuickClockOpen) {
    return (
      <div className="flex flex-col h-screen w-screen bg-background text-foreground overflow-hidden">
        <div className="h-12 px-4 border-b border-border bg-card flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2 text-xs font-bold text-foreground">
            <RiTimeLine className="w-4 h-4 text-emerald-500" />
            <span>CT-Clock Quick Punch Kiosk</span>
          </div>
          <button
            onClick={() => setIsQuickClockOpen(false)}
            className="px-3 py-1.5 rounded-lg bg-muted hover:bg-muted/80 border border-border text-xs font-semibold text-foreground whitespace-nowrap"
          >
            ← Back to {isAmbientActive ? 'Screensaver' : 'PIN Login'}
          </button>
        </div>
        <div className="flex-1 overflow-hidden">
          <CTClockView
            staff={teamMembers}
            currentUser={currentUser}
            mode={appMode}
            onPunchSuccess={(entry) => {
              if (entry && entry.clockIn) {
                setTimesheetEntries((prev) => [
                  {
                    id: `ts-${Date.now()}`,
                    employeeId: entry.employeeId!,
                    employeeName: entry.employeeName!,
                    date: entry.date!,
                    clockIn: entry.clockIn,
                    clockOut: entry.clockOut,
                    status: 'pending',
                    hourlyRate: entry.hourlyRate || 25,
                  },
                  ...prev,
                ]);
              }
            }}
          />
        </div>
      </div>
    );
  }

  if (isAmbientActive) {
    return (
      <AmbientScreensaver
        events={events}
        entertainmentEvents={entertainmentEvents}
        tasks={maintenanceTasks}
        lowStock={(stockItems || []).filter((i) => i.quantity <= i.minLevel)}
        incidents={incidents}
        leaveRequests={leaveRequests}
        bookings={bookings}
        onWake={handleWakeFromAmbient}
        onOpenCTClock={handleOpenQuickClock}
      />
    );
  }

  if (!currentUser) {
    return (
      <LoginScreen
        staff={teamMembers}
        onLogin={handleLogin}
        onOpenCTClock={handleOpenQuickClock}
      />
    );
  }

  if (isSessionLocked) {
    return (
      <LoginScreen
        staff={teamMembers}
        onLogin={handleUnlockFromPin}
        resumeLabel={activeMeta.title}
        onOpenCTClock={handleOpenQuickClock}
      />
    );
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground font-sans print:h-auto print:overflow-visible">
      {/* Toast Notification */}
      {notification && (
        <div
          className={`fixed top-3.5 right-5 z-50 px-4 py-2.5 rounded-lg shadow-xl text-xs font-semibold border flex items-center gap-2 ${
            notification.type === 'success'
              ? 'bg-emerald-600 text-white border-emerald-500'
              : notification.type === 'warning'
              ? 'bg-amber-600 text-white border-amber-500'
              : 'bg-rose-600 text-white border-rose-500'
          }`}
        >
          <span>{notification.message}</span>
        </div>
      )}

      {/* Quick Jump Palette (Ctrl+K) */}
      {isSearchOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-start justify-center pt-20 px-4"
          onClick={() => setIsSearchOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-card border border-border rounded-xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border">
              <RiSearchLine className="w-4 h-4 text-muted-foreground" />
              <input
                ref={searchInputRef}
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Jump to module (stock, allergens, tv, transport, calendar...)"
                className="flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
              />
              <button onClick={() => setIsSearchOpen(false)} className="text-muted-foreground hover:text-foreground">
                <RiCloseLine className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto p-2 space-y-0.5">
              {searchResults.map((item) => (
                <button
                  key={item.id}
                  onClick={() => navigateModule(item.id)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm hover:bg-muted text-left transition-colors"
                >
                  <span className="flex items-center gap-2.5 font-medium text-foreground">
                    <span className="text-muted-foreground">{item.icon}</span>
                    {item.label}
                  </span>
                  <span className="text-[11px] font-mono text-muted-foreground">{item.id}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Sidebar Backdrop */}
      {!isMobileDirect && isSidebarOpen && (
        <div
          onClick={() => setIsSidebarOpen(false)}
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
        />
      )}

      {/* Left Navigation Sidebar */}
      {!isMobileDirect && (
        <aside
          className={`fixed md:relative inset-y-0 left-0 z-40 md:z-20 flex flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border transition-all duration-200 flex-shrink-0 print:hidden ${
            isSidebarOpen ? 'w-60 translate-x-0' : '-translate-x-full md:translate-x-0 md:w-0 md:border-r-0 md:overflow-hidden'
          }`}
        >
          {/* Brand Header */}
          <div className="h-14 px-4 flex items-center justify-between border-b border-sidebar-border flex-shrink-0">
            <button
              onClick={() => navigateModule('dashboard')}
              className="flex items-center gap-2.5 min-w-0 text-left"
            >
              <CTLogoMark className="w-8 h-8 flex-shrink-0" />
              <div className="min-w-0">
                <div className="text-sm font-bold tracking-tight text-sidebar-foreground leading-none whitespace-nowrap">
                  CTOS <span className="text-[10px] font-semibold text-primary uppercase ml-0.5">VMS</span>
                </div>
                <div className="text-[10px] text-muted-foreground mt-0.5 whitespace-nowrap truncate">
                  Coasters Tavern
                </div>
              </div>
            </button>
            <span
              className={`w-2 h-2 rounded-full flex-shrink-0 ${isOnline ? 'bg-emerald-500' : 'bg-rose-500'}`}
              title={isOnline ? 'Online' : 'Offline'}
            />
          </div>

          {/* Nav Groups */}
          <nav className="flex-1 overflow-y-auto custom-scrollbar px-2.5 py-3 space-y-4">
            {navGroups.map((group) => (
              <div key={group.title}>
                <div className="px-2.5 mb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                  {group.title}
                </div>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const active = currentModule === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => navigateModule(item.id)}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-sidebar-primary text-sidebar-primary-foreground font-semibold shadow-xs'
                            : 'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span className="flex-shrink-0">{item.icon}</span>
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.badge !== undefined && item.badge > 0 && (
                          <span
                            className={`px-1.5 py-0.5 text-[10px] font-bold rounded-full tabular-nums flex-shrink-0 ${
                              active
                                ? 'bg-black/20 text-current'
                                : 'bg-rose-500/15 text-rose-500'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            {isMasterAdmin(currentUser) && (
              <div className="pt-1 border-t border-sidebar-border">
                <button
                  onClick={() => setIsPublicUploadOpen(true)}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-semibold text-amber-500 hover:bg-amber-500/10 transition-colors whitespace-nowrap"
                >
                  <RiUploadCloudLine className="w-4 h-4 flex-shrink-0" />
                  <span className="truncate">Upload Public Files</span>
                </button>
              </div>
            )}
          </nav>

          {/* Sidebar Footer User Chip */}
          <div className="p-3 border-t border-sidebar-border flex items-center justify-between gap-2 flex-shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-full bg-primary/15 text-primary font-bold text-xs flex items-center justify-center flex-shrink-0 border border-primary/30">
                {currentUser.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-sidebar-foreground truncate flex items-center gap-1">
                  <span className="truncate">{currentUser.name}</span>
                  {isMasterAdmin(currentUser) && <RiVipCrownLine className="w-3 h-3 text-amber-500 flex-shrink-0" />}
                </div>
                <div className="text-[10px] text-muted-foreground truncate">{currentUser.role}</div>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="p-1.5 rounded-md text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition-colors flex-shrink-0"
              title="Sign Out"
            >
              <RiLogoutBoxLine className="w-4 h-4" />
            </button>
          </div>
        </aside>
      )}

      {/* Right Column: Top Command Bar + Active Module */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Top Command Bar */}
        <header className="h-14 px-4 border-b border-border bg-card/95 backdrop-blur-md flex items-center justify-between gap-3 flex-shrink-0 print:hidden">
          <div className="flex items-center gap-2.5 min-w-0">
            {!isMobileDirect ? (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                className="h-8 w-8 text-muted-foreground hover:text-foreground flex-shrink-0"
              >
                <RiMenuLine className="w-4 h-4" />
              </Button>
            ) : (
              <span className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-primary/15 text-primary text-xs font-bold whitespace-nowrap">
                <RiSmartphoneLine className="w-3.5 h-3.5" />
                Mobile Quick Mode
              </span>
            )}

            <div className="min-w-0 flex items-center gap-2">
              <span className="hidden sm:inline text-xs text-muted-foreground whitespace-nowrap">
                {activeMeta.section}
              </span>
              <span className="hidden sm:inline text-xs text-border">/</span>
              <h2 className="text-sm font-bold text-foreground truncate whitespace-nowrap">
                {activeMeta.title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-shrink-0">
            {/* Quick Jump Trigger */}
            {!isMobileDirect && (
              <button
                onClick={() => {
                  setIsSearchOpen(true);
                  setTimeout(() => searchInputRef.current?.focus(), 40);
                }}
                className="hidden lg:flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-muted/70 hover:bg-muted border border-border text-xs text-muted-foreground transition-colors whitespace-nowrap"
              >
                <RiSearchLine className="w-3.5 h-3.5" />
                <span>Jump to...</span>
                <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-background rounded border border-border">
                  Ctrl K
                </kbd>
              </button>
            )}

            {/* Mode Switcher */}
            {!isMobileDirect && (
              <div className="flex bg-muted p-0.5 rounded-lg border border-border">
                {(['OFFICE', 'FOH', 'BOH'] as AppMode[]).map((m) => (
                  <button
                    key={m}
                    onClick={() => setExplicitMode(m)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap ${
                      appMode === m
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            )}

            {/* Date & Blinking-Colon Live Clock */}
            <div className="hidden md:flex items-center gap-2 px-2.5 py-1 rounded-lg bg-muted/50 border border-border text-xs whitespace-nowrap">
              <span className="text-muted-foreground font-medium">{formatDate(currentDate)}</span>
              <span className="text-border">|</span>
              <span className="font-mono font-bold text-primary tabular-nums">
                {currentTime.getHours().toString().padStart(2, '0')}
                <span className="animate-pulse">:</span>
                {currentTime.getMinutes().toString().padStart(2, '0')}
                <span className="animate-pulse">:</span>
                {currentTime.getSeconds().toString().padStart(2, '0')}
              </span>
            </div>

            {/* Ambient Standby / Lock Trigger */}
            {!isMobileDirect && (
              <button
                onClick={() => setIsAmbientActive(true)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-400 text-xs font-semibold transition-colors whitespace-nowrap"
                title="Ambient Screensaver & Lock"
              >
                <RiLock2Line className="w-3.5 h-3.5" />
                <span>Standby</span>
              </button>
            )}

            {/* Theme Toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="h-8 w-8 text-muted-foreground hover:text-foreground"
              title="Toggle Theme"
            >
              {isDarkMode ? <RiSunLine className="w-4 h-4" /> : <RiMoonLine className="w-4 h-4" />}
            </Button>
          </div>
        </header>

        {/* Main View Area */}
        <main className="flex-1 flex flex-col overflow-hidden relative print:h-auto print:overflow-visible">
          {isViewLoading && (
            <div className="absolute inset-0 z-40 overflow-y-auto p-6 bg-background/95 backdrop-blur-xs">
              <SkeletonScreen
                variant={
                  currentModule === 'timeclock'
                    ? 'clock'
                    : currentModule === 'dashboard'
                    ? 'dashboard'
                    : 'full'
                }
              />
            </div>
          )}

          {currentModule === 'category-hub' && currentCategoryHub && (
            <CategoryHubView
              title={currentCategoryHub.title}
              description={currentCategoryHub.description}
              links={currentCategoryHub.links}
              onSelectModule={setCurrentModule}
            />
          )}

          {currentModule === 'eodsales' && (
            <EODSalesView
              stockItems={stockItems}
              onSalesSubmitted={async (data) => {
                await db.saveEODSale(data);
                setEodSales(await db.getEODSales());
                const currentStock = await db.getStock();
                for (const sold of data.itemsSold) {
                  const item = currentStock.find((i) => i.id === sold.stockId);
                  if (item) {
                    const depletion =
                      sold.pourMl && item.volumeMl
                        ? (sold.pourMl * sold.quantity) / item.volumeMl
                        : sold.portionGrams && item.weightGrams
                        ? (sold.portionGrams * sold.quantity) / item.weightGrams
                        : sold.quantity;
                    const updatedQty = Math.max(0, parseFloat((item.quantity - depletion).toFixed(2)));
                    await db.saveStock({ ...item, quantity: updatedQty });
                  }
                }
                setStockItems(await db.getStock());
                showNotification('EOD Sales Processed & Inventory Depleted', 'success');
              }}
            />
          )}

          {currentModule === 'menus' && (
            <MenuView
              menus={menus}
              defaultMatrixMode={appMode === 'BOH'}
              onSaveMenu={async (menu) => {
                await db.saveMenu(menu);
                const exists = menus.find((m) => m.id === menu.id);
                if (exists) {
                  setMenus(menus.map((m) => (m.id === menu.id ? menu : m)));
                } else {
                  setMenus([...menus, menu]);
                }
                showNotification('Menu & allergens saved', 'success');
              }}
              onDeleteMenu={async (id) => {
                await db.deleteMenu(id);
                setMenus(menus.filter((m) => m.id !== id));
              }}
            />
          )}

          {currentModule === 'timeclock' && (
            <CTClockView
              staff={teamMembers}
              currentUser={currentUser}
              mode={appMode}
              onPunchSuccess={(entry) => {
                if (entry && entry.clockIn) {
                  const newEntry: TimesheetEntry = {
                    id: `ts-${Date.now()}`,
                    employeeId: entry.employeeId!,
                    employeeName: entry.employeeName!,
                    date: entry.date!,
                    clockIn: entry.clockIn,
                    clockOut: entry.clockOut,
                    status: 'pending',
                    hourlyRate: entry.hourlyRate || 25,
                  };
                  setTimesheetEntries((prev) => [newEntry, ...prev]);
                } else if (entry && entry.clockOut) {
                  setTimesheetEntries((prev) =>
                    prev.map((t) =>
                      t.employeeId === entry.employeeId && t.status === 'pending'
                        ? { ...t, clockOut: entry.clockOut, totalHours: entry.totalHours, status: 'approved' }
                        : t
                    )
                  );
                }
                showNotification('Timeclock punch recorded', 'success');
              }}
            />
          )}

          {currentModule === 'dashboard' && (
            <DashboardView
              mode={appMode}
              user={currentUser}
              events={events}
              entertainmentEvents={entertainmentEvents}
              tasks={maintenanceTasks}
              lowStock={(stockItems || []).filter((i) => i.quantity <= i.minLevel)}
              bookings={bookings}
              tvSchedule={tvSchedule}
              shifts={shifts}
              incidents={incidents}
              recipesCount={recipes.length}
              onNavigate={navigateModule}
            />
          )}

          {currentModule === 'masterdata' && (
            <MasterDataView
              stock={stockItems}
              staff={teamMembers}
              menus={menus}
              onSaveStock={async (updatedStock) => {
                for (const item of updatedStock) await db.saveStock(item);
                setStockItems(await db.getStock());
              }}
              onSaveStaff={async (updatedStaff) => {
                for (const member of updatedStaff) await db.saveStaff(member);
                setTeamMembers(await db.getStaff());
              }}
              onSaveMenus={async (updatedMenus) => {
                for (const menu of updatedMenus) await db.saveMenu(menu);
                setMenus(await db.getMenus());
              }}
            />
          )}

          {currentModule === 'calendar' && (
            <CalendarView
              events={events}
              teamMembers={teamMembers}
              isFohMode={isFohMode}
              onEditLocation={handleEventClick}
              onCreateEvent={handleCreateEvent}
              onSync={handleGoogleSync}
            />
          )}

          {currentModule === 'roster' && (
            <div className="flex flex-col h-full">
              <div className="px-5 pt-4 print:hidden">
                <ActionToolbar title="Staff Roster" isFohMode={isFohMode} onPrint={() => window.print()} />
              </div>
              <RosterView
                shifts={shifts}
                teamMembers={teamMembers}
                weekDays={weekDays}
                onAddShift={handleAddShift}
                leaveRequests={leaveRequests}
                onRequestLeave={handleRequestLeave}
                currentUser={currentUser}
              />
            </div>
          )}

          {currentModule === 'stock' && (
            <StockView
              items={stockItems}
              suppliers={suppliers}
              onSaveItem={handleSaveStockItem}
              onUpdateQuantity={handleUpdateStock}
              filterType={stockFilter?.type}
              groupBy={stockFilter?.group}
            />
          )}

          {(currentModule === 'finance' || currentModule === 'invoices') && (
            <div className="flex flex-col h-full">
              <div className="px-5 pt-4">
                <ActionToolbar
                  title={currentModule === 'invoices' ? 'Invoices & Delivery' : 'Finance'}
                  isFohMode={isFohMode}
                />
              </div>
              <FinanceView
                records={financeRecords}
                staff={teamMembers}
                initialTab={currentModule === 'invoices' ? 'invoices' : 'history'}
              />
            </div>
          )}

          {currentModule === 'bookings' && (
            <div className="flex flex-col h-full">
              <div className="px-5 pt-4">
                <ActionToolbar title="Reservations" isFohMode={isFohMode} />
              </div>
              <BookingsView
                bookings={bookings}
                onSaveBooking={handleSaveBooking}
                onDeleteBooking={handleDeleteBooking}
              />
            </div>
          )}

          {currentModule === 'browser' && <BrowserView />}
          {currentModule === 'pos' && <POSView />}
          {currentModule === 'weather' && <WeatherView />}

          {currentModule === 'documents' && (
            <DocumentsView
              files={files}
              stock={stockItems}
              suppliers={suppliers}
              onSaveFile={handleSaveFile}
              onDeleteFile={handleDeleteFile}
            />
          )}

          {currentModule === 'recipes' && (
            <RecipesView
              recipes={recipes}
              stockItems={stockItems}
              onSave={handleSaveRecipe}
              onDelete={handleDeleteRecipe}
            />
          )}
          {currentModule === 'incidents' && (
            <IncidentLogView
              incidents={incidents}
              staff={teamMembers}
              currentUser={currentUser}
              onSave={handleSaveIncident}
            />
          )}
          {currentModule === 'lostfound' && (
            <LostAndFoundView
              items={lostFound}
              staff={teamMembers}
              currentUser={currentUser}
              onSave={handleSaveLostItem}
            />
          )}
          {currentModule === 'tvschedule' && (
            <TVScheduleView
              schedule={tvSchedule}
              onSave={handleSaveTVSchedule}
              onDelete={handleDeleteTVSchedule}
            />
          )}
          {currentModule === 'gemini' && <GeminiNotebookView />}
          {currentModule === 'ctsc' && <CTSCAppView />}
          {currentModule === 'ctmatrix' && <CTMatrixControlView />}
          {currentModule === 'media' && <MediaView />}
          {currentModule === 'timesheets' && (
            <TimesheetsView
              staff={teamMembers}
              shifts={shifts}
              currentUser={currentUser}
              onSave={handleSaveTimesheet}
            />
          )}
          {currentModule === 'entertainment' && (
            <EntertainmentView
              events={entertainmentEvents}
              onSave={handleSaveEntertainment}
              onDelete={handleDeleteEntertainment}
            />
          )}
          {currentModule === 'functions' && (
            <FunctionsView functions={functionBookings} onSaveFunction={handleSaveFunction} />
          )}
          {currentModule === 'staff' && (
            <StaffDirectory
              staff={teamMembers}
              currentUser={currentUser}
              onSaveStaff={handleSaveStaff}
              onDeleteStaff={handleDeleteStaff}
            />
          )}
          {currentModule === 'suppliers' && (
            <SuppliersView
              suppliers={suppliers}
              onSave={handleSaveSupplier}
              onDelete={handleDeleteSupplier}
            />
          )}
          {currentModule === 'maintenance' && (
            <MaintenanceView
              tasks={maintenanceTasks}
              onUpdateStatus={async (id, s) => {
                const task = maintenanceTasks.find((t) => t.id === id);
                if (task) {
                  task.status = s;
                  await db.saveMaintenanceTask(task);
                  setMaintenanceTasks(await db.getMaintenance());
                }
              }}
              onSaveTask={async (newTask) => {
                await db.saveMaintenanceTask(newTask);
                setMaintenanceTasks(await db.getMaintenance());
              }}
              onDeleteTask={async (taskId) => {
                await db.deleteMaintenanceTask(taskId);
                setMaintenanceTasks(await db.getMaintenance());
              }}
            />
          )}
          {currentModule === 'stocktake' && (
            <StocktakeView
              items={stockItems}
              currentUser={currentUser}
              onCommit={handleSaveStocktake}
            />
          )}
          {currentModule === 'ordering' && (
            <OrderingView
              orders={orders}
              suppliers={suppliers}
              stockItems={stockItems}
              onSaveOrder={handleSaveOrder}
            />
          )}
          {currentModule === 'budgeting' && (
            <BudgetingView
              budgets={budgets}
              currentUser={currentUser}
              onSaveBudget={handleSaveBudget}
            />
          )}
          {currentModule === 'settings' && <SettingsView onShowNotification={showNotification} />}
          {currentModule === 'venueinfo' && <VenueInfoView />}
          {currentModule === 'transport' && <TransportView />}
        </main>
      </div>

      {!isMobileDirect && <AIAssistant onCommand={handleAICommand} isProcessing={isAIProcessing} />}
      <EventModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveEvent}
        onDelete={handleDeleteEvent}
        initialEvent={editingEvent}
        teamMembers={teamMembers}
      />
      <PublicFolderUploadModal
        isOpen={isPublicUploadOpen}
        onClose={() => setIsPublicUploadOpen(false)}
        onShowNotification={showNotification}
      />
    </div>
  );
};

export default App;
