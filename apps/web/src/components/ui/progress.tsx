export function ProgressBar({
  label,
  value,
}: Readonly<{ label: string; value: number }>) {
  const safeValue = Math.min(100, Math.max(0, value));
  return (
    <div className="progress">
      <div className="progress__labels">
        <span>{label}</span>
        <span className="numeric">{safeValue}%</span>
      </div>
      <div
        aria-label={`${label}: ${safeValue}%`}
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={safeValue}
        className="progress__track"
        role="progressbar"
      >
        <span
          className="progress__value"
          style={{ "--progress": `${safeValue}%` } as React.CSSProperties}
        />
      </div>
    </div>
  );
}
