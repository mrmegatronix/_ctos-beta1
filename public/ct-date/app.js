// _ct-DATE: Coasters Tavern Google Calendar Module (coastersinfo@gmail.com)
const DEFAULT_CALENDAR_ID = 'coastersinfo@gmail.com';
const DEFAULT_ICS_URL = 'https://calendar.google.com/calendar/ical/coastersinfo%40gmail.com/public/basic.ics';
const STORAGE_CONFIG_KEY = 'ct_date_config_v1';
const STORAGE_EVENTS_KEY = 'ct_date_events_cache_v1';
const STORAGE_CMD_KEY = 'ct_date_remote_cmd';

const TOTAL_SLIDES = 4;
let currentSlide = 0;
let slideDurationSec = 20;
let isPaused = false;
let isLocked = false;
let elapsedMs = 0;
let tickInterval = null;
let calendarEvents = [];

function loadConfig() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_CONFIG_KEY) || '{}');
    return {
      calendarId: saved.calendarId || DEFAULT_CALENDAR_ID,
      icsUrl: saved.icsUrl || DEFAULT_ICS_URL,
      googleClientId: saved.googleClientId || '',
      googleApiKey: saved.googleApiKey || '',
      durationSec: Number(saved.durationSec) || 20,
      nextModuleUrl: saved.nextModuleUrl || '',
    };
  } catch {
    return {
      calendarId: DEFAULT_CALENDAR_ID,
      icsUrl: DEFAULT_ICS_URL,
      googleClientId: '',
      googleApiKey: '',
      durationSec: 20,
      nextModuleUrl: '',
    };
  }
}

let config = loadConfig();
slideDurationSec = config.durationSec;

// --- Blinking Colon Clock ---
function updateClock() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  const colon = '<span class="blink-colon">:</span>';
  const timeEl = document.getElementById('clock-time');
  const dateEl = document.getElementById('clock-date');
  if (timeEl) timeEl.innerHTML = `${hh}${colon}${mm}${colon}${ss}`;
  if (dateEl) {
    dateEl.textContent = now.toLocaleDateString('en-NZ', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }
}
setInterval(updateClock, 1000);
updateClock();

// --- Minimal RFC5545 ICS Parser ---
function parseICSDate(raw) {
  if (!raw) return null;
  const clean = raw.trim();
  // YYYYMMDD (all-day)
  if (/^\d{8}$/.test(clean)) {
    const y = Number(clean.slice(0, 4));
    const m = Number(clean.slice(4, 6)) - 1;
    const d = Number(clean.slice(6, 8));
    return { date: new Date(y, m, d, 0, 0, 0), allDay: true };
  }
  // YYYYMMDDTHHMMSS(Z)
  const m = clean.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z)?$/);
  if (m) {
    const [, yr, mo, da, hr, mi, se, z] = m;
    const dt = z
      ? new Date(Date.UTC(+yr, +mo - 1, +da, +hr, +mi, +se))
      : new Date(+yr, +mo - 1, +da, +hr, +mi, +se);
    return { date: dt, allDay: false };
  }
  const fallback = new Date(clean);
  return isNaN(fallback.getTime()) ? null : { date: fallback, allDay: false };
}

function parseICS(text) {
  const unfolded = text.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '');
  const lines = unfolded.split(/\r?\n/);
  const events = [];
  let cur = null;

  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') {
      cur = {};
    } else if (line === 'END:VEVENT' && cur) {
      if (cur.start && cur.title) {
        events.push({
          id: cur.uid || `ics-${events.length}`,
          title: cur.title,
          description: cur.description || '',
          location: cur.location || '',
          start: cur.start.date,
          end: cur.end ? cur.end.date : new Date(cur.start.date.getTime() + 60 * 60 * 1000),
          allDay: cur.start.allDay,
          source: 'ics',
        });
      }
      cur = null;
    } else if (cur) {
      const idx = line.indexOf(':');
      if (idx === -1) continue;
      const key = line.slice(0, idx).split(';')[0].toUpperCase();
      const val = line.slice(idx + 1).replace(/\\n/g, ' ').replace(/\\,/g, ',').replace(/\\;/g, ';');
      if (key === 'UID') cur.uid = val;
      else if (key === 'SUMMARY') cur.title = val;
      else if (key === 'DESCRIPTION') cur.description = val;
      else if (key === 'LOCATION') cur.location = val;
      else if (key === 'DTSTART') cur.start = parseICSDate(val);
      else if (key === 'DTEND') cur.end = parseICSDate(val);
    }
  }
  return events;
}

