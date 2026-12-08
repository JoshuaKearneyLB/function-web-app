import { nearestTable } from './geometry';
import type { AppData, Choice, Course, Dish, Guest, Seat } from './types';
import { COURSES, COURSE_LABEL } from './types';

export function normalize(s: string): string {
  return s.toLocaleLowerCase().trim();
}

/** Case-insensitive partial match on name or room number. Empty query matches everyone. */
export function matchesSearch(g: Guest, query: string): boolean {
  const q = normalize(query);
  if (!q) return true;
  return normalize(g.name).includes(q) || normalize(g.room).includes(q);
}

export function searchGuests(guests: Guest[], query: string): Guest[] {
  return guests.filter((g) => matchesSearch(g, query));
}

export function guestDisplayName(g: Guest): string {
  return g.name || `Room ${g.room}`;
}

export function sortGuests(guests: Guest[]): Guest[] {
  return [...guests].sort(
    (a, b) =>
      (a.name || '￿').localeCompare(b.name || '￿', undefined, { sensitivity: 'base' }) ||
      a.room.localeCompare(b.room, undefined, { numeric: true }),
  );
}

export interface CourseTotals {
  course: Course;
  dishes: Array<{ dish: Dish; count: number }>;
  notEntered: number;
  noCourse: number;
}

/** Totals over ALL guests (seated and unseated), independent of any list filter. */
export function dishTotals(data: AppData): CourseTotals[] {
  return COURSES.map((course) => {
    const counts = new Map<string, number>();
    let notEntered = 0;
    let noCourse = 0;
    for (const g of data.guests) {
      const c = g[course];
      if (c === null) notEntered++;
      else if (c === 'none') noCourse++;
      else counts.set(c, (counts.get(c) ?? 0) + 1);
    }
    return {
      course,
      dishes: data.dishes.filter((d) => d.course === course).map((dish) => ({ dish, count: counts.get(dish.id) ?? 0 })),
      notEntered,
      noCourse,
    };
  });
}

export function choiceLabel(data: AppData, course: Course, c: Choice): string {
  if (c === null) return 'Not entered';
  if (c === 'none') return `No ${COURSE_LABEL[course].toLowerCase()}`;
  return data.dishes.find((d) => d.id === c)?.name ?? 'Unknown dish';
}

export function shortLabel(s: string, max = 12): string {
  return s.length <= max ? s : `${s.slice(0, max - 1)}…`;
}

/**
 * Filter value for the pre-orders list:
 * '' = all, 'dish:<id>', '<course>:unset', '<course>:none'.
 */
export function matchesDishFilter(g: Guest, filter: string): boolean {
  if (!filter) return true;
  if (filter.startsWith('dish:')) {
    const id = filter.slice(5);
    return COURSES.some((c) => g[c] === id);
  }
  const [course, kind] = filter.split(':') as [Course, string];
  if (!COURSES.includes(course)) return true;
  return kind === 'unset' ? g[course] === null : g[course] === 'none';
}

export function seatReference(data: AppData, seat: Seat): string {
  const t = nearestTable(seat, data.layout.tables);
  if (!t) return `Seat ${seat.label}`;
  const group = t.group ? `${t.group} · ` : '';
  return `Seat ${seat.label} · ${group}near ${t.label}`;
}

export function seatCounts(data: AppData) {
  const seated = data.guests.filter((g) => g.seatId).length;
  return { total: data.guests.length, seated, unseated: data.guests.length - seated };
}
