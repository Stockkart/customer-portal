import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Box,
  Button,
  Checkbox,
  Inline,
  Modal,
  RadioGroup,
  Stack,
  Text,
  useDebouncedValue,
} from '@inventory-platform/ui-kit';
import { cafeGuestApi, guestPhotoSrc } from '../api/cafe-guest.api';
import { menuRef } from '../lib/menuChoices';
import { menuPrice } from '../lib/guestView';
import { useWideScreen } from '../lib/useWideScreen';
import type { GuestExtraGroup, GuestExtraOption, GuestMenuItem } from '../types/guest';
import { FoodTypeMark } from './FoodTypeMark';
import { BOTTOM_SHEET } from './sheetStyle';

interface DishSheetProps {
  qrToken: string;
  item: GuestMenuItem;
  groups: GuestExtraGroup[];
  onAdd: (sellableRef: string, quantity: number) => void;
  onClose: () => void;
}

/** A group longer than this shows its first options and "+N more". */
const SHOWN = 4;
const MAX_QUANTITY = 20;
const QUOTE_DELAY_MS = 250;
const SIZE_GROUP = 'size';

function caption(group: GuestExtraGroup): string {
  if (!group.required) return `Up to ${group.max}`;
  return `Required · pick ${group.min === group.max ? group.min : `${group.min} to ${group.max}`}`;
}

function OptionLabel({ option, plus }: { option: GuestExtraOption; plus: boolean }) {
  return (
    <Box as="span" display="flex" justify="between" align="center" gap="sm" width="full">
      <Inline gap="xs" align="center">
        <FoodTypeMark foodType={option.foodType} />
        <Text as="span">{option.name}</Text>
      </Inline>
      {option.price > 0 ? (
        <Text as="span" color="secondary">
          {`${plus ? '+' : ''}${menuPrice(option.price)}`}
        </Text>
      ) : null}
    </Box>
  );
}

interface GroupCardProps {
  group: GuestExtraGroup;
  picked: string[];
  onPick: (picked: string[]) => void;
  /** Portions show their full price; extras show what they add. */
  plus: boolean;
}

