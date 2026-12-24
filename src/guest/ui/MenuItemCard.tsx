import { useState } from 'react';
import { Flame, Star } from 'lucide-react';
import { Badge, Box, Button, Inline, Stack, Text } from '@inventory-platform/ui-kit';
import { guestPhotoSrc } from '../api/cafe-guest.api';
import { choicesOf } from '../lib/menuChoices';
import { menuPrice } from '../lib/guestView';
import type { GuestMenuItem } from '../types/guest';
import { AddButton } from './AddButton';
import { FoodTypeMark } from './FoodTypeMark';

interface MenuItemCardProps {
  item: GuestMenuItem;
  cart: Record<string, number>;
  onChange: (ref: string, delta: number) => void;
  /** Open the chooser for a dish with portions or extras. */
  onCustomize: (item: GuestMenuItem) => void;
  /** − on a dish with extras: its lines are changed in the order review. */
  onReview?: () => void;
}

/** A description longer than this is clamped to two lines with a "more" button. */
// Two lines hold about 45 characters beside a photo on a 320px phone; below that nothing is clipped.
const LONG_DESCRIPTION = 40;
const PHOTO = 118;
/** How far ADD hangs over the photo's bottom edge. */
const ADD_OVERLAP = 22;

/**
 * One dish row, like a food-delivery app: veg mark, name, Bestseller bar, price and a clamped
 * description on the left; the photo on the right with ADD overlapping its bottom edge. A dish
 * with no photo keeps ADD where it always was. Portions are picked in a sheet.
 */
export function MenuItemCard({ item, cart, onChange, onCustomize, onReview }: MenuItemCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);
  const choices = choicesOf(item);
  const hasExtras = Boolean(item.extraGroupIds?.length);
  // Only a real choice (Half / Full, or extras) needs a sheet; a single portion adds straight away.
  const customizable = choices.length > 1 || hasExtras;
  // Every line of this dish: plain, any portion, any extras.
  const quantity = Object.entries(cart)
    .filter(([ref]) => ref === item.sellableRef || ref.startsWith(`${item.sellableRef}@`))
    .reduce((sum, [, q]) => sum + q, 0);
  const priceLine = choices[0].portion
    ? choices.map((c) => `${c.portion} ${menuPrice(c.price)}`).join(' · ')
    : menuPrice(choices[0].price);
  const description = item.description?.trim() ?? '';
  const longDescription = description.length > LONG_DESCRIPTION;
  const photoSrc = item.photoUrl && !photoFailed ? guestPhotoSrc(item.photoUrl) : null;

  const add = item.soldOut ? (
    <Badge variant="neutral">Sold out</Badge>
  ) : customizable ? (
    <AddButton
      customizable
      label={item.name}
      quantity={quantity}
      onAdd={() => onCustomize(item)}
      onRemove={() => (hasExtras && onReview ? onReview() : onCustomize(item))}
    />
  ) : (
    <AddButton
      label={choices[0].label}
      quantity={quantity}
      onAdd={() => onChange(choices[0].ref, 1)}
      onRemove={() => onChange(choices[0].ref, -1)}
    />
  );

  return (
    <Inline align="start" gap="md" style={{ padding: '20px 0', opacity: item.soldOut ? 0.5 : 1 }}>
      <Stack gap="xs" flex="1" style={{ minWidth: 0 }}>
        {item.foodType || item.spicy ? (
          <Inline align="center" gap="sm">
            <FoodTypeMark foodType={item.foodType} />
            {item.spicy ? (
              <Inline align="center" gap="xs" style={{ color: 'var(--guest-red)' }}>
                <Flame size={14} aria-hidden="true" />
                <Text variant="micro" style={{ color: 'inherit' }}>
                  Spicy
                </Text>
              </Inline>
            ) : null}
          </Inline>
        ) : null}
        {item.bestseller ? (
          <Inline align="center" gap="xs" style={{ color: '#b45309' }}>
            <Star size={13} fill="currentColor" aria-hidden="true" />
            <Text variant="micro" weight="semibold" style={{ color: 'inherit' }}>
              Bestseller
            </Text>
          </Inline>
        ) : null}
        <Text
          className="guest-title"
          weight="medium"
          style={{
            fontSize: '1.0625rem',
            lineHeight: 1.35,
            color: 'var(--guest-dish)',
            overflowWrap: 'anywhere',
          }}
        >
          {item.name}
        </Text>
        <Text weight="medium" style={{ fontSize: '0.9375rem', color: 'var(--guest-dish)' }}>
          {priceLine}
        </Text>
        {description ? (
          <Box>
            <Text
              color="muted"
              style={{
                fontSize: '0.875rem',
                lineHeight: 1.4,
                overflowWrap: 'anywhere',
                ...(expanded
                  ? {}
                  : {
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical' as const,
                      overflow: 'hidden',
                    }),
              }}
            >
              {description}
            </Text>
            {longDescription ? (
              <Button
                variant="ghost"
                size="sm"
                aria-expanded={expanded}
                aria-label={`${expanded ? 'less' : 'more'} about ${item.name}`}
                onClick={() => setExpanded((open) => !open)}
                style={{ padding: '6px 0', minHeight: 32, color: 'var(--guest-red)' }}
              >
                {expanded ? 'less' : 'more'}
              </Button>
            ) : null}
          </Box>
        ) : null}
      </Stack>
      {photoSrc ? (
        <Stack align="center" flexShrink={0} style={{ width: PHOTO }}>
          <img
            src={photoSrc}
            onError={() => setPhotoFailed(true)}
            alt={item.name}
            loading="lazy"
            width={PHOTO}
            height={PHOTO}
            style={{ width: PHOTO, height: PHOTO, objectFit: 'cover', borderRadius: 12 }}
          />
          <Box bg="canvas" style={{ marginTop: -ADD_OVERLAP, borderRadius: 10 }}>
            {add}
          </Box>
        </Stack>
      ) : (
        <Box style={{ alignSelf: 'center' }}>{add}</Box>
      )}
    </Inline>
  );
}
