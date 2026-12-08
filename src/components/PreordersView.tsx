import { useState } from 'react';
import { choiceLabel, dishTotals, guestDisplayName, matchesDishFilter, matchesSearch, seatCounts, sortGuests } from '../model/selectors';
import type { Guest } from '../model/types';
import { COURSES, COURSE_LABEL } from '../model/types';
import { useStore } from '../state/store';
import { AllergyBadge } from './AllergyBadge';
import { BottomSheet } from './BottomSheet';
import { GuestDetails } from './GuestDetails';

interface Props {
  onAddGuest: () => void;
  onEditGuest: (g: Guest) => void;
  onDeleteGuest: (g: Guest) => Promise<boolean>;
  onSeatGuest: (g: Guest) => void;
}

export function PreordersView({ onAddGuest, onEditGuest, onDeleteGuest, onSeatGuest }: Props) {
  const { data } = useStore();
  const [q, setQ] = useState('');
  const [dishFilter, setDishFilter] = useState('');
  const [allergyOnly, setAllergyOnly] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  const totals = dishTotals(data);
  const counts = seatCounts(data);
  const filtered = sortGuests(
    data.guests.filter((g) => matchesSearch(g, q) && matchesDishFilter(g, dishFilter) && (!allergyOnly || g.allergyStatus === 'recorded')),
  );
  const filtersActive = q !== '' || dishFilter !== '' || allergyOnly;
  const allergyCount = data.guests.filter((g) => g.allergyStatus === 'recorded').length;
  const unknownAllergy = data.guests.filter((g) => g.allergyStatus === 'unknown').length;
  const open = openId ? data.guests.find((g) => g.id === openId) : undefined;

  const resetFilters = () => {
    setQ('');
    setDishFilter('');
    setAllergyOnly(false);
  };
  const pickFilter = (f: string) => {
    setDishFilter((cur) => (cur === f ? '' : f));
    document.getElementById('guest-list-head')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="page">
      <button className="btn primary block" onClick={onAddGuest}>
        + Add pre-order
      </button>

      <section className="card" aria-labelledby="totals-head">
        <h2 id="totals-head">Dinner totals (all guests)</h2>
        <div className="stats">
          <div>
            <span className="stat-num">{counts.total}</span>
            <span className="stat-lbl">Guests</span>
          </div>
          <div>
            <span className="stat-num">{counts.seated}</span>
            <span className="stat-lbl">Seated</span>
          </div>
          <div>
            <span className="stat-num">{counts.unseated}</span>
            <span className="stat-lbl">Unseated</span>
          </div>
          <div>
            <span className="stat-num">{allergyCount}</span>
            <span className="stat-lbl">⚠ Allergies</span>
          </div>
        </div>
        {unknownAllergy > 0 && <p className="muted">{unknownAllergy} guest(s) have allergy status “Not recorded”.</p>}
        {totals.map((t) => (
          <div key={t.course} className="totals">
            <h3>{COURSE_LABEL[t.course]}</h3>
            <ul>
              {t.dishes.map(({ dish, count }) => (
                <li key={dish.id}>
                  <button className={`total-row ${dishFilter === `dish:${dish.id}` ? 'on' : ''}`} onClick={() => pickFilter(`dish:${dish.id}`)}>
                    <span>{dish.name}</span>
                    <strong>{count}</strong>
                  </button>
                </li>
              ))}
              <li>
                <button className={`total-row special ${dishFilter === `${t.course}:none` ? 'on' : ''}`} onClick={() => pickFilter(`${t.course}:none`)}>
                  <span>No {COURSE_LABEL[t.course].toLowerCase()}</span>
                  <strong>{t.noCourse}</strong>
                </button>
              </li>
              <li>
                <button className={`total-row special ${dishFilter === `${t.course}:unset` ? 'on' : ''}`} onClick={() => pickFilter(`${t.course}:unset`)}>
                  <span>Not entered</span>
                  <strong>{t.notEntered}</strong>
                </button>
              </li>
            </ul>
          </div>
        ))}
      </section>

      <section className="card" aria-labelledby="guest-list-head">
        <h2 id="guest-list-head">Guest list</h2>
        <input
          className="search"
          type="search"
          placeholder="Search name or room…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search guests"
          autoComplete="off"
        />
        <div className="filters">
          <select value={dishFilter} onChange={(e) => setDishFilter(e.target.value)} aria-label="Filter by dish">
            <option value="">All dishes</option>
            {COURSES.map((c) => (
              <optgroup key={c} label={COURSE_LABEL[c]}>
                {data.dishes
                  .filter((d) => d.course === c)
                  .map((d) => (
                    <option key={d.id} value={`dish:${d.id}`}>
                      {d.name}
                    </option>
                  ))}
                <option value={`${c}:none`}>No {COURSE_LABEL[c].toLowerCase()}</option>
                <option value={`${c}:unset`}>{COURSE_LABEL[c]}: not entered</option>
              </optgroup>
            ))}
          </select>
          <label className="check">
            <input type="checkbox" checked={allergyOnly} onChange={(e) => setAllergyOnly(e.target.checked)} /> ⚠ Allergies only
          </label>
        </div>
        <div className="list-status">
          <span aria-live="polite">
            Showing {filtered.length} of {data.guests.length} guests
          </span>
          {filtersActive && (
            <button className="btn plain small" onClick={resetFilters}>
              Reset filters
            </button>
          )}
        </div>
        <ul className="guest-list">
          {filtered.map((g) => {
            const seat = g.seatId ? data.layout.seats.find((s) => s.id === g.seatId) : undefined;
            return (
              <li key={g.id}>
                <button className="guest-row" onClick={() => setOpenId(g.id)}>
                  <span className="gr-main">
                    <span className="gr-name">{guestDisplayName(g)}</span>
                    <span className="gr-sub">
                      Room {g.room || '—'} · {seat ? `Seat ${seat.label}` : 'Unseated'}
                    </span>
                    <span className="gr-order">{COURSES.map((c) => choiceLabel(data, c, g[c])).join(' / ')}</span>
                  </span>
                  <AllergyBadge guest={g} compact />
                </button>
              </li>
            );
          })}
        </ul>
        {data.guests.length === 0 && <p className="empty">No pre-orders yet. Tap “Add pre-order” to enter the paper sheets.</p>}
        {data.guests.length > 0 && filtered.length === 0 && <p className="empty">No guests match these filters.</p>}
      </section>

      {open && (
        <BottomSheet
          title="Guest details"
          label="Guest details"
          onClose={() => setOpenId(null)}
          footer={
            <div className="form-actions wrap">
              <button
                className="btn danger-outline"
                onClick={async () => {
                  if (await onDeleteGuest(open)) setOpenId(null);
                }}
              >
                Delete
              </button>
              <button
                className="btn plain"
                onClick={() => {
                  setOpenId(null);
                  onSeatGuest(open);
                }}
              >
                {open.seatId ? 'Move seat' : 'Seat guest'}
              </button>
              <button className="btn primary" onClick={() => onEditGuest(open)}>
                Edit
              </button>
            </div>
          }
        >
          <GuestDetails data={data} guest={open} course="all" />
        </BottomSheet>
      )}
    </div>
  );
}
