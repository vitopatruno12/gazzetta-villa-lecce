import { statusLabel } from '../data/eventDayStatus';

export default function LocandinaStamp({ status, children, className = '' }) {
  const label = statusLabel(status);
  if (!label) return children;
  return (
    <div className={`locandina-stamp-wrap ${className}`.trim()}>
      {children}
      <span className={`locandina-stamp is-${status}`} aria-label={label}>
        {label}
      </span>
    </div>
  );
}
