import type { CSSProperties } from 'react';

/** Makes a ui-kit Modal rise from the bottom edge on a phone; its backdrop has space-md padding. */
export const BOTTOM_SHEET: CSSProperties = {
  alignSelf: 'flex-end',
  width: 'calc(100% + 2 * var(--sk-space-md))',
  maxWidth: 'none',
  flexShrink: 0,
  margin: '0 calc(-1 * var(--sk-space-md)) calc(-1 * var(--sk-space-md))',
  borderRadius: '20px 20px 0 0',
  border: 'none',
};
