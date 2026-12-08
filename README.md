# Dinner Seating

A small, phone-first web app for one waiter running one tour group's dinner:
enter the paper pre-orders, reproduce the dining-room layout, seat guests as they
arrive, and tap a seat to see exactly what that guest ordered.

React + TypeScript + Vite. Static site, no backend, no accounts, no tracking.
**All data stays in the browser on the device you use.**

## Run locally

Requires Node 20.19+ (Node 22 recommended).

```bash
npm install
```

```bash
npm run dev
```

Open the printed URL. To try it on a phone on the same Wi-Fi, run `npm run dev -- --host` and open the "Network" URL.

Other commands:

```bash
npm test          # unit tests (search, totals, seating rules, geometry/snapping, storage, backups)
npm run build     # type-check + production build into dist/
npm run preview   # serve the production build locally
```

Browser workflow check (phone viewport, real touch input), needs the `playwright` package with Chromium available:

```bash
npm run build && npx vite preview --port 4173 &
node e2e/phone-workflow.cjs http://localhost:4173/
```

## Deploy to Vercel

No secrets or environment variables are needed. `vercel.json` sets the Vite build and a strict Content-Security-Policy.

**Option A – dashboard:** push this repo to GitHub → vercel.com → *Add New… → Project* → import the repo → *Deploy*. Defaults are correct (build `npm run build`, output `dist`).

**Option B – CLI:**

```bash
npm i -g vercel
```

```bash
vercel --prod
```

Accept the detected settings. Open the resulting `https://…vercel.app` URL on the waiter's phone and use *Add to Home Screen* if you like.

## Entering tonight's data

The setup card in the app shows the same steps.

1. **Menu tab** – give the dinner a label/date, then add every starter, main and dessert option from the paper form. Dishes have stable IDs: renaming one updates it everywhere. A dish that guests have ordered cannot be deleted until you choose what those orders become.
2. **Pre-orders tab → “+ Add pre-order”** – for each paper sheet: name and/or room, the three course dropdowns (*Not entered* ≠ *No starter/main/dessert*), allergy status, dietary needs, requests. Use **Save & add next** to go straight to the next sheet.
   - Allergy status is explicit: **Not recorded** (default — the app never assumes “no allergies”), **None reported**, or **⚠ Allergy** (details required).
3. **Seating tab → ✎ Edit layout** – drag the tables to match the room, or tap **Layouts… → Tonight’s 42-seat setup** (six groups A–F: A/B/C seat 8, D/E/F seat 6, each two squares pushed together). Adjust as needed:
   - Drag tables/seats with a finger or mouse; they snap to a grid. Dragged near a compatible table edge (same rotation family), a table snaps edge-to-edge — a dashed outline and red edge preview where it will land. Overlapping drops are refused.
   - Tap a table to select it → **⟳ Rotate 45°**, rename, set a group label, or delete.
   - **+ Table / + Seat** add items in a free spot near the centre of the view. Tap a seat to rename or delete it.
4. **Seating tab → 🔒 Service** (layout locked) – as guests sit down, tap an empty seat, search (“marg” finds Margaret; room numbers work too) and pick the guest. Tap an occupied seat for their full order; choose *Starter/Main/Dessert* at the top to emphasise the current course. Seats with a recorded allergy show a yellow **!** triangle. From the guest sheet you can **Move seat** (an occupied destination offers *Swap* or *Cancel*), **Unassign** or **Edit**.

The **Pre-orders** tab shows overall totals (all guests, seated or not, independent of filters), seated/unseated counts, and a searchable/filterable guest list (“Showing X of Y guests”). Tap a total to filter by that dish.

To explore first, use **⋮ → Load fictional sample data** (clearly bannered). Then **⋮ → Reset dinner** before entering real orders. Sample guests are never mixed into a real dinner.

## Storage: what you need to know

- Data is saved automatically to this browser's `localStorage` on this device only. **It does not sync** between phones, browsers or computers, and private/incognito windows may not keep it.
- Clearing browser data / site data deletes it. If saving ever fails (storage full or blocked), a red banner stays on screen — export a backup immediately.
- If stored data is unreadable, the app starts empty, says so, and keeps the unreadable copy under a separate storage key rather than overwriting it.
- The app needs a network connection to load the page. Offline reloading is **not** implemented (no service worker).

## Backup and restore

- **⋮ → Export backup (JSON)** downloads `dinner-backup-YYYY-MM-DD-HH-MM.json` with the menu, guests, layout and seat assignments. Do this after entering the pre-orders and again during service if you like.
- **⋮ → Import backup…** validates the file (format, version, unique IDs, dish/seat references, one guest per seat, allergy details). An invalid file is rejected with reasons and nothing changes. A valid file shows a before/after summary and asks before replacing current data.
- To move to another phone: export on the first, send the file to the second, import there.
- **⋮ → Reset dinner** deletes everything after an explicit confirmation.

## Project layout

```
src/model/      pure logic: types, geometry (snapping/rotation/coordinates), layouts & presets,
                operations (seating rules), selectors (search/totals), validation, sample data
src/state/      localStorage persistence + React store (dialogs/toasts)
src/components/ RoomMap (SVG + Pointer Events), SeatingView, PreordersView, MenuView, GuestForm, ...
e2e/            phone-viewport Playwright workflow check
```

The room map is plain SVG. World coordinates are independent of screen size/zoom; pointer positions are
converted through the current pan/zoom transform. Pointer Events with pointer capture handle mouse and touch;
a press becomes a drag after 8 px, otherwise it is a tap. The map sets `touch-action: none` so the page itself
doesn't scroll while you drag on the map; elsewhere the page scrolls normally. Seats are hit-tested by nearest seat
within at least 24 screen pixels, so small seats are easy to tap.

## Known limitations

- Single device, single browser; no sync, no multi-user.
- No offline reload, no OCR/photo import, no served/kitchen tracking (by design).
- Rotating a table that is joined to another is blocked (it would overlap); drag it apart first. Groups of joined tables rotate one square at a time.
- Seats are independent of tables (by design), so moving a table does not move its seats.
- The room outline and entrance are fixed; tables and seats can be placed anywhere.
