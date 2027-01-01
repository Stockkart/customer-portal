import { Box, Button } from '@inventory-platform/ui-kit';
import type { DishFilter } from '../lib/dishFilter';
import { FoodTypeMark } from './FoodTypeMark';

interface FoodFilterProps {
  filter: DishFilter;
  /** Choices with a dish behind them; one that is already on stays, so it can be turned off. */
  available: DishFilter;
  onChange: (filter: DishFilter) => void;
}

type Food = 'all' | 'veg' | 'nonVeg';

/** All / Veg / Non-veg over the dishes, as small pills. Nothing while the shop has marked no dish. */
export function FoodFilter({ filter, available, onChange }: FoodFilterProps) {
  const veg = available.veg || filter.veg;
  const nonVeg = available.nonVeg || filter.nonVeg;
  if (!veg && !nonVeg) return null;
  const value: Food = filter.veg ? 'veg' : filter.nonVeg ? 'nonVeg' : 'all';
  const pick = (food: Food) =>
    onChange({ ...filter, veg: food === 'veg', nonVeg: food === 'nonVeg' });
  const options: { food: Food; label: string; mark?: 'VEG' | 'NON_VEG' }[] = [
    { food: 'all', label: 'All' },
    ...(veg ? [{ food: 'veg' as const, label: 'Veg', mark: 'VEG' as const }] : []),
    ...(nonVeg ? [{ food: 'nonVeg' as const, label: 'Non-veg', mark: 'NON_VEG' as const }] : []),
  ];
  return (
    <Box role="group" aria-label="Filter dishes" className="guest-food-filter">
      {options.map((option) => (
        <Button
          key={option.food}
          variant="ghost"
          size="sm"
          className={`guest-food-pill guest-food-pill-${option.food}`}
          aria-pressed={value === option.food}
          onClick={() => pick(option.food)}
        >
          {option.mark ? <FoodTypeMark foodType={option.mark} decorative /> : null}
          {option.label}
        </Button>
      ))}
    </Box>
  );
}
