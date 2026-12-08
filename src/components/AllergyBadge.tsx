import type { Guest } from '../model/types';

/** Allergy status shown with text and icon, never colour alone. */
export function AllergyBadge({ guest, compact }: { guest: Guest; compact?: boolean }) {
  if (guest.allergyStatus === 'recorded')
    return (
      <span className="badge allergy" title={guest.allergyDetails}>
        ⚠ ALLERGY{compact ? '' : `: ${guest.allergyDetails}`}
      </span>
    );
  if (guest.allergyStatus === 'none') return compact ? null : <span className="badge muted">No allergies reported</span>;
  return <span className="badge unknown">? Allergies not recorded</span>;
}
