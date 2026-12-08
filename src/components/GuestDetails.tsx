import { choiceLabel, guestDisplayName, seatReference } from '../model/selectors';
import type { AppData, Course, Guest } from '../model/types';
import { COURSES, COURSE_LABEL } from '../model/types';

export type CourseView = 'all' | Course;

interface Props {
  data: AppData;
  guest: Guest;
  course: CourseView;
}

/** Read-only guest details used both on the seating map and the pre-orders list. */
export function GuestDetails({ data, guest, course }: Props) {
  const seat = guest.seatId ? data.layout.seats.find((s) => s.id === guest.seatId) : undefined;
  return (
    <div className="details">
      <div className="details-name">{guestDisplayName(guest)}</div>
      <div className="details-meta">
        <span>Room {guest.room || <em>not recorded</em>}</span>
        <span>{seat ? seatReference(data, seat) : 'Not seated'}</span>
      </div>

      {guest.allergyStatus === 'recorded' && (
        <div className="allergy-box" role="alert">
          <div className="allergy-title">⚠ ALLERGY</div>
          <div className="allergy-text">{guest.allergyDetails}</div>
        </div>
      )}
      {guest.allergyStatus === 'unknown' && (
        <div className="unknown-box">
          <strong>? Allergies: Not recorded</strong>
          <div>No allergy information was entered. Ask the guest — do not assume none.</div>
        </div>
      )}

      <dl className="order">
        {COURSES.map((c) => {
          const choice = guest[c];
          const emph = course === c;
          return (
            <div key={c} className={`order-row ${emph ? 'emph' : ''} ${course !== 'all' && !emph ? 'dim' : ''}`}>
              <dt>{COURSE_LABEL[c]}</dt>
              <dd className={choice === null ? 'missing' : ''}>{choiceLabel(data, c, choice)}</dd>
            </div>
          );
        })}
      </dl>

      <dl className="extra">
        <div>
          <dt>Allergies</dt>
          <dd>
            {guest.allergyStatus === 'recorded'
              ? `ALLERGY: ${guest.allergyDetails}`
              : guest.allergyStatus === 'none'
                ? 'None reported'
                : 'Not recorded'}
          </dd>
        </div>
        <div>
          <dt>Dietary</dt>
          <dd>{guest.dietary || '—'}</dd>
        </div>
        <div>
          <dt>Requests</dt>
          <dd>{guest.requests || '—'}</dd>
        </div>
      </dl>
    </div>
  );
}
