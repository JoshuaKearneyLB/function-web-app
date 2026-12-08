import { useRef, useState } from 'react';
import { blankGuest, guestProblems } from '../model/ops';
import type { AllergyStatus, AppData, Choice, Course, Guest } from '../model/types';
import { COURSES, COURSE_LABEL } from '../model/types';
import { BottomSheet } from './BottomSheet';

interface Props {
  data: AppData;
  initial: Guest | null;
  /** return true if saved */
  onSave: (g: Guest) => boolean;
  onDelete?: (g: Guest) => void;
  onClose: () => void;
}

const UNSET = '__unset__';

function toValue(c: Choice): string {
  return c === null ? UNSET : c;
}
function fromValue(v: string): Choice {
  return v === UNSET ? null : v;
}

/** Quick paper-sheet entry form. "Save & add next" keeps the sheet open for the next guest. */
export function GuestForm({ data, initial, onSave, onDelete, onClose }: Props) {
  const isNew = !initial;
  const [g, setG] = useState<Guest>(initial ?? blankGuest());
  const [errors, setErrors] = useState<string[]>([]);
  const [savedCount, setSavedCount] = useState(0);
  const nameRef = useRef<HTMLInputElement>(null);
  const set = <K extends keyof Guest>(k: K, v: Guest[K]) => setG((p) => ({ ...p, [k]: v }));

  const submit = (next: boolean) => {
    const p = guestProblems({ ...g, name: g.name.trim(), room: g.room.trim(), allergyDetails: g.allergyDetails.trim() });
    setErrors(p);
    if (p.length) return;
    if (!onSave(g)) return;
    if (next) {
      setG(blankGuest());
      setSavedCount((n) => n + 1);
      setErrors([]);
      nameRef.current?.focus();
    } else onClose();
  };

  const dishesFor = (c: Course) => data.dishes.filter((d) => d.course === c);

  return (
    <BottomSheet
      title={isNew ? 'Add pre-order' : 'Edit guest'}
      label={isNew ? 'Add pre-order' : 'Edit guest'}
      onClose={onClose}
      footer={
        <div className="form-actions">
          {isNew ? (
            <>
              <button className="btn plain" onClick={() => submit(false)}>
                Save
              </button>
              <button className="btn primary" onClick={() => submit(true)}>
                Save &amp; add next
              </button>
            </>
          ) : (
            <>
              {onDelete && (
                <button className="btn danger-outline" onClick={() => onDelete(g)}>
                  Delete
                </button>
              )}
              <button className="btn primary" onClick={() => submit(false)}>
                Save changes
              </button>
            </>
          )}
        </div>
      }
    >
      <form
        className="guest-form"
        onSubmit={(e) => {
          e.preventDefault();
          submit(isNew);
        }}
      >
        {savedCount > 0 && <div className="saved-note">✓ Saved {savedCount} guest{savedCount > 1 ? 's' : ''}. Enter the next sheet.</div>}
        {data.dishes.length === 0 && <div className="warn-note">The menu is empty. Add dishes in the Menu tab so courses can be chosen.</div>}
        <div className="row2">
          <label>
            Name
            <input ref={nameRef} value={g.name} onChange={(e) => set('name', e.target.value)} autoComplete="off" autoCapitalize="words" />
          </label>
          <label className="room">
            Room
            <input value={g.room} onChange={(e) => set('room', e.target.value)} autoComplete="off" inputMode="text" />
          </label>
        </div>
        <p className="hint">Name or room number is required.</p>

        {COURSES.map((c) => (
          <label key={c}>
            {COURSE_LABEL[c]}
            <select value={toValue(g[c])} onChange={(e) => set(c, fromValue(e.target.value))}>
              <option value={UNSET}>— Not entered —</option>
              {dishesFor(c).map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
              <option value="none">No {COURSE_LABEL[c].toLowerCase()}</option>
            </select>
          </label>
        ))}

        <fieldset className="allergy-field">
          <legend>Allergies</legend>
          <div className="seg" role="radiogroup" aria-label="Allergy status">
            {(
              [
                ['unknown', 'Not recorded'],
                ['none', 'None reported'],
                ['recorded', '⚠ Allergy'],
              ] as Array<[AllergyStatus, string]>
            ).map(([v, l]) => (
              <button
                type="button"
                key={v}
                role="radio"
                aria-checked={g.allergyStatus === v}
                className={g.allergyStatus === v ? 'on' : ''}
                onClick={() => set('allergyStatus', v)}
              >
                {l}
              </button>
            ))}
          </div>
          {g.allergyStatus === 'recorded' && (
            <label>
              Allergy details (required)
              <textarea rows={2} value={g.allergyDetails} onChange={(e) => set('allergyDetails', e.target.value)} />
            </label>
          )}
        </fieldset>

        <label>
          Dietary requirements
          <input value={g.dietary} onChange={(e) => set('dietary', e.target.value)} placeholder="e.g. vegetarian, soft food" />
        </label>
        <label>
          Special requests
          <input value={g.requests} onChange={(e) => set('requests', e.target.value)} />
        </label>

        {errors.length > 0 && (
          <div className="form-errors" role="alert">
            {errors.map((e) => (
              <div key={e}>{e}</div>
            ))}
          </div>
        )}
        <button type="submit" hidden />
      </form>
    </BottomSheet>
  );
}
