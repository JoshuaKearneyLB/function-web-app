import {
  computeTableDrop,
  findFreeSeatSpot,
  findFreeTableSpot,
  normalizeRotation,
  seatsOverlap,
  snapToGrid,
  tablesOverlap,
  type Point,
} from './geometry';
import { uid } from './ids';
import { nextSeatLabel, nextTableLabel, referenceLayout } from './layouts';
import type { AppData, Choice, Course, Dish, Guest, Layout } from './types';
import { COURSES } from './types';

export class OpError extends Error {}

export function emptyDinner(): AppData {
  return {
    dinner: { label: '', date: '', isSample: false },
    dishes: [],
    guests: [],
    layout: referenceLayout(),
  };
}

export function blankGuest(): Guest {
  return {
    id: uid('guest'),
    name: '',
    room: '',
    starter: null,
    main: null,
    dessert: null,
    dietary: '',
    allergyStatus: 'unknown',
    allergyDetails: '',
    requests: '',
    seatId: null,
  };
}

// ---------- Guests ----------

export function guestProblems(g: Guest): string[] {
  const p: string[] = [];
  if (!g.name.trim() && !g.room.trim()) p.push('Enter a name or a room number.');
  if (g.allergyStatus === 'recorded' && !g.allergyDetails.trim())
    p.push('Describe the allergy, or change the allergy status.');
  return p;
}

function cleanGuest(g: Guest): Guest {
  return {
    ...g,
    name: g.name.trim(),
    room: g.room.trim(),
    dietary: g.dietary.trim(),
    requests: g.requests.trim(),
    allergyDetails: g.allergyStatus === 'recorded' ? g.allergyDetails.trim() : '',
  };
}

/** Insert or update a guest. Seat assignment is not changed through this path. */
export function saveGuest(data: AppData, input: Guest): AppData {
  const g = cleanGuest(input);
  const problems = guestProblems(g);
  if (problems.length) throw new OpError(problems.join(' '));
  for (const c of COURSES) {
    const choice = g[c];
    if (choice && choice !== 'none' && !data.dishes.some((d) => d.id === choice && d.course === c))
      throw new OpError(`Unknown ${c} dish.`);
  }
  const existing = data.guests.find((x) => x.id === g.id);
  if (existing) {
    return {
      ...data,
      guests: data.guests.map((x) => (x.id === g.id ? { ...g, seatId: existing.seatId } : x)),
    };
  }
  return { ...data, guests: [...data.guests, { ...g, seatId: null }] };
}

export function deleteGuest(data: AppData, id: string): AppData {
  return { ...data, guests: data.guests.filter((g) => g.id !== id) };
}

// ---------- Seating ----------

export function guestInSeat(data: AppData, seatId: string): Guest | undefined {
  return data.guests.find((g) => g.seatId === seatId);
}

/** Assign (or move) a guest to an empty seat. Refuses to overwrite an occupied seat. */
export function assignSeat(data: AppData, guestId: string, seatId: string): AppData {
  if (!data.layout.seats.some((s) => s.id === seatId)) throw new OpError('That seat no longer exists.');
  const guest = data.guests.find((g) => g.id === guestId);
  if (!guest) throw new OpError('That guest no longer exists.');
  const occupant = guestInSeat(data, seatId);
  if (occupant && occupant.id !== guestId) throw new OpError('That seat is already taken.');
  return {
    ...data,
    guests: data.guests.map((g) => (g.id === guestId ? { ...g, seatId } : g)),
  };
}

/** Swap the occupants of two seats (either may be empty). */
export function swapSeats(data: AppData, seatA: string, seatB: string): AppData {
  const a = guestInSeat(data, seatA);
  const b = guestInSeat(data, seatB);
  return {
    ...data,
    guests: data.guests.map((g) => {
      if (a && g.id === a.id) return { ...g, seatId: seatB };
      if (b && g.id === b.id) return { ...g, seatId: seatA };
      return g;
    }),
  };
}

export function unassign(data: AppData, guestId: string): AppData {
  return {
    ...data,
    guests: data.guests.map((g) => (g.id === guestId ? { ...g, seatId: null } : g)),
  };
}

/** Replace the whole layout. Guests whose seat disappears go back to the unseated list. */
export function replaceLayout(data: AppData, layout: Layout): AppData {
  const seatIds = new Set(layout.seats.map((s) => s.id));
  return {
    ...data,
    layout,
    guests: data.guests.map((g) => (g.seatId && !seatIds.has(g.seatId) ? { ...g, seatId: null } : g)),
  };
}

// ---------- Layout editing ----------

function withLayout(data: AppData, layout: Partial<Layout>): AppData {
  return { ...data, layout: { ...data.layout, ...layout } };
}

/** Drop a table at a raw world position (applies edge/grid snapping). Refuses overlaps. */
export function dropTable(data: AppData, id: string, raw: Point): AppData {
  const drop = computeTableDrop(data.layout.tables, id, raw);
  if (drop.overlaps) throw new OpError('Tables cannot overlap. Move it to a clear space or next to an edge.');
  return withLayout(data, {
    tables: data.layout.tables.map((t) => (t.id === id ? { ...t, x: drop.x, y: drop.y } : t)),
  });
}

