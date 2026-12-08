/* eslint-disable */
// Phone-viewport browser check of the main workflow, using real touch input (CDP touch events).
// Usage: npm run build && npx vite preview --port 4173 &  then  node e2e/phone-workflow.cjs [url] [screenshotDir]
// Requires the `playwright` package and a Chromium it can launch.
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const URL = process.argv[2] || 'http://localhost:4173/';
const SHOTS = process.argv[3] || path.join(__dirname, '..', 'test-results');
fs.mkdirSync(SHOTS, { recursive: true });

let failures = 0;
function check(cond, msg) {
  if (cond) console.log('  ✓ ' + msg);
  else {
    failures++;
    console.log('  ✗ ' + msg);
  }
}

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ ...devices['Pixel 7'], acceptDownloads: true });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const cdp = await context.newCDPSession(page);
  const shot = (n) => page.screenshot({ path: path.join(SHOTS, n + '.png') });

  const touch = async (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((p) => ({ x: p.x, y: p.y })) });
  async function tap(p) {
    await touch('touchStart', [p]);
    await touch('touchEnd', []);
    await page.waitForTimeout(80);
  }
  async function drag(from, to, steps = 12) {
    await touch('touchStart', [from]);
    for (let i = 1; i <= steps; i++) {
      await touch('touchMove', [{ x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps }]);
    }
    await touch('touchEnd', []);
    await page.waitForTimeout(120);
  }
  async function centre(sel) {
    const b = await page.locator(sel).first().boundingBox();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  }
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('dinner-seating:v1')));
  const scrollY = () => page.evaluate(() => [window.scrollY, document.querySelector('.content').scrollTop]);

  await page.goto(URL);
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  console.log('Initial state');
  check(await page.getByText('Set up tonight').isVisible(), 'setup steps shown');
  await shot('01-menu-empty');
  await page.getByRole('navigation').getByRole('button', { name: 'Seating' }).click();
  check((await page.locator('[data-table]').count()) === 12, '12 reference tables');
  check((await page.locator('[data-seat]').count()) === 0, 'no seats, empty real dinner');
  await shot('01b-reference-room');
  await page.getByRole('navigation').getByRole('button', { name: 'Menu' }).click();

  console.log('Menu');
  for (const [course, names] of [
    ['starter', ['Soup', 'Melon']],
    ['main', ['Roast beef', 'Salmon']],
    ['dessert', ['Cheesecake']],
  ]) {
    for (const n of names) {
      await page.getByLabel(`New ${course} option`).fill(n);
      await page.getByLabel(`New ${course} option`).press('Enter');
    }
  }
  check((await page.locator('.dish-list li').count()) === 5, '5 dishes added');

  console.log('Pre-orders');
  await page.getByRole('navigation').getByRole('button', { name: 'Pre-orders' }).click();
  await page.getByRole('button', { name: '+ Add pre-order' }).click();
  const form = page.getByRole('dialog', { name: 'Add pre-order' });
  await form.getByRole('button', { name: 'Save', exact: true }).click();
  check(await form.getByText('Enter a name or a room number.').isVisible(), 'name/room required');
  await form.getByLabel('Name').fill('Margaret Example');
  await form.getByLabel('Room').fill('12');
  await form.getByLabel('Starter').selectOption({ label: 'Soup' });
  await form.getByLabel('Main').selectOption({ label: 'Salmon' });
  await form.getByRole('radio', { name: '⚠ Allergy' }).click();
  await form.getByRole('button', { name: 'Save & add next' }).click();
  check(await form.getByText('Describe the allergy').isVisible(), 'allergy details required when allergy recorded');
  await form.getByLabel('Allergy details (required)').fill('Peanuts');
  await shot('02-guest-form');
  await form.getByRole('button', { name: 'Save & add next' }).click();
  check(await form.getByText('Saved 1 guest').isVisible(), 'save & add next keeps form open');
  check((await form.getByLabel('Name').inputValue()) === '', 'form cleared for next guest');
  await form.getByLabel('Name').fill('Arthur Example');
  await form.getByLabel('Room').fill('12');
  await form.getByLabel('Starter').selectOption({ label: 'Soup' });
  await form.getByLabel('Main').selectOption({ label: 'Roast beef' });
  await form.getByLabel('Dessert').selectOption({ label: 'No dessert' });
  await form.getByRole('radio', { name: 'None reported' }).click();
  await form.getByRole('button', { name: 'Save & add next' }).click();
  await form.getByLabel('Room').fill('30');
  await form.getByRole('button', { name: 'Save', exact: true }).click();
  check(await page.getByText('Showing 3 of 3 guests').isVisible(), 'three guests listed');
  const soupRow = page.locator('.total-row', { hasText: 'Soup' });
  check((await soupRow.locator('strong').innerText()) === '2', 'Soup total 2');
  const dessertNone = page.locator('.totals').nth(2).locator('.total-row', { hasText: 'No dessert' });
  const dessertUnset = page.locator('.totals').nth(2).locator('.total-row', { hasText: 'Not entered' });
  check((await dessertNone.locator('strong').innerText()) === '1', 'No dessert counted separately (1)');
  check((await dessertUnset.locator('strong').innerText()) === '2', 'Dessert not entered counted (2)');
  await page.getByLabel('Search guests').fill('marg');
  check(await page.getByText('Showing 1 of 3 guests').isVisible(), 'search "marg" finds Margaret');
  await page.getByLabel('Search guests').fill('12');
  check(await page.getByText('Showing 2 of 3 guests').isVisible(), 'room search "12" finds both room-12 guests');
  await page.getByRole('button', { name: 'Reset filters' }).click();
  await page.getByLabel('⚠ Allergies only').check();
  check(await page.getByText('Showing 1 of 3 guests').isVisible(), 'allergy filter');
  check((await soupRow.locator('strong').innerText()) === '2', 'totals independent of list filter');
  await page.getByRole('button', { name: 'Reset filters' }).click();
  await shot('03-preorders');

  // Edit then delete a guest; totals update
  await page.locator('.guest-row', { hasText: 'Room 30' }).click();
  await page.getByRole('dialog', { name: 'Guest details' }).getByRole('button', { name: 'Edit' }).click();
  await page.getByRole('dialog', { name: 'Edit guest' }).getByLabel('Starter').selectOption({ label: 'Soup' });
  await page.getByRole('dialog', { name: 'Edit guest' }).getByRole('button', { name: 'Save changes' }).click();
  check((await soupRow.locator('strong').innerText()) === '3', 'editing updates totals (Soup 3)');
  await page.getByRole('dialog', { name: 'Guest details' }).getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete guest' }).click();
  check((await soupRow.locator('strong').innerText()) === '2', 'deleting updates totals (Soup 2)');
  check(await page.getByText('Showing 2 of 2 guests').isVisible(), 'guest deleted after confirmation');

  console.log('Layout preset');
  await page.getByRole('navigation').getByRole('button', { name: 'Seating' }).click();
  await page.getByRole('radio', { name: '✎ Edit layout' }).click();
  await page.getByRole('button', { name: 'Layouts…' }).click();
  await page.getByRole('button', { name: /Tonight’s 42-seat setup/ }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Replace layout' }).click();
  check((await page.locator('[data-seat]').count()) === 42, '42 seats after preset');
  await shot('04-tonight-layout-edit');

  console.log('Seating guests (service mode, touch)');
  await page.getByRole('radio', { name: '🔒 Service' }).click();
  check((await page.locator('.chip').innerText()).includes('2'), 'unseated count 2');
  await tap(await centre('[data-seat="A1"] circle.seat-circle'));
  const assign = page.getByRole('dialog', { name: 'Choose guest' });
  check(await assign.isVisible(), 'tapping empty seat opens assign list');
  await assign.getByLabel('Search guests').fill('MARG');
  check((await assign.locator('.guest-row').count()) === 1, 'assign search "MARG" → 1');
  await assign.locator('.guest-row').first().click();
  check((await page.locator('[data-seat="A1"].occupied').count()) === 1, 'A1 occupied');
  check((await page.locator('[data-seat="A1"] .allergy-badge').count()) === 1, 'allergy flag on seat A1');
  await tap(await centre('[data-seat="A2"] circle.seat-circle'));
  await assign.getByLabel('Search guests').fill('12');
  check((await assign.locator('.guest-row').count()) === 1, 'only unseated guests listed (room 12 → Arthur)');
  await assign.locator('.guest-row').first().click();
  check((await page.locator('.chip').innerText()).includes('0'), 'unseated count 0');

  await page.getByRole('radio', { name: 'Main' }).click();
  await tap(await centre('[data-seat="A1"] circle.seat-circle'));
  const det = page.getByRole('dialog', { name: 'Guest details' });
  check(await det.getByText('⚠ ALLERGY', { exact: true }).isVisible(), 'details show ALLERGY box');
  check(await det.getByText('Peanuts').first().isVisible(), 'allergy details shown');
  check((await det.locator('.order-row.emph dd').innerText()) === 'Salmon', 'selected course (Main) emphasised');
  await shot('05-guest-details');
  await det.getByRole('button', { name: 'Close' }).click();

  // Move Arthur onto Margaret's seat → swap prompt
  await tap(await centre('[data-seat="A2"] circle.seat-circle'));
  await det.getByRole('button', { name: 'Move seat' }).click();
  await tap(await centre('[data-seat="A1"] circle.seat-circle'));
  const dlg = page.getByRole('alertdialog');
  check(await dlg.getByText('Seat A1 is taken').isVisible(), 'occupied destination offers swap/cancel');
  await dlg.getByRole('button', { name: 'Cancel' }).click();
  let s = await stored();
  const marg = () => s.data.guests.find((g) => g.name.startsWith('Margaret'));
  const arth = () => s.data.guests.find((g) => g.name.startsWith('Arthur'));
  const seatLabel = (id) => s.data.layout.seats.find((x) => x.id === id)?.label;
  check(seatLabel(marg().seatId) === 'A1' && seatLabel(arth().seatId) === 'A2', 'cancel leaves seats unchanged');
  await tap(await centre('[data-seat="A1"] circle.seat-circle'));
  await dlg.getByRole('button', { name: 'Swap seats' }).click();
  s = await stored();
  check(seatLabel(marg().seatId) === 'A2' && seatLabel(arth().seatId) === 'A1', 'swap exchanged seats');
  await page.getByRole('button', { name: 'Zoom in' }).click();
  await page.getByRole('button', { name: 'Zoom in' }).click();
  await shot('06-service-zoomed-main');
  await page.getByRole('button', { name: 'Fit room' }).click();

  console.log('Touch editing');
  await page.getByRole('radio', { name: '✎ Edit layout' }).click();
  await page.waitForTimeout(300); // map re-fits after the edit toolbar appears
  const before = await scrollY();
  // Separate T1 from its partner by dragging it right into free space
  s = await stored();
  const t1 = () => s.data.layout.tables.find((t) => t.label === 'T1');
  const t1Start = { ...t1() };
  const from = await centre('[data-table="T1"] polygon');
  const scale = await page.evaluate(() => {
    const m = document.querySelector('.map g').getAttribute('transform');
    return parseFloat(m.match(/scale\(([^)]+)\)/)[1]);
  });
  await drag(from, { x: from.x, y: from.y - 150 * scale }); // world dy = -150 (clear space above)
  s = await stored();
  check(t1().y === t1Start.y - 150 && t1().x === t1Start.x, `touch drag moved T1 by world (0,-150) → (${t1().x},${t1().y})`);
  check(t1().y % 10 === 0, 'dropped on grid');
  check(JSON.stringify(await scrollY()) === JSON.stringify(before), 'page did not scroll while dragging on map');
  // Drag it back close to T4 → edge snap re-joins it
  const from2 = await centre('[data-table="T1"] polygon');
  await drag(from2, { x: from2.x + 7 * scale, y: from2.y + 142 * scale });
  await shot('07a-after-snap');
  s = await stored();
  check(t1().y === t1Start.y && t1().x === t1Start.x, 'edge snap re-joined T1 to T4');

  // Tap vs drag: a tap selects; rotate 45° is blocked while joined
  await tap(await centre('[data-table="T1"] polygon'));
  check(await page.getByLabel('Selected table').isVisible(), 'tap selects table');
  await page.getByRole('button', { name: '⟳ Rotate 45°' }).click();
  check(await page.locator('.toast').getByText(/overlap/).isVisible(), 'rotation blocked when it would overlap');

  // Zoom in (wheel anchored on T12), pan by touch, then verify a drag maps to the exact world distance
  const getView = () =>
    page.evaluate(() => {
      const m = document.querySelector('.map g').getAttribute('transform');
      const [tx, ty] = m.match(/translate\(([^)]+)\)/)[1].split(' ').map(Number);
      return { scale: parseFloat(m.match(/scale\(([^)]+)\)/)[1]), tx, ty };
    });
  const svgBox = await page.locator('.map').boundingBox();
  const toScreen = (v, w) => ({ x: svgBox.x + v.tx + w.x * v.scale, y: svgBox.y + v.ty + w.y * v.scale });
  await page.getByRole('button', { name: 'Fit room' }).click();
  const fitScale = (await getView()).scale;
  let c12 = await centre('[data-table="T12"] polygon');
  await page.mouse.move(c12.x, c12.y);
  await page.mouse.wheel(0, -300);
  await page.mouse.wheel(0, -300);
  await page.mouse.wheel(0, -300);
  await page.waitForTimeout(100);
  let v = await getView();
  const emptyPt = toScreen(v, { x: 510, y: 870 });
  await drag(emptyPt, { x: emptyPt.x - 40, y: emptyPt.y - 60 }); // pan on empty floor
  const v2 = await getView();
  check(v2.scale > fitScale * 1.5 && Math.round(v2.tx - v.tx) === -40 && Math.round(v2.ty - v.ty) === -60, `zoomed ${fitScale.toFixed(2)}→${v2.scale.toFixed(2)}, panned by (${Math.round(v2.tx - v.tx)},${Math.round(v2.ty - v.ty)})px`);
  s = await stored();
  const t12Start = { ...s.data.layout.tables.find((t) => t.label === 'T12') };
  c12 = await centre('[data-table="T12"] polygon');
  const expect12 = toScreen(v2, t12Start);
  check(Math.abs(c12.x - expect12.x) < 1.5 && Math.abs(c12.y - expect12.y) < 1.5, 'rendered position matches world→screen conversion');
  await drag(c12, { x: c12.x, y: c12.y + 100 * v2.scale });
  s = await stored();
  const t12 = s.data.layout.tables.find((t) => t.label === 'T12');
  check(t12.x === t12Start.x && t12.y === t12Start.y + 100, `zoomed+panned drag → world (${t12.x - t12Start.x}, ${t12.y - t12Start.y}), expected (0, 100)`);
  await shot('07b-zoomed-edit');
  await page.getByRole('button', { name: 'Fit room' }).click();
  const scale3 = (await getView()).scale;

  // Seat drag keeps guest assignment
  const a1 = await centre('[data-seat="A1"] circle.seat-circle');
  s = await stored();
  const a1Seat = s.data.layout.seats.find((x) => x.label === 'A1');
  await drag(a1, { x: a1.x - 30 * scale3, y: a1.y - 20 * scale3 });
  s = await stored();
  const a1After = s.data.layout.seats.find((x) => x.label === 'A1');
  check(a1After.id === a1Seat.id && (a1After.x !== a1Seat.x || a1After.y !== a1Seat.y), 'seat dragged by touch');
  check(arth().seatId === a1Seat.id, 'guest stays with moved seat');

  // Delete occupied seat → confirmation, guest unseated, order kept
  await tap(await centre('[data-seat="A1"] circle.seat-circle'));
  await page.getByRole('button', { name: 'Delete seat' }).click();
  check(await dlg.getByText('Delete occupied seat A1?').isVisible(), 'occupied seat deletion asks for confirmation');
  await dlg.getByRole('button', { name: 'Delete seat' }).click();
  s = await stored();
  check(arth().seatId === null && arth().main !== null, 'guest unseated with order intact');
  check(s.data.layout.seats.length === 41, '41 seats remain');

  // Add table & seat
  await page.getByRole('button', { name: '+ Table' }).click();
  await page.getByRole('button', { name: '+ Seat' }).click();
  s = await stored();
  check(s.data.layout.tables.length === 13 && s.data.layout.seats.length === 42, 'added a table and a seat');
  await shot('07-edit-after-changes');

  console.log('Persistence');
  await page.reload();
  s = await stored();
  check((await page.locator('[data-seat]').count()) === 42 && (await page.locator('[data-table]').count()) === 13, 'layout restored after reload');
  check(await page.locator('[data-seat="A2"].occupied').count() === 1, 'assignment restored after reload');

  console.log('Backup');
  await page.getByRole('button', { name: 'More options' }).click();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('menuitem', { name: /Export backup/ }).click()]);
  const backupPath = path.join(SHOTS, 'backup.json');
  await dl.saveAs(backupPath);
  const backup = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
  check(backup.app === 'dinner-seating' && backup.version === 1 && backup.data.guests.length === 2, 'export produced versioned JSON');

  const bad = JSON.parse(JSON.stringify(backup));
  bad.data.guests[0].main = 'dish_missing';
  const badPath = path.join(SHOTS, 'bad-backup.json');
  fs.writeFileSync(badPath, JSON.stringify(bad));
  const beforeImport = await page.evaluate(() => localStorage.getItem('dinner-seating:v1'));
  await page.locator('[data-testid="import-input"]').setInputFiles(badPath);
  await dlg.getByText('Backup not imported').waitFor({ timeout: 5000 }).catch(() => {});
  check(await dlg.getByText('Backup not imported').isVisible(), 'invalid backup rejected');
  await dlg.getByRole('button', { name: 'OK' }).click();
  const afterImport = await page.evaluate(() => localStorage.getItem('dinner-seating:v1'));
  check(beforeImport === afterImport, 'existing data unchanged after rejected import');

  // Sample data requires confirmation, then valid backup restores real data
  await page.getByRole('button', { name: 'More options' }).click();
  await page.getByRole('menuitem', { name: /sample data/ }).click();
  await dlg.getByRole('button', { name: 'Replace with sample' }).click();
  check(await page.getByText(/SAMPLE DATA/).isVisible(), 'sample banner visible');
  await shot('08-sample-service');
  await page.locator('[data-testid="import-input"]').setInputFiles(backupPath);
  await dlg.getByText('Replace current data with this backup?').waitFor({ timeout: 5000 }).catch(() => {});
  check(await dlg.getByText('Replace current data with this backup?').isVisible(), 'import asks before replacing');
  await dlg.getByRole('button', { name: 'Replace with backup' }).click();
  s = await stored();
  check(s.data.guests.length === 2 && !s.data.dinner.isSample && s.data.layout.seats.length === 42, 'valid backup round-trip restored real dinner');

  // Reset
  await page.getByRole('button', { name: 'More options' }).click();
  await page.getByRole('menuitem', { name: /Reset dinner/ }).click();
  await dlg.getByRole('button', { name: 'Cancel' }).click();
  s = await stored();
  check(s.data.guests.length === 2, 'reset cancelled keeps data');

  // Malformed storage
  await page.evaluate(() => localStorage.setItem('dinner-seating:v1', '{broken'));
  await page.reload();
  check(await page.getByText(/could not be read/).isVisible(), 'malformed storage shows warning');
  await shot('09-malformed-storage');

  check(errors.length === 0, 'no console/page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
  console.log(failures ? `\n${failures} check(s) FAILED` : '\nAll browser checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
