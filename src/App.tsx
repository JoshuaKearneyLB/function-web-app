import { useRef, useState } from 'react';
import { GuestForm } from './components/GuestForm';
import { type CourseView } from './components/GuestDetails';
import { MenuView } from './components/MenuView';
import { PreordersView } from './components/PreordersView';
import { SeatingView } from './components/SeatingView';
import { deleteGuest, emptyDinner, saveGuest } from './model/ops';
import { sampleDinner } from './model/sample';
import { guestDisplayName } from './model/selectors';
import type { AppData, Guest } from './model/types';
import { exportJson, parseBackup } from './state/storage';
import { useStore } from './state/store';

type Tab = 'seating' | 'preorders' | 'menu';

function describe(d: AppData): string {
  return `${d.guests.length} guest(s), ${d.dishes.length} dish(es), ${d.layout.tables.length} table(s), ${d.layout.seats.length} seat(s)`;
}

export default function App() {
  const store = useStore();
  const { data, update, replaceAll, confirm, ask, toast } = store;
  const [tab, setTab] = useState<Tab>(() => (data.guests.length ? 'seating' : 'menu'));
  const [course, setCourse] = useState<CourseView>('all');
  const [editing, setEditing] = useState<Guest | 'new' | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pickGuestId, setPickGuestId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const removeGuest = async (g: Guest) => {
    const ok = await confirm(
      'Delete this pre-order?',
      <p>
        <strong>{guestDisplayName(g)}</strong> (room {g.room || '—'}) and their order will be permanently deleted
        {g.seatId ? ' and their seat freed' : ''}.
      </p>,
      'Delete guest',
      true,
    );
    if (ok) {
      update((d) => deleteGuest(d, g.id));
      toast('Guest deleted');
    }
    return ok;
  };

  const doExport = () => {
    const blob = new Blob([exportJson(data)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
    a.href = url;
    a.download = `dinner-backup-${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMenuOpen(false);
  };

  const onImportFile = async (file: File) => {
    const text = await file.text();
    const result = parseBackup(text);
    if (!result.ok) {
      await ask({
        title: 'Backup not imported',
        message: (
          <>
            <p>The file was rejected. Your current data has not been changed.</p>
            <ul className="error-list">
              {result.errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </>
        ),
        buttons: [{ label: 'OK', value: true, kind: 'primary' }],
      });
      return;
    }
    const ok = await confirm(
      'Replace current data with this backup?',
      <>
        <p>
          <strong>Current:</strong> {describe(data)}
        </p>
        <p>
          <strong>Backup:</strong> {describe(result.data)}
        </p>
        <p>Current data will be replaced. Export it first if you may need it.</p>
      </>,
      'Replace with backup',
      true,
    );
    if (!ok) return;
    replaceAll(result.data);
    setPickGuestId(null);
    toast('Backup imported');
  };

  const loadSample = async () => {
    setMenuOpen(false);
    const ok = await confirm(
      'Load fictional sample data?',
      <>
        <p>This is made-up test data. It replaces everything currently in the app ({describe(data)}).</p>
        <p>Sample guests are never mixed into a real dinner. Use “Reset dinner” to start real data afterwards.</p>
      </>,
      'Replace with sample',
      data.guests.length > 0 || data.dishes.length > 0,
    );
    if (!ok) return;
    replaceAll(sampleDinner());
    setPickGuestId(null);
    setTab('seating');
  };

  const resetDinner = async () => {
    setMenuOpen(false);
    const ok = await confirm(
      'Reset dinner?',
      <>
        <p>
          This permanently deletes <strong>{describe(data)}</strong> from this browser and restores the empty reference room.
        </p>
        <p>Export a backup first if you might need this data.</p>
      </>,
      'Delete everything',
      true,
    );
    if (!ok) return;
    replaceAll(emptyDinner());
    setPickGuestId(null);
    setTab('menu');
  };

  const title = data.dinner.label || 'Dinner seating';
  const showSetup = data.guests.length === 0 && tab !== 'seating';

  return (
    <div className="app">
      <header className="top">
        <div className="top-title">
          <h1>{title}</h1>
          {data.dinner.date && <span className="top-date">{data.dinner.date}</span>}
        </div>
        <button className="icon-btn" aria-label="More options" aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}>
          ⋮
        </button>
        {menuOpen && (
          <>
            <div className="menu-backdrop" onClick={() => setMenuOpen(false)} />
            <div className="menu" role="menu">
              <button role="menuitem" onClick={doExport}>
                ⬇ Export backup (JSON)
              </button>
              <button
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  fileRef.current?.click();
                }}
              >
                ⬆ Import backup…
              </button>
              <button role="menuitem" onClick={loadSample}>
                🧪 Load fictional sample data…
              </button>
              <button role="menuitem" className="danger-text" onClick={resetDinner}>
                Reset dinner…
              </button>
              <p className="menu-note">
                Data is saved only in this browser on this device. It does not sync to other phones or computers, and clearing browser
                data deletes it. Export a backup to keep a copy.
              </p>
            </div>
          </>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          data-testid="import-input"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void onImportFile(f);
          }}
        />
      </header>

      {store.saveError && (
        <div className="banner error" role="alert">
          ⚠ {store.saveError}
        </div>
      )}
      {store.loadWarning && (
        <div className="banner error" role="alert">
          ⚠ {store.loadWarning}{' '}
          <button className="btn plain small" onClick={store.dismissLoadWarning}>
            Dismiss
          </button>
        </div>
      )}
      {data.dinner.isSample && (
        <div className="banner sample" role="note">
          🧪 SAMPLE DATA — fictional guests for testing. Use ⋮ → Reset dinner before entering real orders.
        </div>
      )}

      <main className={`content tab-${tab}`}>
        {showSetup && (
          <section className="setup card">
            <h2>Set up tonight</h2>
            <ol>
              <li className={data.dishes.length ? 'done' : ''}>
                <button className="link" onClick={() => setTab('menu')}>
                  Enter the menu
                </button>
              </li>
              <li>
                <button className="link" onClick={() => setTab('preorders')}>
                  Enter pre-orders from the paper sheets
                </button>
              </li>
              <li>
                <button className="link" onClick={() => setTab('seating')}>
                  Arrange tables/seats or load “Tonight’s 42-seat setup”
                </button>{' '}
                (Seating → Edit layout → Layouts)
              </li>
              <li>Assign guests to seats as they sit down</li>
            </ol>
            <p className="muted">
              Just looking? ⋮ → <button className="link" onClick={loadSample}>Load fictional sample data</button>.
            </p>
          </section>
        )}
        {tab === 'seating' && (
          <SeatingView
            course={course}
            setCourse={setCourse}
            onEditGuest={(g) => setEditing(g)}
            pickGuestId={pickGuestId}
            setPickGuestId={setPickGuestId}
          />
        )}
        {tab === 'preorders' && (
          <PreordersView
            onAddGuest={() => setEditing('new')}
            onEditGuest={(g) => setEditing(g)}
            onDeleteGuest={removeGuest}
            onSeatGuest={(g) => {
              setPickGuestId(g.id);
              setTab('seating');
            }}
          />
        )}
        {tab === 'menu' && <MenuView />}
      </main>

      <nav className="tabs" aria-label="Main">
        {(
          [
            ['seating', 'Seating'],
            ['preorders', 'Pre-orders'],
            ['menu', 'Menu'],
          ] as Array<[Tab, string]>
        ).map(([t, l]) => (
          <button key={t} className={tab === t ? 'on' : ''} aria-current={tab === t ? 'page' : undefined} onClick={() => setTab(t)}>
            {l}
            {t === 'preorders' && data.guests.length > 0 && <span className="tab-count">{data.guests.length}</span>}
          </button>
        ))}
      </nav>

      {editing && (
        <GuestForm
          key={editing === 'new' ? 'new' : editing.id}
          data={data}
          initial={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSave={(g) => update((d) => saveGuest(d, g))}
          onDelete={async (g) => {
            if (await removeGuest(g)) setEditing(null);
          }}
        />
      )}
    </div>
  );
}
