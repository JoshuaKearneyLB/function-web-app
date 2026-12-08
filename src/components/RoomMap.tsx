import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MutableRefObject, type ReactElement } from 'react';
import {
  SEAT_RADIUS,
  TABLE_SIZE,
  computeTableDrop,
  fitViewport,
  layoutBounds,
  nearestTable,
  screenToWorld,
  seatsOverlap,
  snapToGrid,
  tableCorners,
  zoomAt,
  type Point,
  type Viewport,
} from '../model/geometry';
import { ENTRANCE, ROOM } from '../model/layouts';
import type { Layout, Table } from '../model/types';

export interface SeatInfo {
  occupied: boolean;
  allergy: boolean;
  /** short text shown beside the seat when zoomed in (guest name or dish) */
  note?: string;
}

export type Selection = { kind: 'table' | 'seat'; id: string } | null;

export interface MapApi {
  /** world point currently at the centre of the visible map */
  centre: () => Point;
  fit: () => void;
}

interface Props {
  layout: Layout;
  mode: 'service' | 'edit';
  seatInfo: Map<string, SeatInfo>;
  selected: Selection;
  /** seats to highlight (e.g. when choosing a destination seat) */
  highlightSeats?: Set<string>;
  onSeatTap: (seatId: string) => void;
  onTableTap: (tableId: string) => void;
  onBackgroundTap: () => void;
  onTableDrop: (id: string, raw: Point) => void;
  onSeatDrop: (id: string, raw: Point) => void;
  apiRef?: MutableRefObject<MapApi | null>;
}

const TAP_SLOP = 8; // screen px of movement before a press becomes a drag
const MIN_HIT_PX = 24; // minimum seat hit radius in screen px
const MIN_SCALE = 0.15;
const MAX_SCALE = 4;

type Target = { kind: 'seat' | 'table'; id: string; offset: Point } | { kind: 'bg' };
type Gesture =
  | { type: 'press'; pointerId: number; start: Point; target: Target }
  | { type: 'pan'; pointerId: number; last: Point }
  | { type: 'drag'; pointerId: number; kind: 'seat' | 'table'; id: string; offset: Point }
  | { type: 'pinch'; startDist: number; startMid: Point; startView: Viewport };

function pointInTable(p: Point, t: Table): boolean {
  const a = (-t.rotation * Math.PI) / 180;
  const dx = p.x - t.x;
  const dy = p.y - t.y;
  const lx = dx * Math.cos(a) - dy * Math.sin(a);
  const ly = dx * Math.sin(a) + dy * Math.cos(a);
  return Math.abs(lx) <= TABLE_SIZE / 2 && Math.abs(ly) <= TABLE_SIZE / 2;
}

