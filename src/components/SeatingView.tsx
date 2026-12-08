import { useMemo, useRef, useState } from 'react';
import { TONIGHT_GROUPS, referenceLayout, tonightLayout } from '../model/layouts';
import {
  addSeat,
  addTable,
  assignSeat,
  deleteSeat,
  deleteTable,
  dropSeat,
  dropTable,
  guestInSeat,
  relabelSeat,
  replaceLayout,
  rotateTable,
  swapSeats,
  unassign,
  updateTable,
} from '../model/ops';
import { choiceLabel, guestDisplayName, searchGuests, seatCounts, seatReference, shortLabel, sortGuests } from '../model/selectors';
import type { Guest, Layout } from '../model/types';
import { COURSE_LABEL } from '../model/types';
import { useStore } from '../state/store';
import { AllergyBadge } from './AllergyBadge';
import { BottomSheet } from './BottomSheet';
import { GuestDetails, type CourseView } from './GuestDetails';
import { RoomMap, type MapApi, type SeatInfo, type Selection } from './RoomMap';

interface Props {
  course: CourseView;
  setCourse: (c: CourseView) => void;
  onEditGuest: (g: Guest) => void;
  /** guest chosen elsewhere (e.g. pre-orders list) to be seated */
  pickGuestId: string | null;
  setPickGuestId: (id: string | null) => void;
}

type Sheet = { type: 'seat'; seatId: string; guestId?: string } | { type: 'unseated' } | null;

