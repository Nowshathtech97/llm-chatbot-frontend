import { useState } from 'react';

/**
 * CashFlow AI brand mark, always shown in full colour (never themed).
 *
 * The logo is loaded from a file in /public:
 *   - /logo.png  ← put your exact artwork here to override the default
 *   - /logo.svg  ← fallback used until /logo.png exists
 *
 * No code change is needed: as soon as `public/logo.png` is present it wins.
 */
const PRIMARY_SRC = '/logo.png';
const FALLBACK_SRC = '/logo.svg';

export default function Logo({ size = 36, className = '' }) {
  const [src, setSrc] = useState(PRIMARY_SRC);

  return (
    <img
      src={src}
      width={size}
      height={size}
      className={className}
      alt="CashFlow AI"
      draggable="false"
      onError={() => setSrc((current) => (current === PRIMARY_SRC ? FALLBACK_SRC : current))}
    />
  );
}
