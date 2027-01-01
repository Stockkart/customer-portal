import { Box } from '@inventory-platform/ui-kit';
import type { GuestMenuItem } from '../types/guest';

const MARKS = {
  VEG: { label: 'Veg', color: '#16a34a', triangle: false },
  EGG: { label: 'Egg', color: '#d97706', triangle: false },
  NON_VEG: { label: 'Non-veg', color: '#dc2626', triangle: true },
} as const;

/**
 * The veg / non-veg mark beside a dish name: a square with a dot (veg green, egg amber) or a
 * triangle (non-veg red). Nothing for a dish the shop has not marked.
 */
export function FoodTypeMark({
  foodType,
  decorative = false,
}: {
  foodType?: GuestMenuItem['foodType'];
  /** Beside a label that already says Veg / Non-veg: hidden from screen readers. */
  decorative?: boolean;
}) {
  if (!foodType) return null;
  const mark = MARKS[foodType];
  return (
    <Box
      as="span"
      {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': mark.label })}
      style={{
        display: 'inline-grid',
        placeItems: 'center',
        flex: 'none',
        width: 16,
        height: 16,
        border: `1.5px solid ${mark.color}`,
        borderRadius: 3,
        background: '#fff',
      }}
    >
      {mark.triangle ? (
        <Box
          as="span"
          style={{
            width: 0,
            height: 0,
            borderLeft: '4.5px solid transparent',
            borderRight: '4.5px solid transparent',
            borderBottom: `8px solid ${mark.color}`,
          }}
        />
      ) : (
        <Box
          as="span"
          style={{ width: 8, height: 8, borderRadius: '50%', background: mark.color }}
        />
      )}
    </Box>
  );
}
