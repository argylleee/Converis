import React from 'react';

/**
 * Converis mark: a solid "C" with a flat-cut aperture, holding a verdigris diamond, the same
 * diamond that marks each mechanism step on the evidence map. The C is the literature; the
 * diamond is the claim under audit.
 */
export const ConverisEmblem: React.FC<{ size?: number }> = ({ size = 30 }) => (
  <svg className="brand-mark" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
    <path
      d="M21 4 A13 13 0 1 0 21 28 L21 21.18 A7.2 7.2 0 1 1 21 10.82 Z"
      fill="var(--text)"
    />
    <rect x="20" y="13" width="6" height="6" transform="rotate(45 23 16)" fill="var(--accent)" />
  </svg>
);
