import type { AppData, AllergyStatus, Course, Dish, Guest, Seat, StoredEnvelope, Table } from './types';
import { APP_ID, COURSES, STORAGE_VERSION } from './types';

/**
 * Strict validation of stored/imported data. Returns a list of human-readable
 * problems; an empty list means the data is safe to use. Nothing is coerced
 * silently: an invalid backup is rejected as a whole.
 */
type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const MAX_TEXT = 2000;

export function validateEnvelope(raw: unknown): { ok: true; data: AppData } | { ok: false; errors: string[] } {
  if (!isObj(raw)) return { ok: false, errors: ['File is not a backup from this app.'] };
  if (raw.app !== APP_ID) return { ok: false, errors: ['File is not a backup from this app.'] };
  if (!isNum(raw.version)) return { ok: false, errors: ['Backup has no version number.'] };
  if (raw.version > STORAGE_VERSION)
    return { ok: false, errors: [`Backup was made by a newer version of the app (v${raw.version}).`] };
  // (Future: migrate older versions here.)
  const errors = validateData(raw.data);
  if (errors.length) return { ok: false, errors };
  return { ok: true, data: raw.data as AppData };
}

export function makeEnvelope(data: AppData): StoredEnvelope {
  return { app: APP_ID, version: STORAGE_VERSION, savedAt: new Date().toISOString(), data };
}

function text(errors: string[], where: string, v: unknown, required = false) {
  if (!isStr(v)) errors.push(`${where} must be text.`);
  else if (v.length > MAX_TEXT) errors.push(`${where} is too long.`);
  else if (required && !v.trim()) errors.push(`${where} is empty.`);
}

export function validateData(d: unknown): string[] {
  const errors: string[] = [];
  if (!isObj(d)) return ['Backup data is missing.'];

  if (!isObj(d.dinner)) errors.push('Dinner details are missing.');
  else {
    text(errors, 'Dinner label', d.dinner.label);
    text(errors, 'Dinner date', d.dinner.date);
    if (typeof d.dinner.isSample !== 'boolean') errors.push('Dinner sample flag is invalid.');
  }

  const dishIds = new Map<string, Course>();
  if (!Array.isArray(d.dishes)) errors.push('Menu is missing.');
  else
    d.dishes.forEach((x: unknown, i) => {
      const w = `Dish ${i + 1}`;
      if (!isObj(x)) return errors.push(`${w} is invalid.`);
      const dish = x as Partial<Dish>;
      if (!isStr(dish.id) || !dish.id || dish.id === 'none') errors.push(`${w} has an invalid ID.`);
      else if (dishIds.has(dish.id)) errors.push(`${w} has a duplicate ID.`);
      if (!COURSES.includes(dish.course as Course)) errors.push(`${w} has an invalid course.`);
      text(errors, `${w} name`, dish.name, true);
      if (isStr(dish.id)) dishIds.set(dish.id, dish.course as Course);
    });

  const seatIds = new Set<string>();
  const tableIds = new Set<string>();
  if (!isObj(d.layout)) errors.push('Room layout is missing.');
  else {
    if (!Array.isArray(d.layout.tables)) errors.push('Tables are missing.');
    else
      d.layout.tables.forEach((x: unknown, i) => {
        const w = `Table ${i + 1}`;
        if (!isObj(x)) return errors.push(`${w} is invalid.`);
        const t = x as Partial<Table>;
        if (!isStr(t.id) || !t.id || tableIds.has(t.id)) errors.push(`${w} has a missing or duplicate ID.`);
        else tableIds.add(t.id);
        text(errors, `${w} label`, t.label);
        text(errors, `${w} group`, t.group);
        if (!isNum(t.x) || !isNum(t.y)) errors.push(`${w} position is invalid.`);
        if (!isNum(t.rotation) || t.rotation % 45 !== 0 || t.rotation < 0 || t.rotation >= 360)
          errors.push(`${w} rotation must be a multiple of 45°.`);
      });
    if (!Array.isArray(d.layout.seats)) errors.push('Seats are missing.');
    else
      d.layout.seats.forEach((x: unknown, i) => {
        const w = `Seat ${i + 1}`;
        if (!isObj(x)) return errors.push(`${w} is invalid.`);
        const s = x as Partial<Seat>;
        if (!isStr(s.id) || !s.id || seatIds.has(s.id)) errors.push(`${w} has a missing or duplicate ID.`);
        else seatIds.add(s.id);
        text(errors, `${w} label`, s.label, true);
        if (!isNum(s.x) || !isNum(s.y)) errors.push(`${w} position is invalid.`);
      });
  }

  const guestIds = new Set<string>();
  const occupied = new Set<string>();
  if (!Array.isArray(d.guests)) errors.push('Guest list is missing.');
  else
    d.guests.forEach((x: unknown, i) => {
      const w = `Guest ${i + 1}`;
      if (!isObj(x)) return errors.push(`${w} is invalid.`);
      const g = x as Partial<Guest>;
      if (!isStr(g.id) || !g.id || guestIds.has(g.id)) errors.push(`${w} has a missing or duplicate ID.`);
      else guestIds.add(g.id);
      for (const f of ['name', 'room', 'dietary', 'allergyDetails', 'requests'] as const) text(errors, `${w} ${f}`, g[f]);
      if (isStr(g.name) && isStr(g.room) && !g.name.trim() && !g.room.trim())
        errors.push(`${w} needs a name or room number.`);
      if (!(['unknown', 'none', 'recorded'] as AllergyStatus[]).includes(g.allergyStatus as AllergyStatus))
        errors.push(`${w} has an invalid allergy status.`);
      if (g.allergyStatus === 'recorded' && (!isStr(g.allergyDetails) || !g.allergyDetails.trim()))
        errors.push(`${w} has an allergy recorded without details.`);
      for (const c of COURSES) {
        const v = g[c];
        if (v === null || v === 'none') continue;
        if (!isStr(v) || dishIds.get(v) !== c) errors.push(`${w} ${c} refers to a dish that is not on the ${c} menu.`);
      }
      if (g.seatId !== null) {
        if (!isStr(g.seatId) || !seatIds.has(g.seatId)) errors.push(`${w} is assigned to a seat that does not exist.`);
        else if (occupied.has(g.seatId)) errors.push(`${w} shares a seat with another guest.`);
        else occupied.add(g.seatId);
      }
    });

  return errors.slice(0, 20);
}
