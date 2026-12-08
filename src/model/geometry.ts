import type { Seat, Table } from './types';

/** All positions are in world units. A square table is TABLE_SIZE × TABLE_SIZE. */
export const TABLE_SIZE = 100;
export const SEAT_RADIUS = 20;
export const GRID = 10;
/** How close (world units) a dragged table must be to an edge-join position to snap. */
export const EDGE_SNAP_DISTANCE = 40;
/** Overlap tolerance so tables that merely touch edges are not considered overlapping. */
const OVERLAP_EPS = 0.5;

export interface Point {
  x: number;
  y: number;
}

export interface Viewport {
  scale: number;
  tx: number;
  ty: number;
}

export function snapToGrid(v: number, grid = GRID): number {
  return Math.round(v / grid) * grid;
}

export function normalizeRotation(deg: number): number {
  const r = Math.round(deg / 45) * 45;
  return ((r % 360) + 360) % 360;
}

/** Screen (client) coordinates relative to the canvas origin → world coordinates. */
export function screenToWorld(p: Point, v: Viewport): Point {
  return { x: (p.x - v.tx) / v.scale, y: (p.y - v.ty) / v.scale };
}

export function worldToScreen(p: Point, v: Viewport): Point {
  return { x: p.x * v.scale + v.tx, y: p.y * v.scale + v.ty };
}

/** Zoom by `factor` keeping the screen point `anchor` fixed over the same world point. */
export function zoomAt(v: Viewport, anchor: Point, factor: number, min = 0.15, max = 4): Viewport {
  const scale = Math.min(max, Math.max(min, v.scale * factor));
  const world = screenToWorld(anchor, v);
  return { scale, tx: anchor.x - world.x * scale, ty: anchor.y - world.y * scale };
}

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export function fitViewport(b: Bounds, width: number, height: number, padding = 16): Viewport {
  const bw = Math.max(1, b.maxX - b.minX);
  const bh = Math.max(1, b.maxY - b.minY);
  const scale = Math.max(
    0.05,
    Math.min((width - padding * 2) / bw, (height - padding * 2) / bh),
  );
  return {
    scale,
    tx: (width - bw * scale) / 2 - b.minX * scale,
    ty: (height - bh * scale) / 2 - b.minY * scale,
  };
}

