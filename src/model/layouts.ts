import { SEAT_RADIUS, TABLE_SIZE, type Bounds } from './geometry';
import { uid } from './ids';
import type { Layout, Seat, Table } from './types';

/** Fixed room outline (world units). Tables may still be dragged anywhere. */
export const ROOM: Bounds = { minX: 0, minY: 0, maxX: 780, maxY: 1000 };
export const ENTRANCE = { x: 390, y: 1000, width: 160 };

const COLUMN_X = [150, 390, 630];
const ROW_Y = [150, 370, 590, 810];

/** Reference room: 12 separate squares, 3 columns × 4 rows, each rotated 45° (diamonds). */
export function referenceLayout(): Layout {
  const tables: Table[] = [];
  ROW_Y.forEach((y, row) =>
    COLUMN_X.forEach((x, col) => {
      tables.push({
        id: uid('tbl'),
        label: `T${row * 3 + col + 1}`,
        group: '',
        x,
        y,
        rotation: 45,
      });
    }),
  );
  return { tables, seats: [] };
}

const GAP = 8; // space between table edge and seat edge
const SIDE = TABLE_SIZE / 2 + GAP + SEAT_RADIUS; // seat centre distance from rectangle centre line

/**
 * Seat offsets for two squares joined into a vertical 100 × 200 rectangle,
 * numbered clockwise from the top end.
 */
function rectangleSeatOffsets(perLongSide: 2 | 3): Array<[number, number]> {
  const endY = TABLE_SIZE + GAP + SEAT_RADIUS;
  const along = perLongSide === 3 ? [-66, 0, 66] : [-50, 50];
  return [
    [0, -endY],
    ...along.map((y) => [SIDE, y] as [number, number]),
    [0, endY],
    ...[...along].reverse().map((y) => [-SIDE, y] as [number, number]),
  ];
}

export const TONIGHT_GROUPS = [
  { name: 'A', col: 0, pair: 0, seats: 8 },
  { name: 'B', col: 1, pair: 0, seats: 8 },
  { name: 'C', col: 2, pair: 0, seats: 8 },
  { name: 'D', col: 0, pair: 1, seats: 6 },
  { name: 'E', col: 1, pair: 1, seats: 6 },
  { name: 'F', col: 2, pair: 1, seats: 6 },
] as const;

/**
 * Tonight's 42-seat setup: within each column, rows 1+2 and rows 3+4 are pushed
 * together edge-to-edge (rotation 0) to form six rectangles. Top row of groups
 * seat 8, bottom row seat 6.
 */
export function tonightLayout(): Layout {
  const tables: Table[] = [];
  const seats: Seat[] = [];
  for (const g of TONIGHT_GROUPS) {
    const x = COLUMN_X[g.col];
    const rowA = g.pair * 2;
    const rowB = rowA + 1;
    const centreY = (ROW_Y[rowA] + ROW_Y[rowB]) / 2;
    const group = `Group ${g.name}`;
    tables.push(
      { id: uid('tbl'), label: `T${rowA * 3 + g.col + 1}`, group, x, y: centreY - TABLE_SIZE / 2, rotation: 0 },
      { id: uid('tbl'), label: `T${rowB * 3 + g.col + 1}`, group, x, y: centreY + TABLE_SIZE / 2, rotation: 0 },
    );
    rectangleSeatOffsets(g.seats === 8 ? 3 : 2).forEach(([dx, dy], i) => {
      seats.push({ id: uid('seat'), label: `${g.name}${i + 1}`, x: x + dx, y: centreY + dy });
    });
  }
  tables.sort((a, b) => Number(a.label.slice(1)) - Number(b.label.slice(1)));
  return { tables, seats };
}

export function nextTableLabel(tables: Table[]): string {
  let n = 1;
  const used = new Set(tables.map((t) => t.label));
  while (used.has(`T${n}`)) n++;
  return `T${n}`;
}

export function nextSeatLabel(seats: Seat[]): string {
  let n = 1;
  const used = new Set(seats.map((s) => s.label));
  while (used.has(`S${n}`)) n++;
  return `S${n}`;
}
