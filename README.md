# Group Meeting Dashboard (Next.js, read-only)

This project renders a simple dashboard by **reading** a Google Sheet tab (by `SHEET_ID` + `SHEET_GID`) and showing it in a web UI.

✅ **No write-back** is implemented anywhere.  
✅ Data is fetched **server-side** (avoids browser CORS) from Google's CSV export endpoint.

---

## 1) Quick start

```bash
# Node 18+ recommended
npm install
cp .env.example .env.local
npm run dev
```

Open: http://localhost:3000

---

## 2) Configure your sheet

Edit `.env.local`:

- `SHEET_ID`: the spreadsheet id in the URL
- `SHEET_GID`: the tab gid in the URL (e.g. `.../edit?gid=1602646240#gid=1602646240`)
- optional `DATE_COLUMN`: to improve the "Current / Upcoming Meeting" heuristic card

Example (your current link is already filled in `.env.example`):

```bash
SHEET_ID=18ffrZOqvPL7YS9pUcN18OIrEuIZ395yoTjPHWyFxjNI
SHEET_GID=1602646240
```

---

## 3) If the sheet is *not* accessible from server fetch

If the dashboard shows notes like “response looks like HTML / not accessible without auth”, then the server cannot fetch CSV without authentication.

Fix options:

### Option A (fast): "Anyone with the link" (Viewer)
In Google Sheets: Share → General access → **Anyone with the link** → Viewer.

### Option B: "Publish to the web"
File → Share → **Publish to the web** (then the CSV export endpoint is reliably accessible).

### Option C (recommended, private): Sheets API + Service Account (still read-only)
If you want the sheet to stay private (not public/link-shared), use Google Sheets API:

1) Create a Google Cloud project and enable **Google Sheets API**
2) Create a **Service Account**, download the JSON key
3) Share the spreadsheet to the service account email (Viewer)
4) Replace the CSV fetch in `lib/sheets.ts` with Sheets API calls (read-only)

This repo is intentionally kept on the "no-auth" path first because your sheet is expected to be link-accessible.

---

## 4) Project structure

- `app/page.tsx`  
  Dashboard page (server component). It calls `lib/sheets.ts` directly.
- `app/api/roster/route.ts`  
  Optional JSON API endpoint (same logic).
- `components/DataTable.tsx`  
  Searchable table (client component)
- `components/CopyToolkit.tsx`
  Copy Center: generates copyable message templates/TSV and provides one-click copy (client component).
- `components/TodoList.tsx`
  Local TODO list stored in `localStorage` (client component). Never touches Google Sheet.
- `lib/sheets.ts`  
  Fetch + parse CSV, and heuristics to pick “current/upcoming row”.

---

## 5) Notes

- Caching: upstream CSV is cached via Next.js revalidation (`SHEET_REVALIDATE_SECONDS`).
- CSV parsing expects a clean header row (first row = column names). Avoid merged header cells for best results.
- Desktop UX: the left column and the right roster table are independent scroll areas (prevents the roster table from making the whole page extremely long).
# groupMeeting