export function SeatingView({ course, setCourse, onEditGuest, pickGuestId, setPickGuestId }: Props) {
  const { data, update, ask, confirm, toast } = useStore();
  const [mode, setMode] = useState<'service' | 'edit'>('service');
  const [sheet, setSheet] = useState<Sheet>(null);
  const [selected, setSelected] = useState<Selection>(null);
  const [presetOpen, setPresetOpen] = useState(false);
  const mapApi = useRef<MapApi | null>(null);

  const counts = seatCounts(data);
  const pickGuest = pickGuestId ? data.guests.find((g) => g.id === pickGuestId) : undefined;

  const seatInfo = useMemo(() => {
    const m = new Map<string, SeatInfo>();
    for (const g of data.guests) {
      if (!g.seatId) continue;
      const note =
        course === 'all'
          ? shortLabel(g.name ? g.name.split(' ')[0] : `Rm ${g.room}`, 10)
          : shortLabel(choiceLabel(data, course, g[course]), 12);
      m.set(g.seatId, { occupied: true, allergy: g.allergyStatus === 'recorded', note });
    }
    return m;
  }, [data, course]);

  const highlight = useMemo(() => {
    if (!pickGuest) return undefined;
    return new Set(data.layout.seats.filter((s) => !guestInSeat(data, s.id)).map((s) => s.id));
  }, [pickGuest, data]);

  // ----- service mode -----
  const placePickedGuest = async (seatId: string) => {
    if (!pickGuest) return;
    const seat = data.layout.seats.find((s) => s.id === seatId)!;
    const occupant = guestInSeat(data, seatId);
    if (occupant?.id === pickGuest.id) {
      setPickGuestId(null);
      return;
    }
    if (occupant) {
      const from = pickGuest.seatId ? data.layout.seats.find((s) => s.id === pickGuest.seatId) : undefined;
      const choice = await ask({
        title: `Seat ${seat.label} is taken`,
        message: (
          <p>
            <strong>{guestDisplayName(occupant)}</strong> is sitting in seat {seat.label}.{' '}
            {from
              ? `Swap them with ${guestDisplayName(pickGuest)} (seat ${from.label})?`
              : `Swap so ${guestDisplayName(occupant)} returns to the unseated list?`}
          </p>
        ),
        buttons: [
          { label: 'Cancel', value: 'cancel', kind: 'plain' },
          { label: 'Swap seats', value: 'swap', kind: 'primary' },
        ],
      });
      if (choice !== 'swap') return;
      if (from) update((d) => swapSeats(d, from.id, seatId));
      else update((d) => assignSeat(unassign(d, occupant.id), pickGuest.id, seatId));
      toast(`${guestDisplayName(pickGuest)} → seat ${seat.label}`);
      setPickGuestId(null);
      return;
    }
    if (update((d) => assignSeat(d, pickGuest.id, seatId))) {
      toast(`${guestDisplayName(pickGuest)} → seat ${seat.label}`);
      setPickGuestId(null);
    }
  };

  const onSeatTap = (seatId: string) => {
    if (mode === 'edit') {
      setSelected({ kind: 'seat', id: seatId });
      return;
    }
    if (pickGuest) {
      void placePickedGuest(seatId);
      return;
    }
    setSheet({ type: 'seat', seatId, guestId: guestInSeat(data, seatId)?.id });
  };

  // ----- edit mode -----
  const applyLayout = async (name: string, make: () => Layout) => {
    const seated = counts.seated;
    const ok = await confirm(
      `Replace layout with ${name}?`,
      <>
        <p>The current tables and seats will be replaced.</p>
        {seated > 0 ? (
          <p>
            <strong>{seated} seated guest(s)</strong> will return to the unseated list. Their pre-orders are kept.
          </p>
        ) : (
          <p>No guests are seated, so no assignments are affected.</p>
        )}
      </>,
      'Replace layout',
      seated > 0,
    );
    if (!ok) return;
    update((d) => replaceLayout(d, make()));
    setSelected(null);
    setPresetOpen(false);
    setTimeout(() => mapApi.current?.fit(), 0);
    toast(`${name} loaded`);
  };

  const addItem = (kind: 'table' | 'seat') => {
    const near = mapApi.current?.centre() ?? { x: 390, y: 500 };
    let id = '';
    const ok = update((d) => {
      const r = kind === 'table' ? addTable(d, near) : addSeat(d, near);
      id = r.id;
      return r.data;
    });
    if (ok) setSelected({ kind, id });
  };

  const selTable = selected?.kind === 'table' ? data.layout.tables.find((t) => t.id === selected.id) : undefined;
  const selSeat = selected?.kind === 'seat' ? data.layout.seats.find((s) => s.id === selected.id) : undefined;
  const selSeatGuest = selSeat ? guestInSeat(data, selSeat.id) : undefined;

  const removeSeat = async () => {
    if (!selSeat) return;
    if (selSeatGuest) {
      const ok = await confirm(
        `Delete occupied seat ${selSeat.label}?`,
        <p>
          <strong>{guestDisplayName(selSeatGuest)}</strong> is in this seat. They will return to the unseated list with their pre-order kept.
        </p>,
        'Delete seat',
        true,
      );
      if (!ok) return;
    }
    update((d) => deleteSeat(d, selSeat.id));
    setSelected(null);
  };

  const removeTable = async () => {
    if (!selTable) return;
    const ok = await confirm(`Delete table ${selTable.label}?`, <p>Seats around it are not deleted.</p>, 'Delete table', true);
    if (!ok) return;
    update((d) => deleteTable(d, selTable.id));
    setSelected(null);
  };

  // ----- sheets -----
  const sheetSeat = sheet?.type === 'seat' ? data.layout.seats.find((s) => s.id === sheet.seatId) : undefined;
  const sheetGuest =
    sheet?.type === 'seat' && sheet.guestId ? data.guests.find((g) => g.id === sheet.guestId && g.seatId === sheet.seatId) : undefined;

  return (
    <div className="seating">
      <div className="seating-bar">
        <div className="seg mode-toggle" role="radiogroup" aria-label="Map mode">
          <button
            role="radio"
            aria-checked={mode === 'service'}
            className={mode === 'service' ? 'on' : ''}
            onClick={() => {
              setMode('service');
              setSelected(null);
            }}
          >
            🔒 Service
          </button>
          <button
            role="radio"
            aria-checked={mode === 'edit'}
            className={mode === 'edit' ? 'on' : ''}
            onClick={() => {
              setMode('edit');
              setPickGuestId(null);
            }}
          >
            ✎ Edit layout
          </button>
        </div>
        {mode === 'service' && (
          <button className={`chip ${counts.unseated ? 'attn' : ''}`} onClick={() => setSheet({ type: 'unseated' })}>
            Unseated: <strong>{counts.unseated}</strong>
          </button>
        )}
      </div>

      {mode === 'service' && (
        <div className="seg course-seg" role="radiogroup" aria-label="Course">
          {(['all', 'starter', 'main', 'dessert'] as CourseView[]).map((c) => (
            <button key={c} role="radio" aria-checked={course === c} className={course === c ? 'on' : ''} onClick={() => setCourse(c)}>
              {c === 'all' ? 'All courses' : COURSE_LABEL[c]}
            </button>
          ))}
        </div>
      )}

      {mode === 'service' && pickGuest && (
        <div className="pick-banner" role="status">
          <span>
            Tap a seat for <strong>{guestDisplayName(pickGuest)}</strong>
          </span>
          <button className="btn plain small" onClick={() => setPickGuestId(null)}>
            Cancel
          </button>
        </div>
      )}

      {mode === 'edit' && (
        <div className="edit-bar">
          <button className="btn small" onClick={() => addItem('table')}>
            + Table
          </button>
          <button className="btn small" onClick={() => addItem('seat')}>
            + Seat
          </button>
          <button className="btn small" onClick={() => setPresetOpen(true)}>
            Layouts…
          </button>
        </div>
      )}

      <RoomMap
        layout={data.layout}
        mode={mode}
        seatInfo={seatInfo}
        selected={mode === 'edit' ? selected : null}
        highlightSeats={mode === 'service' ? highlight : undefined}
        apiRef={mapApi}
        onSeatTap={onSeatTap}
        onTableTap={(id) => mode === 'edit' && setSelected({ kind: 'table', id })}
        onBackgroundTap={() => setSelected(null)}
        onTableDrop={(id, raw) => {
          update((d) => dropTable(d, id, raw));
          setSelected({ kind: 'table', id });
        }}
        onSeatDrop={(id, raw) => {
          update((d) => dropSeat(d, id, raw));
          setSelected({ kind: 'seat', id });
        }}
      />

      {mode === 'edit' && !selected && <div className="edit-help">Drag tables or seats to move them. Tap one to select it. Drag empty space to pan.</div>}

      {mode === 'edit' && selTable && (
        <div className="selection-panel" aria-label="Selected table">
          <div className="sel-row">
            <strong>Table {selTable.label}</strong>
            <span className="muted">{selTable.rotation}°</span>
          </div>
          <div className="sel-row">
            <button className="btn primary" onClick={() => update((d) => rotateTable(d, selTable.id, 45))}>
              ⟳ Rotate 45°
            </button>
            <button className="btn danger-outline" onClick={removeTable}>
              Delete
            </button>
          </div>
          <div className="sel-row">
            <label className="inline">
              Label
              <input key={selTable.id + 'l'} defaultValue={selTable.label} onBlur={(e) => update((d) => updateTable(d, selTable.id, { label: e.target.value }))} />
            </label>
            <label className="inline">
              Group
              <input
                key={selTable.id + 'g'}
                defaultValue={selTable.group}
                placeholder="e.g. Group A"
                onBlur={(e) => update((d) => updateTable(d, selTable.id, { group: e.target.value }))}
              />
            </label>
          </div>
        </div>
      )}

      {mode === 'edit' && selSeat && (
        <div className="selection-panel" aria-label="Selected seat">
          <div className="sel-row">
            <strong>Seat {selSeat.label}</strong>
            <span className="muted">{selSeatGuest ? guestDisplayName(selSeatGuest) : 'Empty'}</span>
          </div>
          <div className="sel-row">
            <label className="inline">
              Label
              <input
                key={selSeat.id}
                defaultValue={selSeat.label}
                onBlur={(e) => {
                  if (e.target.value.trim() !== selSeat.label && !update((d) => relabelSeat(d, selSeat.id, e.target.value)))
                    e.target.value = selSeat.label;
                }}
              />
            </label>
            <button className="btn danger-outline" onClick={removeSeat}>
              Delete seat
            </button>
          </div>
        </div>
      )}

      {presetOpen && (
        <BottomSheet title="Room layouts" onClose={() => setPresetOpen(false)}>
          <div className="preset-list">
            <button className="preset" onClick={() => applyLayout("Tonight's 42-seat setup", tonightLayout)}>
              <strong>Tonight’s 42-seat setup</strong>
              <span>
                Squares pushed together in pairs (rows 1+2 and 3+4 in each column): 6 groups —{' '}
                {TONIGHT_GROUPS.map((g) => `${g.name}: ${g.seats}`).join(', ')}.
              </span>
            </button>
            <button className="preset" onClick={() => applyLayout('the reference room', referenceLayout)}>
              <strong>Reference room (12 separate squares)</strong>
              <span>3 columns × 4 rows of diamond tables, no seats.</span>
            </button>
          </div>
          <p className="muted small-print">Guests in removed seats go back to the unseated list. Pre-orders are never deleted.</p>
        </BottomSheet>
      )}

      {sheet?.type === 'seat' && sheetSeat && sheetGuest && (
        <BottomSheet
          title={`Seat ${sheetSeat.label}`}
          label="Guest details"
          onClose={() => setSheet(null)}
          footer={
            <div className="form-actions wrap">
              <button
                className="btn plain"
                onClick={async () => {
                  const ok = await confirm(
                    'Unassign seat?',
                    <p>{guestDisplayName(sheetGuest)} returns to the unseated list. Their pre-order is kept.</p>,
                    'Unassign',
                  );
                  if (ok) {
                    update((d) => unassign(d, sheetGuest.id));
                    setSheet(null);
                  }
                }}
              >
                Unassign
              </button>
              <button
                className="btn plain"
                onClick={() => {
                  setPickGuestId(sheetGuest.id);
                  setSheet(null);
                }}
              >
                Move seat
              </button>
              <button className="btn primary" onClick={() => onEditGuest(sheetGuest)}>
                Edit
              </button>
            </div>
          }
        >
          <GuestDetails data={data} guest={sheetGuest} course={course} />
        </BottomSheet>
      )}

      {sheet?.type === 'seat' && sheetSeat && !sheet.guestId && (
        <AssignSheet
          title={`Seat ${sheetSeat.label} — who is sitting here?`}
          subtitle={seatReference(data, sheetSeat)}
          guests={data.guests}
          onClose={() => setSheet(null)}
          onPick={async (g) => {
            if (g.seatId) {
              const from = data.layout.seats.find((s) => s.id === g.seatId);
              const ok = await confirm(
                `Move ${guestDisplayName(g)}?`,
                <p>
                  They are currently in seat {from?.label}. Move them to seat {sheetSeat.label}?
                </p>,
                'Move',
              );
              if (!ok) return;
            }
            if (update((d) => assignSeat(d, g.id, sheetSeat.id))) {
              toast(`${guestDisplayName(g)} → seat ${sheetSeat.label}`);
              setSheet(null);
            }
          }}
        />
      )}

      {sheet?.type === 'unseated' && (
        <AssignSheet
          title={`Unseated guests (${counts.unseated})`}
          subtitle="Tap a guest, then tap their seat on the map."
          guests={data.guests}
          onClose={() => setSheet(null)}
          onPick={(g) => {
            setPickGuestId(g.id);
            setSheet(null);
          }}
        />
      )}
    </div>
  );
}

