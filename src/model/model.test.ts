import { describe, expect, it } from 'vitest';
import {
  EDGE_SNAP_DISTANCE,
  TABLE_SIZE,
  computeTableDrop,
  fitViewport,
  screenToWorld,
  seatOverlapsTable,
  seatsOverlap,
  tablesJoined,
  tablesOverlap,
  worldToScreen,
  zoomAt,
} from './geometry';
import { referenceLayout, tonightLayout } from './layouts';
import {
  OpError,
  addDish,
  addSeat,
  addTable,
  assignSeat,
  blankGuest,
  deleteDish,
  deleteGuest,
  deleteSeat,
  dropSeat,
  dropTable,
  emptyDinner,
  renameDish,
  replaceLayout,
  rotateTable,
  saveGuest,
  swapSeats,
  unassign,
} from './ops';
import { sampleDinner } from './sample';
import { choiceLabel, dishTotals, matchesDishFilter, searchGuests, seatCounts } from './selectors';
import type { AppData, Guest, Table } from './types';
import { validateData, validateEnvelope, makeEnvelope } from './validate';
import { exportJson, loadData, parseBackup, saveData, STORAGE_KEY } from '../state/storage';

function withMenu(): AppData {
  let d = emptyDinner();
  d = addDish(d, 'starter', 'Soup');
  d = addDish(d, 'starter', 'Pate');
  d = addDish(d, 'main', 'Beef');
  d = addDish(d, 'main', 'Fish');
  d = addDish(d, 'dessert', 'Trifle');
  return d;
}
const dishId = (d: AppData, name: string) => d.dishes.find((x) => x.name === name)!.id;

function addGuest(d: AppData, p: Partial<Guest>): { d: AppData; g: Guest } {
  const g = { ...blankGuest(), ...p };
  return { d: saveGuest(d, g), g };
}

