import { Button, Inline } from '@inventory-platform/ui-kit';
import type { DishFilter } from '../lib/dishFilter';

const CHIPS: { key: keyof DishFilter; label: string }[] = [
  { key: 'veg', label: 'Veg' },
  { key: 'nonVeg', label: 'Non-veg' },
  { key: 'bestseller', label: 'Bestseller' },
];

interface DishFilterChipsProps {
  filter: DishFilter;
  onToggle: (key: keyof DishFilter) => void;
}

/** Veg / Non-veg / Bestseller toggles under the search box. */
export function DishFilterChips({ filter, onToggle }: DishFilterChipsProps) {
  return (
    <Inline gap="sm" role="group" aria-label="Filter dishes" style={{ marginTop: 12 }}>
      {CHIPS.map(({ key, label }) => {
        const on = filter[key];
        return (
          <Button
            key={key}
            variant="ghost"
            size="sm"
            aria-pressed={on}
            onClick={() => onToggle(key)}
            style={{
              borderRadius: 'var(--sk-radius-full)',
              minHeight: 36,
              padding: '0 14px',
              border: `1px solid ${on ? 'var(--guest-red)' : 'var(--sk-color-border-default)'}`,
              background: on ? 'var(--sk-color-accent-soft)' : 'transparent',
              color: on ? 'var(--sk-color-accent-text)' : 'var(--sk-color-text-secondary)',
              fontWeight: on ? 600 : 400,
            }}
          >
            {label}
          </Button>
        );
      })}
    </Inline>
  );
}