function setFeedStatus(msg) {
  const el = document.getElementById('feed-status');
  if (el) el.textContent = msg;
}

// --- Fetch Live ICS Feed (via CTOS Backend Proxy or Direct) ---
async function syncICSFeed() {
  config = loadConfig();
  setFeedStatus(`Syncing ${config.calendarId}...`);

  const host = window.location.hostname || 'localhost';
  const proxyUrl = `http://${host}:5000/api/calendar/ics?url=${encodeURIComponent(config.icsUrl)}`;
  const candidates = [proxyUrl, config.icsUrl];

  for (const url of candidates) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        const text = await res.text();
        if (text.includes('BEGIN:VCALENDAR')) {
          const parsed = parseICS(text);
          calendarEvents = parsed.sort((a, b) => a.start.getTime() - b.start.getTime());
          localStorage.setItem(STORAGE_EVENTS_KEY, JSON.stringify(calendarEvents));
          renderAllViews();
          const now = new Date();
          setFeedStatus(
            `Synced ${calendarEvents.length} live events from ${config.calendarId} at ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
          );
          return;
        }
      }
    } catch {
      // try next candidate
    }
  }

  // Load any previously synced OAuth / cached events (no mock data!)
  try {
    const cached = JSON.parse(localStorage.getItem(STORAGE_EVENTS_KEY) || '[]');
    calendarEvents = cached.map((e) => ({ ...e, start: new Date(e.start), end: new Date(e.end) }));
  } catch {
    calendarEvents = [];
  }
  renderAllViews();
  setFeedStatus(
    `Public ICS unavailable for ${config.calendarId} — enable Public Calendar / paste Secret iCal URL in Admin (A) or use Connect Google OAuth.`
  );
}

// --- Optional Google OAuth 2.0 (Read/Write) ---
async function connectGoogleOAuth() {
  config = loadConfig();
  if (!config.googleClientId) {
    alert('Set your Google OAuth Client ID in Admin (press A) to connect OAuth for coastersinfo@gmail.com.');
    return;
  }
  if (!window.google?.accounts?.oauth2) {
    alert('Google Identity Services script is still loading.');
    return;
  }
  const tokenClient = window.google.accounts.oauth2.initTokenClient({
    client_id: config.googleClientId,
    scope: 'https://www.googleapis.com/auth/calendar',
    callback: async (resp) => {
      if (resp.error || !resp.access_token) return;
      const nowIso = new Date(Date.now() - 7 * 86400000).toISOString();
      const maxIso = new Date(Date.now() + 60 * 86400000).toISOString();
      const apiUrl = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(config.calendarId)}/events?singleEvents=true&orderBy=startTime&timeMin=${encodeURIComponent(nowIso)}&timeMax=${encodeURIComponent(maxIso)}`;
      const res = await fetch(apiUrl, {
        headers: { Authorization: `Bearer ${resp.access_token}` },
      });
      if (res.ok) {
        const data = await res.json();
        calendarEvents = (data.items || []).map((it) => {
          const startRaw = it.start?.dateTime || it.start?.date;
          const endRaw = it.end?.dateTime || it.end?.date || startRaw;
          return {
            id: it.id,
            title: it.summary || 'Untitled Event',
            description: it.description || '',
            location: it.location || '',
            start: new Date(startRaw),
            end: new Date(endRaw),
            allDay: !it.start?.dateTime,
            source: 'google-oauth',
          };
        });
        localStorage.setItem(STORAGE_EVENTS_KEY, JSON.stringify(calendarEvents));
        renderAllViews();
        setFeedStatus(`Connected via Google OAuth · ${calendarEvents.length} events loaded from ${config.calendarId}`);
      }
    },
  });
  tokenClient.requestAccessToken({ prompt: 'consent' });
}