function GroupCard({ group, picked, onPick, plus }: GroupCardProps) {
  const [expanded, setExpanded] = useState(false);
  // Switched-off options go last, greyed, so the ones a guest can pick come first.
  const ordered = [
    ...group.options.filter((o) => o.available),
    ...group.options.filter((o) => !o.available),
  ];
  // A picked option stays in view when the list folds, so nothing chosen is out of sight.
  const folded = ordered.filter((o, i) => i < SHOWN || picked.includes(o.id));
  const shown = expanded ? ordered : folded;
  const hidden = ordered.length - folded.length;
  const choosable = shown.filter((o) => o.available);
  const full = picked.length >= group.max;
  const titleId = `extra-group-${group.id}`;

  return (
    <Box bg="surface" border rounded="lg" padding="md">
      <Stack gap="sm">
        <Inline justify="between" align="start" gap="sm">
          <Stack gap="none">
            <Text id={titleId} weight="semibold">
              {group.name}
            </Text>
            <Text variant="caption" color="secondary">
              {caption(group)}
            </Text>
          </Stack>
          {!group.required && picked.length > 0 ? (
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Clear ${group.name}`}
              onClick={() => onPick([])}
              style={{ color: 'var(--sk-color-accent-text)' }}
            >
              Clear
            </Button>
          ) : null}
        </Inline>
        {group.max === 1 ? (
          <RadioGroup
            name={titleId}
            aria-labelledby={titleId}
            className="guest-choices"
            value={picked[0] ?? ''}
            onChange={(id) => onPick([id])}
            options={choosable.map((o) => ({
              value: o.id,
              label: <OptionLabel option={o} plus={plus} />,
            }))}
          />
        ) : (
          <Stack gap="none" role="group" aria-labelledby={titleId}>
            {choosable.map((o) => {
              const checked = picked.includes(o.id);
              return (
                <Checkbox
                  key={o.id}
                  id={`${titleId}-${o.id}`}
                  className="guest-choice"
                  checked={checked}
                  disabled={!checked && full}
                  onChange={() =>
                    onPick(checked ? picked.filter((id) => id !== o.id) : [...picked, o.id])
                  }
                  label={<OptionLabel option={o} plus={plus} />}
                />
              );
            })}
          </Stack>
        )}
        {shown
          .filter((o) => !o.available)
          .map((o) => (
            <Inline key={o.id} justify="between" gap="sm" style={{ opacity: 0.5 }}>
              <Text>{o.name}</Text>
              <Text variant="caption">Sold out</Text>
            </Inline>
          ))}
        {hidden > 0 || expanded ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setExpanded((open) => !open)}
            style={{ alignSelf: 'start', color: 'var(--sk-color-accent-text)', padding: 0 }}
          >
            {expanded ? 'see less' : `+${hidden} more`}
          </Button>
        ) : null}
      </Stack>
    </Box>
  );
}

/**
 * One dish opened from its tile: photo, description, then its size and each extra group (radios for
 * pick-1, checkboxes for "up to N"). A sold-out dish can be read but not added.
 * The total on the Add button is the API's quote for exactly this line, never added up here.
 */
export function DishSheet({ qrToken, item, groups, onAdd, onClose }: DishSheetProps) {
  const wide = useWideScreen();
  const portions = item.portions ?? [];
  const [portion, setPortion] = useState<string | null>(
    portions.length === 1 ? portions[0].id : null,
  );
  const [picked, setPicked] = useState<Record<string, string[]>>({});
  const [quantity, setQuantity] = useState(1);
  const [photoFailed, setPhotoFailed] = useState(false);

  const complete =
    (portions.length === 0 || portion !== null) &&
    groups.every((g) => (picked[g.id]?.length ?? 0) >= g.min);
  const ref = menuRef(
    item.sellableRef,
    portion,
    groups.flatMap((g) => (picked[g.id] ?? []).map((optionId) => ({ groupId: g.id, optionId }))),
  );
  const key = complete ? `${ref} ${quantity}` : '';
  const settled = useDebouncedValue(key, QUOTE_DELAY_MS);
  const quote = useQuery({
    queryKey: ['cafe-guest-quote', qrToken, settled],
    queryFn: () => cafeGuestApi.quote(qrToken, ref, quantity),
    enabled: !item.soldOut && key !== '' && settled === key,
    retry: false,
  });
  // No number while the choice is settling, loading or failed: never a stale or home-made total.
  const total = key !== '' && settled === key && quote.data ? quote.data.lineTotal : null;
  const photoSrc = item.photoUrl && !photoFailed ? guestPhotoSrc(item.photoUrl) : null;
  const sizeGroup: GuestExtraGroup = {
    id: SIZE_GROUP,
    name: 'Choose your size',
    required: true,
    min: 1,
    max: 1,
    options: portions.map((p) => ({ ...p, foodType: null, available: true })),
  };

  return (
    <Modal open onClose={onClose} size="sm" style={wide ? undefined : BOTTOM_SHEET}>
      <Modal.Header
        title={
          <Inline as="span" gap="sm" align="center">
            <FoodTypeMark foodType={item.foodType} />
            <Text as="span" variant="title" className="guest-title">
              {item.name}
            </Text>
          </Inline>
        }
      />
      <Modal.Body>
        <Stack gap="md">
          {photoSrc ? (
            <img
              src={photoSrc}
              onError={() => setPhotoFailed(true)}
              alt={item.name}
              className="guest-sheet-photo"
            />
          ) : null}
          {item.description?.trim() ? (
            <Text color="secondary" className="guest-sheet-note">
              {item.description.trim()}
            </Text>
          ) : null}
          {portions.length > 1 ? (
            <GroupCard
              group={sizeGroup}
              picked={portion ? [portion] : []}
              onPick={([id]) => setPortion(id ?? null)}
              plus={false}
            />
          ) : null}
          {groups.map((g) => (
            <GroupCard
              key={g.id}
              group={g}
              picked={picked[g.id] ?? []}
              onPick={(ids) => setPicked((p) => ({ ...p, [g.id]: ids }))}
              plus
            />
          ))}
        </Stack>
      </Modal.Body>
      <Modal.Footer>
        <Inline gap="md" align="center" width="full">
          <Inline align="center" gap="xs" flexShrink={0}>
            <Button
              variant="ghost"
              size="lg"
              aria-label="One less"
              disabled={quantity <= 1}
              onClick={() => setQuantity((q) => q - 1)}
            >
              −
            </Button>
            <Text weight="bold" aria-label="Quantity">
              {quantity}
            </Text>
            <Button
              variant="ghost"
              size="lg"
              aria-label="One more"
              disabled={quantity >= MAX_QUANTITY}
              onClick={() => setQuantity((q) => q + 1)}
            >
              +
            </Button>
          </Inline>
          <Button
            fullWidth
            size="lg"
            disabled={!complete || item.soldOut}
            onClick={() => onAdd(ref, quantity)}
          >
            {item.soldOut
              ? 'Sold out'
              : total === null
              ? 'Add item'
              : `Add item ${menuPrice(total)}`}
          </Button>
        </Inline>
      </Modal.Footer>
    </Modal>
  );
}