export function RoomMap(props: Props) {
  const { layout, mode, seatInfo, selected, highlightSeats, apiRef } = props;
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, setView] = useState<Viewport>({ scale: 0.5, tx: 0, ty: 0 });
  const viewRef = useRef(view);
  viewRef.current = view;
  const [drag, setDrag] = useState<{ kind: 'seat' | 'table'; id: string; x: number; y: number } | null>(null);
  const dragRef = useRef(drag);
  dragRef.current = drag;
  const gesture = useRef<Gesture | null>(null);
  const pointers = useRef(new Map<number, Point>());
  /** until the user pans/zooms, keep the room fitted when the map is resized */
  const userMoved = useRef(false);
  const propsRef = useRef(props);
  propsRef.current = props;

  const fit = useCallback(() => {
    const el = wrapRef.current;
    if (!el) return;
    const { clientWidth: w, clientHeight: h } = el;
    if (!w || !h) return;
    const b = layoutBounds(propsRef.current.layout.tables, propsRef.current.layout.seats, {
      ...ROOM,
      minY: ROOM.minY - 70, // space for the zoom controls
      maxY: ROOM.maxY + 45, // ENTRANCE label
    });
    const v = fitViewport(b, w, h, 12);
    setView({ ...v, scale: Math.min(MAX_SCALE, Math.max(MIN_SCALE, v.scale)) });
  }, []);

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setSize({ w: el.clientWidth, h: el.clientHeight });
      if (!userMoved.current && el.clientWidth && el.clientHeight) fit();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [fit]);

  const local = (e: { clientX: number; clientY: number }): Point => {
    const r = svgRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  useEffect(() => {
    if (!apiRef) return;
    apiRef.current = {
      fit,
      centre: () => {
        const el = wrapRef.current;
        return screenToWorld({ x: (el?.clientWidth ?? 0) / 2, y: (el?.clientHeight ?? 0) / 2 }, viewRef.current);
      },
    };
  }, [apiRef, fit]);

  // Wheel zoom (desktop). Needs a non-passive listener to stop the page scrolling.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      userMoved.current = true;
      const factor = Math.exp(-e.deltaY * 0.0015);
      setView((v) => zoomAt(v, local(e), factor, MIN_SCALE, MAX_SCALE));
    };
    // Suppress the compatibility click a touch generates after pointerup; otherwise it can land on
    // a bottom sheet that the tap has just opened and immediately close it.
    const onTouchEnd = (e: TouchEvent) => e.cancelable && e.preventDefault();
    svg.addEventListener('wheel', onWheel, { passive: false });
    svg.addEventListener('touchend', onTouchEnd, { passive: false });
    return () => {
      svg.removeEventListener('wheel', onWheel);
      svg.removeEventListener('touchend', onTouchEnd);
    };
  }, []);

  const hitTest = (p: Point): Target => {
    const { layout: l, mode: m } = propsRef.current;
    const w = screenToWorld(p, viewRef.current);
    const hitR = Math.max(SEAT_RADIUS + 4, MIN_HIT_PX / viewRef.current.scale);
    let best: { id: string; d: number; x: number; y: number } | null = null;
    for (const s of l.seats) {
      const d = Math.hypot(s.x - w.x, s.y - w.y);
      if (d <= hitR && (!best || d < best.d)) best = { id: s.id, d, x: s.x, y: s.y };
    }
    if (best) return { kind: 'seat', id: best.id, offset: { x: best.x - w.x, y: best.y - w.y } };
    if (m === 'edit') {
      for (let i = l.tables.length - 1; i >= 0; i--) {
        const t = l.tables[i];
        if (pointInTable(w, t)) return { kind: 'table', id: t.id, offset: { x: t.x - w.x, y: t.y - w.y } };
      }
    }
    return { kind: 'bg' };
  };

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    try {
      svgRef.current!.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    if (pointers.current.size === 2) {
      // Second finger: switch to pinch-zoom and abandon any drag in progress.
      const [a, b] = [...pointers.current.values()];
      setDrag(null);
      userMoved.current = true;
      gesture.current = {
        type: 'pinch',
        startDist: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)),
        startMid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
        startView: viewRef.current,
      };
      return;
    }
    if (pointers.current.size > 2) return;
    gesture.current = { type: 'press', pointerId: e.pointerId, start: p, target: hitTest(p) };
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    const g = gesture.current;
    if (!g) return;
    if (g.type === 'pinch') {
      const pts = [...pointers.current.values()];
      if (pts.length < 2) return;
      const [a, b] = pts;
      const dist = Math.max(10, Math.hypot(a.x - b.x, a.y - b.y));
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const sv = g.startView;
      const z = zoomAt(sv, g.startMid, dist / g.startDist, MIN_SCALE, MAX_SCALE);
      setView({ ...z, tx: z.tx + (mid.x - g.startMid.x), ty: z.ty + (mid.y - g.startMid.y) });
      return;
    }
    if (g.pointerId !== e.pointerId) return;
    if (g.type === 'press') {
      if (Math.hypot(p.x - g.start.x, p.y - g.start.y) < TAP_SLOP) return;
      const t = g.target;
      if (propsRef.current.mode === 'edit' && t.kind !== 'bg') {
        gesture.current = { type: 'drag', pointerId: g.pointerId, kind: t.kind, id: t.id, offset: t.offset };
      } else {
        userMoved.current = true;
        gesture.current = { type: 'pan', pointerId: g.pointerId, last: g.start };
      }
      onPointerMove(e);
      return;
    }
    if (g.type === 'pan') {
      const dx = p.x - g.last.x;
      const dy = p.y - g.last.y;
      g.last = p;
      setView((v) => ({ ...v, tx: v.tx + dx, ty: v.ty + dy }));
      return;
    }
    if (g.type === 'drag') {
      const w = screenToWorld(p, viewRef.current);
      setDrag({ kind: g.kind, id: g.id, x: w.x + g.offset.x, y: w.y + g.offset.y });
    }
  };

  const endPointer = (e: React.PointerEvent<SVGSVGElement>, cancelled: boolean) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.delete(e.pointerId);
    const g = gesture.current;
    if (!g) return;
    if (g.type === 'pinch') {
      if (pointers.current.size === 0) gesture.current = null;
      return;
    }
    if (g.pointerId !== e.pointerId) return;
    gesture.current = null;
    const cb = propsRef.current;
    if (g.type === 'press' && !cancelled) {
      const t = g.target;
      if (t.kind === 'seat') cb.onSeatTap(t.id);
      else if (t.kind === 'table') cb.onTableTap(t.id);
      else cb.onBackgroundTap();
    } else if (g.type === 'drag') {
      const d = dragRef.current;
      setDrag(null);
      if (d && !cancelled) {
        if (d.kind === 'table') cb.onTableDrop(d.id, { x: d.x, y: d.y });
        else cb.onSeatDrop(d.id, { x: d.x, y: d.y });
      }
    }
  };

  const zoomBy = (f: number) => {
    userMoved.current = true;
    zoomByRaw(f);
  };
  const zoomByRaw = (f: number) => setView((v) => zoomAt(v, { x: size.w / 2, y: size.h / 2 }, f, MIN_SCALE, MAX_SCALE));

  // ----- rendering -----
  const s = view.scale;
  const tableFont = Math.max(16, 11 / s);
  const groupFont = Math.max(12, 9 / s);
  const seatFont = Math.min(SEAT_RADIUS * 0.95, Math.max(14, 10 / s));
  const showNotes = s >= 0.6;
  const noteFont = Math.max(12, 10 / s);

  const tablePos = (t: Table) => (drag && drag.kind === 'table' && drag.id === t.id ? { ...t, x: drag.x, y: drag.y } : t);
  const tableDrop = drag?.kind === 'table' ? computeTableDrop(layout.tables, drag.id, drag) : null;
  const seatDrop =
    drag?.kind === 'seat'
      ? (() => {
          const p = { x: snapToGrid(drag.x), y: snapToGrid(drag.y) };
          return { ...p, overlaps: layout.seats.some((x) => x.id !== drag.id && seatsOverlap(p, x)) };
        })()
      : null;

  const pts = (t: Pick<Table, 'x' | 'y' | 'rotation'>) =>
    tableCorners(t)
      .map((c) => `${c.x},${c.y}`)
      .join(' ');

  const gapL = ENTRANCE.x - ENTRANCE.width / 2;
  const gapR = ENTRANCE.x + ENTRANCE.width / 2;

  return (
    <div className={`map-wrap ${mode}`} ref={wrapRef}>
      <svg
        ref={svgRef}
        className="map"
        role="application"
        aria-label={mode === 'edit' ? 'Room layout editor' : 'Room seating map'}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => endPointer(e, false)}
        onPointerCancel={(e) => endPointer(e, true)}
        onLostPointerCapture={(e) => endPointer(e, true)}
      >
        <defs>
          <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse">
            <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#e6e6e6" strokeWidth={1 / s} />
          </pattern>
        </defs>
        <g transform={`translate(${view.tx} ${view.ty}) scale(${s})`}>
          {mode === 'edit' && <rect x={-2000} y={-2000} width={5000} height={5000} fill="url(#grid)" />}
          {/* Room outline with entrance gap */}
          <rect x={ROOM.minX} y={ROOM.minY} width={ROOM.maxX} height={ROOM.maxY} fill={mode === 'edit' ? 'rgba(255,255,255,0.6)' : '#fff'} />
          <path
            d={`M ${gapL} ${ROOM.maxY} L ${ROOM.minX} ${ROOM.maxY} L ${ROOM.minX} ${ROOM.minY} L ${ROOM.maxX} ${ROOM.minY} L ${ROOM.maxX} ${ROOM.maxY} L ${gapR} ${ROOM.maxY}`}
            fill="none"
            stroke="#9a9a9a"
            strokeWidth={Math.max(3, 2 / s)}
          />
          <line x1={gapL} y1={ROOM.maxY} x2={gapR} y2={ROOM.maxY} stroke="#c8102e" strokeWidth={Math.max(4, 3 / s)} strokeDasharray="12 8" />
          <text x={ENTRANCE.x} y={ROOM.maxY + Math.max(22, 14 / s) + 4} className="entrance" fontSize={Math.max(20, 13 / s)} textAnchor="middle">
            ENTRANCE
          </text>

          {/* Tables */}
          {layout.tables.map((t0) => {
            const t = tablePos(t0);
            const isSel = selected?.kind === 'table' && selected.id === t.id;
            const isDragging = drag?.kind === 'table' && drag.id === t.id;
            return (
              <g key={t.id} data-table={t.label} className={`table ${isSel ? 'selected' : ''}`} opacity={isDragging ? 0.55 : 1}>
                <polygon points={pts(t)} className="table-shape" strokeWidth={isSel ? Math.max(5, 3 / s) : Math.max(2.5, 1.5 / s)} />
                <text x={t.x} y={t.y + (t.group ? -2 : tableFont * 0.35)} fontSize={tableFont} textAnchor="middle" className="table-label">
                  {t.label}
                </text>
                {t.group && (
                  <text x={t.x} y={t.y + groupFont + 2} fontSize={groupFont} textAnchor="middle" className="group-label">
                    {t.group}
                  </text>
                )}
              </g>
            );
          })}

          {tableDrop && (
            <g pointerEvents="none">
              <polygon
                points={pts({ x: tableDrop.x, y: tableDrop.y, rotation: layout.tables.find((t) => t.id === drag!.id)?.rotation ?? 0 })}
                className={`ghost ${tableDrop.overlaps ? 'bad' : ''}`}
                strokeWidth={Math.max(2, 2 / s)}
              />
              {tableDrop.edge && (
                <line
                  x1={tableDrop.edge[0].x}
                  y1={tableDrop.edge[0].y}
                  x2={tableDrop.edge[1].x}
                  y2={tableDrop.edge[1].y}
                  className="snap-edge"
                  strokeWidth={Math.max(6, 4 / s)}
                />
              )}
            </g>
          )}

          {/* Seats */}
          {layout.seats.map((st) => {
            const isDragging = drag?.kind === 'seat' && drag.id === st.id;
            const seat = isDragging ? { ...st, x: drag!.x, y: drag!.y } : st;
            const info = seatInfo.get(st.id);
            const isSel = selected?.kind === 'seat' && selected.id === st.id;
            const hl = highlightSeats?.has(st.id);
            let note: ReactElement | null = null;
            if (showNotes && info?.note && !isDragging) {
              const t = nearestTable(seat, layout.tables);
              let dx = 0;
              let dy = 1;
              if (t) {
                const len = Math.hypot(seat.x - t.x, seat.y - t.y) || 1;
                dx = (seat.x - t.x) / len;
                dy = (seat.y - t.y) / len;
              }
              const anchor = dx > 0.4 ? 'start' : dx < -0.4 ? 'end' : 'middle';
              const nx = seat.x + dx * (SEAT_RADIUS + 4);
              const ny = seat.y + dy * (SEAT_RADIUS + 4) + (Math.abs(dx) > 0.4 ? noteFont * 0.35 : dy > 0 ? noteFont : -4);
              note = (
                <text x={nx} y={ny} fontSize={noteFont} textAnchor={anchor} className="seat-note">
                  {info.note}
                </text>
              );
            }
            return (
              <g key={st.id} data-seat={st.label} className={`seat ${info?.occupied ? 'occupied' : 'empty'} ${isSel ? 'selected' : ''}`} opacity={isDragging ? 0.6 : 1}>
                {hl && <circle cx={seat.x} cy={seat.y} r={SEAT_RADIUS + 7} className="seat-hl" strokeWidth={Math.max(3, 2 / s)} />}
                <circle cx={seat.x} cy={seat.y} r={SEAT_RADIUS} className="seat-circle" strokeWidth={isSel ? Math.max(5, 3 / s) : 3} />
                <text x={seat.x} y={seat.y + seatFont * 0.35} fontSize={seatFont} textAnchor="middle" className="seat-label">
                  {st.label}
                </text>
                {info?.allergy && (
                  <g transform={`translate(${seat.x + SEAT_RADIUS * 1.15} ${seat.y - SEAT_RADIUS * 0.95}) scale(${Math.max(0.85, 0.5 / s)})`}>
                    <path d="M 0 -11 L 11 8 L -11 8 Z" className="allergy-badge" />
                    <text x={0} y={6} fontSize={13} textAnchor="middle" className="allergy-badge-text">
                      !
                    </text>
                  </g>
                )}
                {note}
              </g>
            );
          })}

          {seatDrop && (
            <circle cx={seatDrop.x} cy={seatDrop.y} r={SEAT_RADIUS} className={`ghost ${seatDrop.overlaps ? 'bad' : ''}`} strokeWidth={Math.max(2, 2 / s)} pointerEvents="none" />
          )}
        </g>
      </svg>
      <div className="map-controls">
        <button className="map-btn" onClick={() => zoomBy(1.3)} aria-label="Zoom in">
          +
        </button>
        <button className="map-btn" onClick={() => zoomBy(1 / 1.3)} aria-label="Zoom out">
          −
        </button>
        <button
          className="map-btn fit"
          onClick={() => {
            userMoved.current = false;
            fit();
          }}
        >
          Fit room
        </button>
      </div>
      {!showNotes && seatInfo.size > 0 && mode === 'service' && <div className="map-hint">Zoom in for names</div>}
    </div>
  );
}