export function rotateTable(data: AppData, id: string, by = 45): AppData {
  const t = data.layout.tables.find((x) => x.id === id);
  if (!t) return data;
  const rotated = { ...t, rotation: normalizeRotation(t.rotation + by) };
  const blocker = data.layout.tables.find((o) => o.id !== id && tablesOverlap(rotated, o));
  if (blocker)
    throw new OpError(`Rotating would overlap ${blocker.label}. Drag the tables apart first.`);
  return withLayout(data, { tables: data.layout.tables.map((x) => (x.id === id ? rotated : x)) });
}

export function addTable(data: AppData, near: Point): { data: AppData; id: string } {
  const p = findFreeTableSpot(data.layout.tables, near);
  const id = uid('tbl');
  const table = { id, label: nextTableLabel(data.layout.tables), group: '', x: p.x, y: p.y, rotation: 0 };
  return { data: withLayout(data, { tables: [...data.layout.tables, table] }), id };
}

export function deleteTable(data: AppData, id: string): AppData {
  return withLayout(data, { tables: data.layout.tables.filter((t) => t.id !== id) });
}

export function updateTable(data: AppData, id: string, patch: { label?: string; group?: string }): AppData {
  return withLayout(data, {
    tables: data.layout.tables.map((t) =>
      t.id === id
        ? { ...t, label: patch.label?.trim() || t.label, group: patch.group !== undefined ? patch.group.trim() : t.group }
        : t,
    ),
  });
}

export function addSeat(data: AppData, near: Point): { data: AppData; id: string } {
  const p = findFreeSeatSpot(data.layout.seats, data.layout.tables, near);
  const id = uid('seat');
  const seat = { id, label: nextSeatLabel(data.layout.seats), x: p.x, y: p.y };
  return { data: withLayout(data, { seats: [...data.layout.seats, seat] }), id };
}

/** Move a seat (grid-snapped). Its guest stays assigned because assignment uses the seat ID. */
export function dropSeat(data: AppData, id: string, raw: Point): AppData {
  const p = { x: snapToGrid(raw.x), y: snapToGrid(raw.y) };
  if (data.layout.seats.some((s) => s.id !== id && seatsOverlap(p, s)))
    throw new OpError('Seats cannot overlap. Drop it in a clear space.');
  return withLayout(data, {
    seats: data.layout.seats.map((s) => (s.id === id ? { ...s, ...p } : s)),
  });
}

export function relabelSeat(data: AppData, id: string, label: string): AppData {
  const l = label.trim();
  if (!l) throw new OpError('Seat label cannot be empty.');
  if (data.layout.seats.some((s) => s.id !== id && s.label.toLowerCase() === l.toLowerCase()))
    throw new OpError(`Another seat is already labelled ${l}.`);
  return withLayout(data, { seats: data.layout.seats.map((s) => (s.id === id ? { ...s, label: l } : s)) });
}

/** Delete a seat. Any guest in it returns to the unseated list with their order intact. */
export function deleteSeat(data: AppData, id: string): AppData {
  return {
    ...withLayout(data, { seats: data.layout.seats.filter((s) => s.id !== id) }),
    guests: data.guests.map((g) => (g.seatId === id ? { ...g, seatId: null } : g)),
  };
}

// ---------- Menu ----------

export function addDish(data: AppData, course: Course, name: string): AppData {
  const n = name.trim();
  if (!n) throw new OpError('Enter a dish name.');
  if (data.dishes.some((d) => d.course === course && d.name.toLowerCase() === n.toLowerCase()))
    throw new OpError(`"${n}" is already on the menu.`);
  const dish: Dish = { id: uid('dish'), course, name: n };
  return { ...data, dishes: [...data.dishes, dish] };
}

export function renameDish(data: AppData, id: string, name: string): AppData {
  const n = name.trim();
  if (!n) throw new OpError('Dish name cannot be empty.');
  const dish = data.dishes.find((d) => d.id === id);
  if (!dish) return data;
  if (data.dishes.some((d) => d.id !== id && d.course === dish.course && d.name.toLowerCase() === n.toLowerCase()))
    throw new OpError(`"${n}" is already on the menu.`);
  return { ...data, dishes: data.dishes.map((d) => (d.id === id ? { ...d, name: n } : d)) };
}

export function dishUsage(data: AppData, id: string): number {
  return data.guests.filter((g) => COURSES.some((c) => g[c] === id)).length;
}

/**
 * Delete a dish. If guests ordered it, `reassignTo` must be given explicitly
 * (another dish of the same course, null = Not entered, 'none' = No course).
 */
export function deleteDish(data: AppData, id: string, reassignTo?: Choice): AppData {
  const dish = data.dishes.find((d) => d.id === id);
  if (!dish) return data;
  const used = dishUsage(data, id);
  if (used > 0 && reassignTo === undefined)
    throw new OpError(`${used} guest(s) ordered "${dish.name}". Choose what their order should become first.`);
  if (reassignTo && reassignTo !== 'none') {
    const target = data.dishes.find((d) => d.id === reassignTo);
    if (!target || target.course !== dish.course || target.id === id) throw new OpError('Pick another dish from the same course.');
  }
  const c = dish.course;
  return {
    ...data,
    dishes: data.dishes.filter((d) => d.id !== id),
    guests: data.guests.map((g) => (g[c] === id ? { ...g, [c]: reassignTo ?? null } : g)),
  };
}