export function tableCorners(t: Pick<Table, 'x' | 'y' | 'rotation'>, size = TABLE_SIZE): Point[] {
  const h = size / 2;
  const a = (t.rotation * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [
    [-h, -h],
    [h, -h],
    [h, h],
    [-h, h],
  ].map(([dx, dy]) => ({ x: t.x + dx * c - dy * s, y: t.y + dx * s + dy * c }));
}

function project(points: Point[], axis: Point): [number, number] {
  let min = Infinity;
  let max = -Infinity;
  for (const p of points) {
    const d = p.x * axis.x + p.y * axis.y;
    if (d < min) min = d;
    if (d > max) max = d;
  }
  return [min, max];
}

/** Separating-axis test for two convex polygons. Touching edges do not count as overlap. */
export function polygonsOverlap(a: Point[], b: Point[], eps = OVERLAP_EPS): boolean {
  for (const poly of [a, b]) {
    for (let i = 0; i < poly.length; i++) {
      const p1 = poly[i];
      const p2 = poly[(i + 1) % poly.length];
      const len = Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1;
      const axis = { x: -(p2.y - p1.y) / len, y: (p2.x - p1.x) / len };
      const [aMin, aMax] = project(a, axis);
      const [bMin, bMax] = project(b, axis);
      if (Math.min(aMax, bMax) - Math.max(aMin, bMin) <= eps) return false;
    }
  }
  return true;
}

export function tablesOverlap(a: Pick<Table, 'x' | 'y' | 'rotation'>, b: Pick<Table, 'x' | 'y' | 'rotation'>): boolean {
  // Quick reject: circumscribed circles.
  if (Math.hypot(a.x - b.x, a.y - b.y) >= TABLE_SIZE * Math.SQRT2) return false;
  return polygonsOverlap(tableCorners(a), tableCorners(b));
}

/** Two squares can share a full edge only if their rotations differ by a multiple of 90°. */
export function rotationsCompatible(a: number, b: number): boolean {
  return (((a - b) % 90) + 90) % 90 === 0;
}

export interface TableDrop {
  x: number;
  y: number;
  kind: 'edge' | 'grid';
  /** table this one joins edge-to-edge with (edge snaps only) */
  joinedWith?: string;
  /** shared edge segment for the snap preview (edge snaps only) */
  edge?: [Point, Point];
  /** true if the proposed position overlaps another table (drop is not allowed) */
  overlaps: boolean;
}

/**
 * Work out where a dragged table should land, given the raw (unsnapped) centre.
 * Prefers a rotation-aware edge-to-edge join with a nearby compatible table,
 * otherwise snaps to the grid. Never proposes an overlapping edge snap.
 */
export function computeTableDrop(tables: Table[], id: string, raw: Point): TableDrop {
  const self = tables.find((t) => t.id === id);
  if (!self) return { ...raw, kind: 'grid', overlaps: false };
  const others = tables.filter((t) => t.id !== id);
  const overlapsAny = (x: number, y: number) =>
    others.some((o) => tablesOverlap({ x, y, rotation: self.rotation }, o));

  let best: { x: number; y: number; d: number; other: Table; n: Point } | null = null;
  for (const o of others) {
    if (!rotationsCompatible(self.rotation, o.rotation)) continue;
    for (let k = 0; k < 4; k++) {
      const a = ((o.rotation + 90 * k) * Math.PI) / 180;
      const n = { x: Math.cos(a), y: Math.sin(a) };
      const tx = o.x + n.x * TABLE_SIZE;
      const ty = o.y + n.y * TABLE_SIZE;
      const d = Math.hypot(tx - raw.x, ty - raw.y);
      if (d > EDGE_SNAP_DISTANCE) continue;
      if (best && d >= best.d) continue;
      if (overlapsAny(tx, ty)) continue;
      best = { x: tx, y: ty, d, other: o, n };
    }
  }
  if (best) {
    const { other, n } = best;
    const mid = { x: other.x + (n.x * TABLE_SIZE) / 2, y: other.y + (n.y * TABLE_SIZE) / 2 };
    const half = TABLE_SIZE / 2;
    const tan = { x: -n.y, y: n.x };
    return {
      x: round2(best.x),
      y: round2(best.y),
      kind: 'edge',
      joinedWith: other.id,
      edge: [
        { x: mid.x - tan.x * half, y: mid.y - tan.y * half },
        { x: mid.x + tan.x * half, y: mid.y + tan.y * half },
      ],
      overlaps: false,
    };
  }
  const x = snapToGrid(raw.x);
  const y = snapToGrid(raw.y);
  return { x, y, kind: 'grid', overlaps: overlapsAny(x, y) };
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

/** Pairs of tables that share a full edge (used for tests and display). */
export function tablesJoined(a: Table, b: Table): boolean {
  if (!rotationsCompatible(a.rotation, b.rotation)) return false;
  for (let k = 0; k < 4; k++) {
    const ang = ((b.rotation + 90 * k) * Math.PI) / 180;
    const tx = b.x + Math.cos(ang) * TABLE_SIZE;
    const ty = b.y + Math.sin(ang) * TABLE_SIZE;
    if (Math.hypot(tx - a.x, ty - a.y) < 0.5) return true;
  }
  return false;
}

export function seatsOverlap(a: Point, b: Point): boolean {
  return Math.hypot(a.x - b.x, a.y - b.y) < SEAT_RADIUS * 2 - 0.5;
}

export function seatOverlapsTable(s: Point, t: Table): boolean {
  // Transform seat centre into table-local coordinates and do circle/box test.
  const a = (-t.rotation * Math.PI) / 180;
  const dx = s.x - t.x;
  const dy = s.y - t.y;
  const lx = dx * Math.cos(a) - dy * Math.sin(a);
  const ly = dx * Math.sin(a) + dy * Math.cos(a);
  const h = TABLE_SIZE / 2;
  const cx = Math.max(-h, Math.min(h, lx));
  const cy = Math.max(-h, Math.min(h, ly));
  return Math.hypot(lx - cx, ly - cy) < SEAT_RADIUS - 0.5;
}

export function nearestTable(p: Point, tables: Table[]): Table | null {
  let best: Table | null = null;
  let bestD = Infinity;
  for (const t of tables) {
    const d = Math.hypot(t.x - p.x, t.y - p.y);
    if (d < bestD) {
      bestD = d;
      best = t;
    }
  }
  return best;
}

export function layoutBounds(tables: Table[], seats: Seat[], extra: Bounds): Bounds {
  const b = { ...extra };
  const r = (TABLE_SIZE * Math.SQRT2) / 2;
  for (const t of tables) {
    b.minX = Math.min(b.minX, t.x - r);
    b.maxX = Math.max(b.maxX, t.x + r);
    b.minY = Math.min(b.minY, t.y - r);
    b.maxY = Math.max(b.maxY, t.y + r);
  }
  for (const s of seats) {
    b.minX = Math.min(b.minX, s.x - SEAT_RADIUS);
    b.maxX = Math.max(b.maxX, s.x + SEAT_RADIUS);
    b.minY = Math.min(b.minY, s.y - SEAT_RADIUS);
    b.maxY = Math.max(b.maxY, s.y + SEAT_RADIUS);
  }
  return b;
}

/** Find a free spot near `p` for a new table (spiral search on the grid). */
export function findFreeTableSpot(tables: Table[], p: Point, rotation = 0): Point {
  const start = { x: snapToGrid(p.x), y: snapToGrid(p.y) };
  for (let ring = 0; ring < 40; ring++) {
    for (let i = -ring; i <= ring; i++) {
      for (let j = -ring; j <= ring; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== ring) continue;
        const c = { x: start.x + i * 30, y: start.y + j * 30, rotation };
        if (!tables.some((t) => tablesOverlap(c, t))) return { x: c.x, y: c.y };
      }
    }
  }
  return start;
}

export function findFreeSeatSpot(seats: Seat[], tables: Table[], p: Point): Point {
  const start = { x: snapToGrid(p.x), y: snapToGrid(p.y) };
  for (let ring = 0; ring < 40; ring++) {
    for (let i = -ring; i <= ring; i++) {
      for (let j = -ring; j <= ring; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== ring) continue;
        const c = { x: start.x + i * 20, y: start.y + j * 20 };
        if (seats.some((s) => seatsOverlap(c, s))) continue;
        if (tables.some((t) => seatOverlapsTable(c, t))) continue;
        return c;
      }
    }
  }
  return start;
}
