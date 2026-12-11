export function Spinner({ size = 26, className = '' }) {
  return (
    <span
      className={`spinner ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    />
  );
}

/**
 * Centered loading state for a full pane (conversation list / chat history).
 */
export default function LoadingIndicator({ label = 'Loading…' }) {
  return (
    <div className="state-block">
      <Spinner size={30} />
      {label ? <p>{label}</p> : null}
    </div>
  );
}
