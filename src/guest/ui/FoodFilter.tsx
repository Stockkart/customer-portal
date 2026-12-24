import { SegmentedControl } from '@inventory-platform/ui-kit';
import type { DishFilter } from '../lib/dishFilter';

interface FoodFilterProps {
  filter: DishFilter;
  /** Choices with a dish behind them; one that is already on stays, so it can be turned off. */
  available: DishFilter;
  onChange: (filter: DishFilter) => void;
}

/** All / Veg / Non-veg over the dishes. Nothing while the shop has marked no dish. */
export function FoodFilter({ filter, available, onChange }: FoodFilterProps) {
  const veg = available.veg || filter.veg;
  const nonVeg = available.nonVeg || filter.nonVeg;
  if (!veg && !nonVeg) return null;
  return (
    <SegmentedControl
      aria-label="Filter dishes"
      className="guest-food-filter"
      value={filter.veg ? 'veg' : filter.nonVeg ? 'nonVeg' : 'all'}
      onChange={(food) => onChange({ ...filter, veg: food === 'veg', nonVeg: food === 'nonVeg' })}
      options={[
        { value: 'all', label: 'All' },
        ...(veg ? [{ value: 'veg' as const, label: 'Veg' }] : []),
        ...(nonVeg ? [{ value: 'nonVeg' as const, label: 'Non-veg' }] : []),
      ]}
    />
  );
}
