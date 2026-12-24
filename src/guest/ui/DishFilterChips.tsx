import { Button, Inline } from '@inventory-platform/ui-kit';
import type { DishFilter } from '../lib/dishFilter';

const CHIPS: { key: keyof DishFilter; label: string }[] = [
  { key: 'veg', label: 'Veg' },
  { key: 'nonVeg', label: 'Non-veg' },
  { key: 'bestseller', label: 'Bestseller' },
];

interface DishFilterChipsProps {
  filter: DishFilter;
  /** Chips with a dish behind them; one that is already on stays, so it can be turned off. */
  available: DishFilter;
  onToggle: (key: keyof DishFilter) => void;
  /** On the dark sidebar, not on the page. */
  onRail?: boolean;
}

/** Veg / Non-veg / Bestseller toggles. */
export function DishFilterChips({
  filter,
  available,
  onToggle,
  onRail = false,
}: DishFilterChipsProps) {
  const shown = CHIPS.filter(({ key }) => available[key] || filter[key]);
  if (shown.length === 0) return null;
  return (
    <Inline
      gap="xs"
      flexWrap
      role="group"
      aria-label={onRail ? 'Filter dishes' : 'Filters that are on'}
      className={`guest-filters${onRail ? ' guest-filters-rail' : ''}`}
    >
      {shown.map(({ key, label }) => (
        <Button
          key={key}
          variant="outline"
          size="sm"
          className="guest-filter"
          aria-pressed={filter[key]}
          onClick={() => onToggle(key)}
        >
          {onRail ? label : `${label} ×`}
        </Button>
      ))}
    </Inline>
  );
}