function AssignSheet(props: {
  title: string;
  subtitle: string;
  guests: Guest[];
  onPick: (g: Guest) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState('');
  const [showSeated, setShowSeated] = useState(false);
  const pool = props.guests.filter((g) => showSeated || !g.seatId);
  const list = sortGuests(searchGuests(pool, q));
  return (
    <BottomSheet title={props.title} label="Choose guest" onClose={props.onClose}>
      <p className="muted">{props.subtitle}</p>
      <input
        className="search"
        type="search"
        placeholder="Search name or room…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label="Search guests"
        autoComplete="off"
      />
      <label className="check">
        <input type="checkbox" checked={showSeated} onChange={(e) => setShowSeated(e.target.checked)} /> Include already-seated guests
      </label>
      <ul className="guest-list">
        {list.map((g) => (
          <li key={g.id}>
            <button className="guest-row" onClick={() => props.onPick(g)}>
              <span className="gr-main">
                <span className="gr-name">{guestDisplayName(g)}</span>
                <span className="gr-sub">
                  Room {g.room || '—'}
                  {g.seatId ? ' · already seated' : ''}
                </span>
              </span>
              <AllergyBadge guest={g} compact />
            </button>
          </li>
        ))}
      </ul>
      {list.length === 0 && <p className="empty">{pool.length === 0 ? 'No unseated guests.' : `No guests match “${q}”.`}</p>}
    </BottomSheet>
  );
}