// --- Rendering ---
function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function fmtTime(d, allDay) {
  if (allDay) return 'ALL DAY';
  return d.toLocaleTimeString('en-NZ', { hour: '2-digit', minute: '2-digit', hour12: false });
}

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function renderAllViews() {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const in14Days = new Date(startOfToday.getTime() + 14 * 86400000);

  // Slide 0: Today & Upcoming
  const todayEvs = calendarEvents.filter((e) => isSameDay(e.start, now));
  const upcomingEvs = calendarEvents.filter((e) => e.start > startOfToday && e.start <= in14Days && !isSameDay(e.start, now));

  document.getElementById('today-count').textContent = `${todayEvs.length} event${todayEvs.length === 1 ? '' : 's'}`;
  document.getElementById('upcoming-count').textContent = `${upcomingEvs.length} event${upcomingEvs.length === 1 ? '' : 's'}`;

  const todayList = document.getElementById('today-list');
  todayList.innerHTML =
    todayEvs.length === 0
      ? `<div class="empty-state"><strong>No events scheduled for today</strong><p>Connect coastersinfo@gmail.com in Admin (A) or via Google OAuth to display live events.</p></div>`
      : todayEvs
          .map(
            (e) => `
      <div class="event-card is-today">
        <div class="event-info">
          <div class="event-title">${escapeHtml(e.title)}</div>
          <div class="event-meta">${escapeHtml(e.location || e.description || 'Coasters Tavern')}</div>
        </div>
        <div class="event-time">
          <div class="event-time-main">${fmtTime(e.start, e.allDay)}</div>
          <div class="event-time-day">Today</div>
        </div>
      </div>`
          )
          .join('');

  const upList = document.getElementById('upcoming-list');
  upList.innerHTML =
    upcomingEvs.length === 0
      ? `<div class="empty-state"><strong>No upcoming events in the next 14 days</strong><p>Live events from coastersinfo@gmail.com will appear here automatically.</p></div>`
      : upcomingEvs
          .slice(0, 14)
          .map(
            (e) => `
      <div class="event-card">
        <div class="event-info">
          <div class="event-title">${escapeHtml(e.title)}</div>
          <div class="event-meta">${escapeHtml(e.location || e.description || 'Coasters Tavern')}</div>
        </div>
        <div class="event-time">
          <div class="event-time-main">${fmtTime(e.start, e.allDay)}</div>
          <div class="event-time-day">${e.start.toLocaleDateString('en-NZ', { weekday: 'short', day: 'numeric', month: 'short' })}</div>
        </div>
      </div>`
          )
          .join('');

  // Slide 1: 7-Day Week Grid
  const weekGrid = document.getElementById('week-grid');
  const days = Array.from({ length: 7 }, (_, i) => new Date(startOfToday.getTime() + i * 86400000));
  document.getElementById('week-title').textContent = `7-Day Schedule · ${days[0].toLocaleDateString('en-NZ', { day: 'numeric', month: 'short' })} – ${days[6].toLocaleDateString('en-NZ', { day: 'numeric', month: 'short' })}`;
  weekGrid.innerHTML = days
    .map((day) => {
      const dayEvs = calendarEvents.filter((e) => isSameDay(e.start, day));
      const todayCls = isSameDay(day, now) ? 'is-today' : '';
      return `
      <div class="week-col ${todayCls}">
        <div class="week-col-head">
          <div class="week-col-dow">${day.toLocaleDateString('en-NZ', { weekday: 'short' })}</div>
          <div class="week-col-num">${day.getDate()}</div>
        </div>
        <div class="week-col-body">
          ${dayEvs
            .map(
              (e) => `
            <div class="mini-event">
              <div class="mini-event-title">${escapeHtml(e.title)}</div>
              <div class="mini-event-time">${fmtTime(e.start, e.allDay)}</div>
            </div>`
            )
            .join('')}
        </div>
      </div>`;
    })
    .join('');

  // Slide 2: Month Grid
  const year = now.getFullYear();
  const month = now.getMonth();
  document.getElementById('month-title').textContent = now.toLocaleDateString('en-NZ', { month: 'long', year: 'numeric' });
  const firstOfMonth = new Date(year, month, 1);
  const startOffset = (firstOfMonth.getDay() + 6) % 7; // Monday = 0
  const gridStart = new Date(year, month, 1 - startOffset);
  const monthGrid = document.getElementById('month-grid');
  monthGrid.innerHTML = Array.from({ length: 42 }, (_, i) => {
    const cellDate = new Date(gridStart.getTime() + i * 86400000);
    const otherCls = cellDate.getMonth() !== month ? 'other-month' : '';
    const todayCls = isSameDay(cellDate, now) ? 'is-today' : '';
    const cellEvs = calendarEvents.filter((e) => isSameDay(e.start, cellDate));
    return `
      <div class="month-cell ${otherCls} ${todayCls}">
        <div class="month-day-num">${cellDate.getDate()}</div>
        ${cellEvs
          .slice(0, 3)
          .map((e) => `<div class="month-badge">${escapeHtml(e.title)}</div>`)
          .join('')}
      </div>`;
  }).join('');
}

