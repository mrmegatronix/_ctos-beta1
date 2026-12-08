const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'ctos_db.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initial DB schema
const DEFAULT_DB = {
  stockItems: [],
  suppliers: [],
  purchaseOrders: [],
  stocktakes: [],
  recipes: [],
  teamMembers: [],
  timesheets: [],
  timePunches: [],
  rosterShifts: [],
  eodSales: [],
  detailedCashups: [],
  cashups: [],
  invoices: [],
  wastage: [],
  menus: [],
  bookings: [],
  calendarEvents: [],
  budgetTrackers: []
};

// Safe load database
function loadDb() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, 'utf8');
      return { ...DEFAULT_DB, ...JSON.parse(data) };
    }
  } catch (err) {
    console.error('[DB] Error loading DB, using fallback defaults:', err.message);
  }
  return { ...DEFAULT_DB };
}

// Atomic save database
function saveDb(db) {
  const tmpFile = `${DB_FILE}.tmp.${Date.now()}`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

// Initialize file if not exists
if (!fs.existsSync(DB_FILE)) {
  saveDb(DEFAULT_DB);
}

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Collection: GET all
app.get('/api/db/:collection', (req, res) => {
  try {
    const { collection } = req.params;
    const db = loadDb();
    const items = db[collection] || [];
    res.json({ success: true, collection, data: items, count: items.length });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Collection: POST (upsert one or many)
app.post('/api/db/:collection', (req, res) => {
  try {
    const { collection } = req.params;
    const payload = req.body;
    const db = loadDb();
    if (!db[collection]) {
      db[collection] = [];
    }

    const itemsToUpsert = Array.isArray(payload) ? payload : [payload];
    for (const item of itemsToUpsert) {
      if (!item || !item.id) continue;
      const index = db[collection].findIndex(existing => existing.id === item.id);
      if (index >= 0) {
        db[collection][index] = { ...db[collection][index], ...item };
      } else {
        db[collection].push(item);
      }
    }

    saveDb(db);
    res.json({ success: true, collection, upsertedCount: itemsToUpsert.length });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Collection: DELETE by id
app.delete('/api/db/:collection/:id', (req, res) => {
  try {
    const { collection, id } = req.params;
    const db = loadDb();
    if (db[collection]) {
      db[collection] = db[collection].filter(item => item.id !== id);
      saveDb(db);
    }
    res.json({ success: true, collection, deletedId: id });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POS Webhook: Tevalis POS EOD/Live sales ingestion
app.post('/api/pos/webhook', (req, res) => {
  try {
    const salesRecord = req.body;
    if (!salesRecord || !salesRecord.itemsSold) {
      return res.status(400).json({ success: false, error: 'Invalid sales record format' });
    }

    const db = loadDb();
    if (!db.eodSales) db.eodSales = [];
    if (!salesRecord.id) {
      salesRecord.id = `eod-${Date.now()}`;
    }
    db.eodSales.push(salesRecord);
    saveDb(db);

    console.log(`[POS-WEBHOOK] Ingested sales record: ${salesRecord.id} with ${salesRecord.itemsSold.length} items`);
    res.json({ success: true, id: salesRecord.id, count: salesRecord.itemsSold.length });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Backward compatibility: /api/stock
app.get('/api/stock', (req, res) => {
  const db = loadDb();
  res.json({ success: true, data: db.stockItems || [] });
});

app.post('/api/stock/sync', (req, res) => {
  try {
    const { stockItems } = req.body;
    if (!stockItems || !Array.isArray(stockItems)) {
      return res.status(400).json({ success: false, error: 'Invalid stockItems format' });
    }
    const db = loadDb();
    db.stockItems = stockItems;
    saveDb(db);
    res.json({ success: true, count: stockItems.length });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Live TAB NZ Racing Meetings & Trackside 1/2 Proxy
app.get('/api/tab/meetings', async (req, res) => {
  try {
    const dateFrom = req.query.date_from || new Date().toISOString().slice(0, 10);
    const dateTo = req.query.date_to || dateFrom;
    const url = `https://api.tab.co.nz/affiliates/v1/racing/meetings?enc=json&date_from=${encodeURIComponent(dateFrom)}&date_to=${encodeURIComponent(dateTo)}&limit=200`;
    const upstream = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!upstream.ok) {
      return res.status(upstream.status).json({ success: false, error: `TAB API HTTP ${upstream.status}` });
    }
    const json = await upstream.json();
    res.json({ success: true, ...json });
  } catch (err) {
    res.status(502).json({ success: false, error: err.message });
  }
});

// Live Major NZ Sports Scoreboard / Fixtures Proxy (Sky Sport NZ coverage)
app.get('/api/sky/sports', async (req, res) => {
  const feeds = [
    { sport: 'Rugby', channel: 'Sky Sport 1', url: 'https://site.api.espn.com/apis/site/v2/sports/rugby/scoreboard' },
    { sport: 'League', channel: 'Sky Sport 4', url: 'https://site.api.espn.com/apis/site/v2/sports/rugby-league/3/scoreboard' },
    { sport: 'Football', channel: 'Sky Sport Premier League', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard' },
    { sport: 'Football', channel: 'Sky Sport 2', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/aus.1/scoreboard' },
    { sport: 'Basketball', channel: 'ESPN / Sky Sport', url: 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard' },
    { sport: 'UFC', channel: 'Sky Sport Arena / PPV', url: 'https://site.api.espn.com/apis/site/v2/sports/mma/ufc/scoreboard' },
  ];

  const items = [];
  await Promise.all(
    feeds.map(async (f) => {
      try {
        const r = await fetch(f.url, { headers: { Accept: 'application/json' } });
        if (!r.ok) return;
        const json = await r.json();
        for (const ev of json.events || []) {
          const start = new Date(ev.date);
          if (isNaN(start.getTime())) continue;
          const comp = ev.competitions?.[0];
          const status = comp?.status?.type?.shortDetail || ev.status?.type?.description || '';
          const isLive = ev.status?.type?.state === 'in';
          items.push({
            id: `sky-live-${ev.id}`,
            sport: f.sport,
            match: ev.name || ev.shortName || 'Live Fixture',
            channel: f.channel,
            startTime: start.toISOString(),
            endTime: new Date(start.getTime() + 2.5 * 60 * 60 * 1000).toISOString(),
            isLive,
            notes: [json.leagues?.[0]?.name, status].filter(Boolean).join(' · '),
          });
        }
      } catch {
        // skip unavailable feed
      }
    })
  );

  items.sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
  res.json({ success: true, count: items.length, items });
});

// Google Calendar ICS Proxy for _ct-DATE (coastersinfo@gmail.com)
app.get('/api/calendar/ics', async (req, res) => {
  try {
    const targetUrl =
      req.query.url ||
      'https://calendar.google.com/calendar/ical/coastersinfo%40gmail.com/public/basic.ics';
    if (!String(targetUrl).startsWith('https://calendar.google.com/')) {
      return res.status(400).json({ success: false, error: 'Only Google Calendar ICS URLs are allowed' });
    }
    const upstream = await fetch(String(targetUrl));
    if (!upstream.ok) {
      return res.status(upstream.status).json({ success: false, error: `Google Calendar HTTP ${upstream.status}` });
    }
    const text = await upstream.text();
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.send(text);
  } catch (err) {
    res.status(502).json({ success: false, error: err.message });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[CTOS-BACKEND] Atomic JSON server running on http://0.0.0.0:${PORT}`);
});
