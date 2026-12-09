const STATUS_STYLES = {
  pending_review: {
    label: 'Pending Review',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  verified: {
    label: 'Verified',
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  mismatch_flagged: {
    label: 'Mismatch Flagged',
    classes: 'bg-orange-50 text-orange-800 border-orange-200',
  },
  rejected: {
    label: 'Rejected',
    classes: 'bg-rose-50 text-rose-800 border-rose-200',
  },
};

export default function StatusBadge({ status }) {
  const config = STATUS_STYLES[status] || STATUS_STYLES.pending_review;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${config.classes}`}
    >
      {config.label}
    </span>
  );
}