// --- Slideshow Engine & Keyboard Controls (Rule #3) ---
function showSlide(index) {
  currentSlide = ((index % TOTAL_SLIDES) + TOTAL_SLIDES) % TOTAL_SLIDES;
  document.querySelectorAll('.slide').forEach((el) => {
    el.classList.toggle('active', Number(el.dataset.slide) === currentSlide);
  });
  document.querySelectorAll('.pill').forEach((el) => {
    el.classList.toggle('active', Number(el.dataset.slide) === currentSlide);
  });
  elapsedMs = 0;
  updateProgressBar();
}

function nextSlide() {
  showSlide(currentSlide + 1);
}

function prevSlide() {
  showSlide(currentSlide - 1);
}

function updateStateChip() {
  const chip = document.getElementById('state-badge');
  if (!chip) return;
  if (isLocked) {
    chip.textContent = 'LOCKED';
    chip.className = 'state-chip locked';
  } else if (isPaused) {
    chip.textContent = 'PAUSED';
    chip.className = 'state-chip paused';
  } else {
    chip.textContent = `AUTO · ${slideDurationSec}s`;
    chip.className = 'state-chip playing';
  }
}

function updateProgressBar() {
  const bar = document.getElementById('progress-bar');
  if (!bar) return;
  const pct = Math.min(100, (elapsedMs / (slideDurationSec * 1000)) * 100);
  bar.style.width = `${pct}%`;
}

function restartTimer() {
  elapsedMs = 0;
  updateProgressBar();
  if (tickInterval) clearInterval(tickInterval);
  tickInterval = setInterval(() => {
    if (isPaused || isLocked) return;
    elapsedMs += 250;
    if (elapsedMs >= slideDurationSec * 1000) {
      nextSlide();
    } else {
      updateProgressBar();
    }
  }, 250);
}

function nextModule() {
  if (config.nextModuleUrl) {
    window.location.href = config.nextModuleUrl;
  } else {
    nextSlide();
  }
}

// Keyboard Controls with Input Guard
document.addEventListener('keydown', (e) => {
  const tag = (document.activeElement?.tagName || '').toLowerCase();
  if (['input', 'textarea', 'select'].includes(tag)) return;

  if (e.key === 'ArrowLeft') {
    e.preventDefault();
    prevSlide();
  } else if (e.key === 'ArrowRight') {
    e.preventDefault();
    nextSlide();
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    showSlide(0);
  } else if (e.key === 'ArrowDown') {
    e.preventDefault();
    nextModule();
  } else if (e.code === 'Space' || e.key === ' ') {
    e.preventDefault();
    isPaused = !isPaused;
    updateStateChip();
  } else if (e.key === 'a' || e.key === 'A') {
    e.preventDefault();
    window.open('admin.html', '_blank');
  } else if (e.key === 'r' || e.key === 'R') {
    e.preventDefault();
    window.open('remote.html', '_blank');
  } else if (e.key === '0') {
    e.preventDefault();
    isLocked = !isLocked;
    updateStateChip();
  } else if (/^[1-9]$/.test(e.key)) {
    e.preventDefault();
    slideDurationSec = Number(e.key) * 10;
    updateStateChip();
    restartTimer();
  }
});

// Remote Control Sync via localStorage
window.addEventListener('storage', (e) => {
  if (e.key !== STORAGE_CMD_KEY || !e.newValue) return;
  try {
    const cmd = JSON.parse(e.newValue);
    if (cmd.action === 'prev') prevSlide();
    else if (cmd.action === 'next') nextSlide();
    else if (cmd.action === 'reset') showSlide(0);
    else if (cmd.action === 'pause') {
      isPaused = !isPaused;
      updateStateChip();
    } else if (cmd.action === 'lock') {
      isLocked = !isLocked;
      updateStateChip();
    } else if (cmd.action === 'goto' && typeof cmd.slide === 'number') {
      showSlide(cmd.slide);
    } else if (cmd.action === 'duration' && Number(cmd.seconds)) {
      slideDurationSec = Number(cmd.seconds);
      updateStateChip();
      restartTimer();
    } else if (cmd.action === 'sync') {
      syncICSFeed();
    }
  } catch {
    // ignore
  }
});

// Wire UI Buttons
document.querySelectorAll('.pill').forEach((btn) => {
  btn.addEventListener('click', () => showSlide(Number(btn.dataset.slide)));
});
document.getElementById('refresh-btn')?.addEventListener('click', syncICSFeed);
document.getElementById('oauth-btn')?.addEventListener('click', connectGoogleOAuth);

// Boot
updateStateChip();
restartTimer();
syncICSFeed();
setInterval(syncICSFeed, 5 * 60 * 1000);
