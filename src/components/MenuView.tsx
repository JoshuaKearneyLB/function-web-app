import { useState } from 'react';
import { addDish, deleteDish, dishUsage, renameDish } from '../model/ops';
import { choiceLabel } from '../model/selectors';
import type { Choice, Course, Dish } from '../model/types';
import { COURSES, COURSE_LABEL } from '../model/types';
import { useStore } from '../state/store';
import { BottomSheet } from './BottomSheet';

export function MenuView() {
  const { data, update } = useStore();
  const [reassigning, setReassigning] = useState<Dish | null>(null);

  return (
    <div className="page">
      <section className="card">
        <h2>Dinner</h2>
        <div className="row2">
          <label>
            Dinner label
            <input
              value={data.dinner.label}
              placeholder="e.g. Coach tour – Lakes group"
              onChange={(e) => update((d) => ({ ...d, dinner: { ...d.dinner, label: e.target.value } }))}
            />
          </label>
          <label className="date">
            Date
            <input type="date" value={data.dinner.date} onChange={(e) => update((d) => ({ ...d, dinner: { ...d.dinner, date: e.target.value } }))} />
          </label>
        </div>
      </section>

      {COURSES.map((c) => (
        <CourseEditor key={c} course={c} onDelete={setReassigning} />
      ))}

      {reassigning && (
        <ReassignSheet
          dish={reassigning}
          onClose={() => setReassigning(null)}
          onConfirm={(target) => {
            if (update((d) => deleteDish(d, reassigning.id, target))) setReassigning(null);
          }}
        />
      )}
      <p className="muted small-print">
        Dish names are for counting orders only. This app does not know ingredients and cannot tell whether a dish is safe for an allergy.
      </p>
      {data.dishes.length === 0 && <p className="hint">Tip: enter every option from the paper order form, then go to Pre-orders.</p>}
    </div>
  );
}

function CourseEditor({ course, onDelete }: { course: Course; onDelete: (d: Dish) => void }) {
  const { data, update } = useStore();
  const [name, setName] = useState('');
  const dishes = data.dishes.filter((d) => d.course === course);
  const add = () => {
    if (update((d) => addDish(d, course, name))) setName('');
  };
  return (
    <section className="card">
      <h2>{COURSE_LABEL[course]} options</h2>
      <ul className="dish-list">
        {dishes.map((dish) => (
          <li key={dish.id}>
            <input
              aria-label={`${COURSE_LABEL[course]} dish name`}
              defaultValue={dish.name}
              key={dish.name}
              onBlur={(e) => {
                if (e.target.value.trim() !== dish.name && !update((d) => renameDish(d, dish.id, e.target.value))) e.target.value = dish.name;
              }}
            />
            <span className="dish-count" title="Guests who ordered this">
              {dishUsage(data, dish.id)}
            </span>
            <button
              className="btn danger-outline small"
              aria-label={`Delete ${dish.name}`}
              onClick={() => {
                if (dishUsage(data, dish.id) > 0) onDelete(dish);
                else update((d) => deleteDish(d, dish.id));
              }}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
      {dishes.length === 0 && <p className="muted">No {course} options yet.</p>}
      <form
        className="add-dish"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={`Add ${course} option`} aria-label={`New ${course} option`} />
        <button className="btn primary" type="submit">
          Add
        </button>
      </form>
    </section>
  );
}

function ReassignSheet({ dish, onClose, onConfirm }: { dish: Dish; onClose: () => void; onConfirm: (c: Choice) => void }) {
  const { data } = useStore();
  const used = dishUsage(data, dish.id);
  const others = data.dishes.filter((d) => d.course === dish.course && d.id !== dish.id);
  const [target, setTarget] = useState<string>('');
  const value: Choice | undefined = target === '' ? undefined : target === '__unset__' ? null : target;
  return (
    <BottomSheet
      title={`Delete “${dish.name}”?`}
      onClose={onClose}
      footer={
        <div className="form-actions">
          <button className="btn plain" onClick={onClose}>
            Keep dish
          </button>
          <button className="btn danger" disabled={value === undefined} onClick={() => value !== undefined && onConfirm(value)}>
            Change orders &amp; delete
          </button>
        </div>
      }
    >
      <p>
        <strong>{used} guest(s)</strong> ordered this dish, so it cannot simply be deleted. Choose what their {dish.course} should become:
      </p>
      <select value={target} onChange={(e) => setTarget(e.target.value)} aria-label="Replacement choice">
        <option value="">— Choose —</option>
        {others.map((d) => (
          <option key={d.id} value={d.id}>
            {d.name}
          </option>
        ))}
        <option value="none">{choiceLabel(data, dish.course, 'none')}</option>
        <option value="__unset__">Not entered (check with guest)</option>
      </select>
      <p className="muted">To just fix the spelling, close this and edit the name instead — renaming keeps all orders.</p>
    </BottomSheet>
  );
}