class MemStorage implements Storage {
  m = new Map<string, string>();
  failWrites = false;
  get length() {
    return this.m.size;
  }
  clear() {
    this.m.clear();
  }
  getItem(k: string) {
    return this.m.has(k) ? this.m.get(k)! : null;
  }
  key(i: number) {
    return [...this.m.keys()][i] ?? null;
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
  setItem(k: string, v: string) {
    if (this.failWrites) throw new DOMException('Quota exceeded', 'QuotaExceededError');
    this.m.set(k, v);
  }
}

describe('search', () => {
  const guests: Guest[] = [
    { ...blankGuest(), name: 'Margaret Smith', room: '12' },
    { ...blankGuest(), name: 'Arthur Jones', room: '112' },
    { ...blankGuest(), name: '', room: '204' },
    { ...blankGuest(), name: 'margery Lee', room: '12' },
  ];
  it('matches partial names, ignoring case', () => {
    expect(searchGuests(guests, 'marg').map((g) => g.name)).toEqual(['Margaret Smith', 'margery Lee']);
    expect(searchGuests(guests, 'MARG')).toHaveLength(2);
    expect(searchGuests(guests, 'jones')).toHaveLength(1);
  });
  it('matches partial room numbers and handles duplicate rooms', () => {
    expect(searchGuests(guests, '12')).toHaveLength(3); // 12, 112, 12
    expect(searchGuests(guests, '204')).toHaveLength(1);
    expect(searchGuests(guests, '  ')).toHaveLength(4);
  });
});

describe('guests and totals', () => {
  it('requires a name or room, and allergy details when an allergy is recorded', () => {
    const d = withMenu();
    expect(() => saveGuest(d, blankGuest())).toThrow(OpError);
    expect(() => saveGuest(d, { ...blankGuest(), room: '5', allergyStatus: 'recorded', allergyDetails: '  ' })).toThrow(/allergy/i);
    expect(saveGuest(d, { ...blankGuest(), room: '5' }).guests).toHaveLength(1);
    expect(saveGuest(d, { ...blankGuest(), name: 'Ann' }).guests).toHaveLength(1);
  });

  it('allows duplicate names and rooms as separate guests', () => {
    let d = withMenu();
    d = addGuest(d, { name: 'Pat', room: '10' }).d;
    d = addGuest(d, { name: 'Pat', room: '10' }).d;
    expect(d.guests).toHaveLength(2);
    expect(new Set(d.guests.map((g) => g.id)).size).toBe(2);
  });

  it('counts not entered and no-course separately and updates after edit/delete', () => {
    let d = withMenu();
    const soup = dishId(d, 'Soup');
    const beef = dishId(d, 'Beef');
    const fish = dishId(d, 'Fish');
    let r = addGuest(d, { name: 'A', starter: soup, main: beef, dessert: 'none' });
    d = r.d;
    const a = r.g;
    r = addGuest(d, { name: 'B', starter: soup, main: fish });
    d = r.d;
    const b = r.g;
    d = addGuest(d, { room: '9', starter: 'none', main: beef }).d;

    let t = dishTotals(d);
    const count = (course: number, name: string) => t[course].dishes.find((x) => x.dish.name === name)!.count;
    expect(count(0, 'Soup')).toBe(2);
    expect(t[0].noCourse).toBe(1);
    expect(t[0].notEntered).toBe(0);
    expect(count(1, 'Beef')).toBe(2);
    expect(count(1, 'Fish')).toBe(1);
    expect(t[2].noCourse).toBe(1);
    expect(t[2].notEntered).toBe(2);

    d = saveGuest(d, { ...a, main: fish });
    t = dishTotals(d);
    expect(count(1, 'Beef')).toBe(1);
    expect(count(1, 'Fish')).toBe(2);

    d = deleteGuest(d, b.id);
    t = dishTotals(d);
    expect(count(1, 'Fish')).toBe(1);
    expect(count(0, 'Soup')).toBe(1);
  });

  it('includes unseated guests in totals', () => {
    let d = { ...withMenu(), layout: tonightLayout() };
    const soup = dishId(d, 'Soup');
    const r = addGuest(d, { name: 'Seated', starter: soup });
    d = assignSeat(r.d, r.g.id, d.layout.seats[0].id);
    d = addGuest(d, { name: 'Unseated', starter: soup }).d;
    expect(dishTotals(d)[0].dishes[0].count).toBe(2);
    expect(seatCounts(d)).toEqual({ total: 2, seated: 1, unseated: 1 });
  });

  it('filters by dish, no-course and not-entered', () => {
    let d = withMenu();
    const soup = dishId(d, 'Soup');
    const r = addGuest(d, { name: 'A', starter: soup, main: 'none' });
    d = r.d;
    expect(matchesDishFilter(r.g, `dish:${soup}`)).toBe(true);
    expect(matchesDishFilter(r.g, 'main:none')).toBe(true);
    expect(matchesDishFilter(r.g, 'dessert:unset')).toBe(true);
    expect(matchesDishFilter(r.g, 'starter:unset')).toBe(false);
  });
});

describe('menu', () => {
  it('rename keeps references and updates the displayed name', () => {
    let d = withMenu();
    const soup = dishId(d, 'Soup');
    d = addGuest(d, { name: 'A', starter: soup }).d;
    d = renameDish(d, soup, 'Tomato soup');
    expect(d.guests[0].starter).toBe(soup);
    expect(choiceLabel(d, 'starter', d.guests[0].starter)).toBe('Tomato soup');
  });
  it('blocks deleting a referenced dish unless reassigned explicitly', () => {
    let d = withMenu();
    const soup = dishId(d, 'Soup');
    const pate = dishId(d, 'Pate');
    d = addGuest(d, { name: 'A', starter: soup }).d;
    expect(() => deleteDish(d, soup)).toThrow(/ordered/);
    expect(() => deleteDish(d, soup, dishId(d, 'Beef'))).toThrow(OpError); // wrong course
    const moved = deleteDish(d, soup, pate);
    expect(moved.guests[0].starter).toBe(pate);
    expect(deleteDish(d, soup, null).guests[0].starter).toBeNull();
    expect(deleteDish(d, soup, 'none').guests[0].starter).toBe('none');
    // unreferenced dish deletes directly
    expect(deleteDish(d, pate).dishes.some((x) => x.id === pate)).toBe(false);
  });
  it('rejects duplicate dish names within a course', () => {
    expect(() => addDish(withMenu(), 'starter', 'soup')).toThrow(OpError);
  });
});

describe('seating', () => {
  function seated() {
    let d: AppData = { ...withMenu(), layout: tonightLayout() };
    const r1 = addGuest(d, { name: 'One', main: dishId(d, 'Beef') });
    const r2 = addGuest(r1.d, { name: 'Two', main: dishId(d, 'Fish') });
    d = r2.d;
    const [s1, s2, s3] = d.layout.seats;
    d = assignSeat(d, r1.g.id, s1.id);
    d = assignSeat(d, r2.g.id, s2.id);
    return { d, g1: r1.g, g2: r2.g, s1, s2, s3 };
  }

  it('refuses to put two guests in one seat', () => {
    const { d, g2, s1 } = seated();
    expect(() => assignSeat(d, g2.id, s1.id)).toThrow(/taken/);
  });

  it('moving a guest frees the old seat (a guest never occupies two seats)', () => {
    const { d, g1, s1, s3 } = seated();
    const m = assignSeat(d, g1.id, s3.id);
    expect(m.guests.filter((g) => g.seatId === s1.id)).toHaveLength(0);
    expect(m.guests.find((g) => g.id === g1.id)!.seatId).toBe(s3.id);
    expect(m.guests.find((g) => g.id === g1.id)!.main).toBe(g1.main);
  });

  it('swaps occupied seats', () => {
    const { d, g1, g2, s1, s2 } = seated();
    const m = swapSeats(d, s1.id, s2.id);
    expect(m.guests.find((g) => g.id === g1.id)!.seatId).toBe(s2.id);
    expect(m.guests.find((g) => g.id === g2.id)!.seatId).toBe(s1.id);
  });

  it('unassign keeps the pre-order', () => {
    const { d, g1 } = seated();
    const m = unassign(d, g1.id);
    const g = m.guests.find((x) => x.id === g1.id)!;
    expect(g.seatId).toBeNull();
    expect(g.main).toBe(g1.main);
  });

  it('deleting an occupied seat returns the guest to unseated, keeping their order', () => {
    const { d, g1, s1 } = seated();
    const m = deleteSeat(d, s1.id);
    expect(m.layout.seats.some((s) => s.id === s1.id)).toBe(false);
    const g = m.guests.find((x) => x.id === g1.id)!;
    expect(g.seatId).toBeNull();
    expect(g.main).toBe(g1.main);
    expect(m.guests).toHaveLength(2);
  });

  it('replacing the layout unseats affected guests without losing records', () => {
    const { d } = seated();
    const m = replaceLayout(d, referenceLayout());
    expect(m.guests).toHaveLength(2);
    expect(m.guests.every((g) => g.seatId === null)).toBe(true);
    expect(seatCounts(m).unseated).toBe(2);
  });

  it('moving a seat keeps its guest (assignment by stable seat id)', () => {
    const { d, g1, s1 } = seated();
    const m = dropSeat(d, s1.id, { x: 2000, y: 2000 });
    expect(m.layout.seats.find((s) => s.id === s1.id)).toMatchObject({ x: 2000, y: 2000 });
    expect(m.guests.find((g) => g.id === g1.id)!.seatId).toBe(s1.id);
  });

  it('seats snap to grid and cannot be dropped on top of another seat', () => {
    const { d, s1, s2 } = seated();
    const m = dropSeat(d, s1.id, { x: 1003, y: 996 });
    expect(m.layout.seats.find((s) => s.id === s1.id)).toMatchObject({ x: 1000, y: 1000 });
    expect(() => dropSeat(d, s1.id, { x: s2.x + 5, y: s2.y })).toThrow(/overlap/);
  });
});

describe('layouts', () => {
  it('reference room: 12 separate 45° squares in 3 columns × 4 rows, no overlaps', () => {
    const l = referenceLayout();
    expect(l.tables).toHaveLength(12);
    expect(new Set(l.tables.map((t) => t.x)).size).toBe(3);
    expect(new Set(l.tables.map((t) => t.y)).size).toBe(4);
    expect(l.tables.every((t) => t.rotation === 45)).toBe(true);
    for (const a of l.tables) for (const b of l.tables) if (a !== b) {
      expect(tablesOverlap(a, b)).toBe(false);
      expect(tablesJoined(a, b)).toBe(false);
    }
  });

  it("tonight's preset: 42 seats, 3×8 + 3×6, paired tables joined edge-to-edge, nothing overlaps", () => {
    const l = tonightLayout();
    expect(l.seats).toHaveLength(42);
    expect(l.tables).toHaveLength(12);
    const byGroup = new Map<string, number>();
    for (const s of l.seats) byGroup.set(s.label[0], (byGroup.get(s.label[0]) ?? 0) + 1);
    expect([...byGroup.values()].sort()).toEqual([6, 6, 6, 8, 8, 8]);
    expect(new Set(l.seats.map((s) => s.label)).size).toBe(42);
    const groups = new Map<string, Table[]>();
    for (const t of l.tables) groups.set(t.group, [...(groups.get(t.group) ?? []), t]);
    expect(groups.size).toBe(6);
    for (const [, ts] of groups) {
      expect(ts).toHaveLength(2);
      expect(tablesJoined(ts[0], ts[1])).toBe(true);
      expect(ts[0].x).toBe(ts[1].x); // same column
    }
    for (const a of l.tables) for (const b of l.tables) if (a !== b) expect(tablesOverlap(a, b)).toBe(false);
    for (const a of l.seats) {
      for (const b of l.seats) if (a !== b) expect(seatsOverlap(a, b)).toBe(false);
      for (const t of l.tables) expect(seatOverlapsTable(a, t)).toBe(false);
    }
  });

  it('adding tables/seats finds a clear spot', () => {
    const d = { ...emptyDinner(), layout: tonightLayout() };
    const t = addTable(d, { x: 150, y: 260 });
    const nt = t.data.layout.tables.find((x) => x.id === t.id)!;
    expect(t.data.layout.tables.filter((o) => o.id !== nt.id).some((o) => tablesOverlap(o, nt))).toBe(false);
    const s = addSeat(d, { x: 150, y: 260 });
    const ns = s.data.layout.seats.find((x) => x.id === s.id)!;
    expect(d.layout.seats.some((o) => seatsOverlap(o, ns))).toBe(false);
  });
});

describe('geometry: snapping, rotation, coordinates', () => {
  const T = (id: string, x: number, y: number, rotation = 0): Table => ({ id, label: id, group: '', x, y, rotation });

  it('snaps to the grid when no table edge is near', () => {
    const drop = computeTableDrop([T('a', 0, 0), T('b', 500, 500)], 'b', { x: 503, y: 497 });
    expect(drop).toMatchObject({ x: 500, y: 500, kind: 'grid', overlaps: false });
  });

  it('snaps unrotated squares edge-to-edge', () => {
    const drop = computeTableDrop([T('a', 0, 0), T('b', 500, 500)], 'b', { x: 112, y: 9 });
    expect(drop).toMatchObject({ x: TABLE_SIZE, y: 0, kind: 'edge', joinedWith: 'a', overlaps: false });
  });

  it('snaps 45° squares along their rotated edge normal', () => {
    const tables = [T('a', 0, 0, 45), T('b', 500, 500, 45)];
    const off = TABLE_SIZE / Math.SQRT2; // 70.71
    const drop = computeTableDrop(tables, 'b', { x: off + 10, y: off - 8 });
    expect(drop.kind).toBe('edge');
    expect(drop.x).toBeCloseTo(off, 1);
    expect(drop.y).toBeCloseTo(off, 1);
    const moved = tables.map((t) => (t.id === 'b' ? { ...t, x: drop.x, y: drop.y } : t));
    expect(tablesOverlap(moved[0], moved[1])).toBe(false);
    expect(tablesJoined(moved[0], moved[1])).toBe(true);
    // the preview edge is the shared 45° edge, of full table length
    const [p, q] = drop.edge!;
    expect(Math.hypot(q.x - p.x, q.y - p.y)).toBeCloseTo(TABLE_SIZE, 3);
  });

  it('treats 0° and 90° as compatible but does not edge-snap 0° to 45°', () => {
    expect(computeTableDrop([T('a', 0, 0, 90), T('b', 500, 0, 0)], 'b', { x: 0, y: 105 }).kind).toBe('edge');
    const d = computeTableDrop([T('a', 0, 0, 45), T('b', 500, 0, 0)], 'b', { x: 100, y: 0 });
    expect(d.kind).toBe('grid');
    expect(d.overlaps).toBe(true); // 45° diamond pokes into the square: drop is refused
  });

  it('does not snap from too far away', () => {
    const d = computeTableDrop([T('a', 0, 0), T('b', 500, 500)], 'b', { x: TABLE_SIZE + EDGE_SNAP_DISTANCE + 20, y: 0 });
    expect(d.kind).toBe('grid');
  });

  it('never edge-snaps into a spot occupied by a third table', () => {
    const d = computeTableDrop([T('a', 0, 0), T('c', 100, 0), T('b', 500, 500)], 'b', { x: 105, y: 0 });
    expect(d.kind === 'edge' ? d.joinedWith : null).not.toBe('a'); // (100,0) is taken by c
    expect(d.overlaps && d.kind === 'edge').toBe(false);
  });

  it('dropTable refuses overlaps and allows separating joined tables', () => {
    let d: AppData = { ...emptyDinner(), layout: { tables: [T('a', 0, 0), T('b', 100, 0)], seats: [] } };
    expect(() => dropTable(d, 'b', { x: 50, y: 0 })).toThrow(/overlap/);
    d = dropTable(d, 'b', { x: 400, y: 0 });
    expect(tablesJoined(d.layout.tables[0], d.layout.tables[1])).toBe(false);
    d = dropTable(d, 'b', { x: 95, y: 20 });
    expect(tablesJoined(d.layout.tables[0], d.layout.tables[1])).toBe(true);
  });

  it('rotates in 45° steps and blocks a rotation that would overlap', () => {
    let d: AppData = { ...emptyDinner(), layout: { tables: [T('a', 0, 0), T('b', 300, 0)], seats: [] } };
    d = rotateTable(d, 'b');
    expect(d.layout.tables[1].rotation).toBe(45);
    for (let i = 0; i < 7; i++) d = rotateTable(d, 'b');
    expect(d.layout.tables[1].rotation).toBe(0);
    const joined: AppData = { ...emptyDinner(), layout: { tables: [T('a', 0, 0), T('b', 100, 0)], seats: [] } };
    expect(() => rotateTable(joined, 'b')).toThrow(/overlap/);
  });

  it('converts between screen and world coordinates under pan and zoom', () => {
    const v = { scale: 0.5, tx: 40, ty: -20 };
    const w = { x: 300, y: 700 };
    const s = worldToScreen(w, v);
    expect(s).toEqual({ x: 190, y: 330 });
    expect(screenToWorld(s, v)).toEqual(w);
    // zooming keeps the anchor fixed over the same world point
    const z = zoomAt(v, s, 2);
    expect(z.scale).toBe(1);
    const back = screenToWorld(s, z);
    expect(back.x).toBeCloseTo(300);
    expect(back.y).toBeCloseTo(700);
  });

  it('fit puts the whole bounds on screen', () => {
    const v = fitViewport({ minX: 0, minY: 0, maxX: 780, maxY: 1000 }, 375, 500, 10);
    const tl = worldToScreen({ x: 0, y: 0 }, v);
    const br = worldToScreen({ x: 780, y: 1000 }, v);
    expect(tl.x).toBeGreaterThanOrEqual(0);
    expect(tl.y).toBeGreaterThanOrEqual(0);
    expect(br.x).toBeLessThanOrEqual(375);
    expect(br.y).toBeLessThanOrEqual(500);
  });
});

describe('storage and backups', () => {
  it('round-trips through localStorage', () => {
    const st = new MemStorage();
    const data = sampleDinner();
    expect(saveData(data, st)).toBeNull();
    const loaded = loadData(st);
    expect(loaded.warning).toBeNull();
    expect(loaded.data).toEqual(data);
  });

  it('starts empty with no warning when nothing is stored', () => {
    const r = loadData(new MemStorage());
    expect(r.warning).toBeNull();
    expect(r.data.guests).toHaveLength(0);
    expect(r.data.layout.tables).toHaveLength(12);
    expect(r.data.dinner.isSample).toBe(false);
  });

  it('handles malformed storage gracefully and keeps the unreadable copy', () => {
    const st = new MemStorage();
    st.setItem(STORAGE_KEY, '{not json');
    const r = loadData(st);
    expect(r.warning).toMatch(/could not be read/);
    expect(r.data.guests).toHaveLength(0);
    expect([...st.m.keys()].some((k) => k.startsWith('dinner-seating:unreadable:'))).toBe(true);
  });

  it('reports save failures instead of claiming success', () => {
    const st = new MemStorage();
    st.failWrites = true;
    expect(saveData(sampleDinner(), st)).toMatch(/Not saved/);
    expect(loadData(null).warning).toMatch(/blocking/);
  });

  it('backup export → import round trip is lossless', () => {
    const data = sampleDinner();
    const r = parseBackup(exportJson(data));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data).toEqual(data);
  });

  it('rejects invalid backups with reasons', () => {
    expect(parseBackup('hello').ok).toBe(false);
    expect(parseBackup('{"app":"other"}').ok).toBe(false);
    const good = makeEnvelope(sampleDinner());

    const clone = () => JSON.parse(JSON.stringify(good));
    const dupSeat = clone();
    dupSeat.data.guests[1].seatId = dupSeat.data.guests[0].seatId;
    expect(validateEnvelope(dupSeat).ok).toBe(false);

    const badDish = clone();
    badDish.data.guests[0].main = 'dish_doesnotexist';
    const r = validateEnvelope(badDish);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.join(' ')).toMatch(/main/);

    const wrongCourse = clone();
    wrongCourse.data.guests[0].main = wrongCourse.data.guests[0].starter;
    expect(validateEnvelope(wrongCourse).ok).toBe(false);

    const ghostSeat = clone();
    ghostSeat.data.guests[0].seatId = 'seat_nope';
    expect(validateEnvelope(ghostSeat).ok).toBe(false);

    const noAllergyDetails = clone();
    noAllergyDetails.data.guests[0].allergyStatus = 'recorded';
    noAllergyDetails.data.guests[0].allergyDetails = '';
    expect(validateEnvelope(noAllergyDetails).ok).toBe(false);

    const badRotation = clone();
    badRotation.data.layout.tables[0].rotation = 30;
    expect(validateEnvelope(badRotation).ok).toBe(false);

    const future = clone();
    future.version = 99;
    expect(validateEnvelope(future).ok).toBe(false);

    const anon = clone();
    anon.data.guests[0].name = '';
    anon.data.guests[0].room = '';
    expect(validateEnvelope(anon).ok).toBe(false);
  });

  it('keeps HTML-looking text as plain data', () => {
    const d = saveGuest(withMenu(), { ...blankGuest(), name: '<img src=x onerror=alert(1)>' });
    const r = parseBackup(exportJson(d));
    expect(r.ok && r.data.guests[0].name).toBe('<img src=x onerror=alert(1)>');
  });

  it('sample data is valid and flagged as sample', () => {
    const s = sampleDinner();
    expect(validateData(s)).toEqual([]);
    expect(s.dinner.isSample).toBe(true);
  });
});
