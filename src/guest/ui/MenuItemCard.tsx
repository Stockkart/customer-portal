import { useId, useState } from 'react';
import { Flame, Star } from 'lucide-react';
import { Badge, Box, Button, Inline, Text } from '@inventory-platform/ui-kit';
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
  /** Open the dish sheet: photo, description, portions and extras. */
  onOpen: (item: GuestMenuItem) => void;
  /** − on a dish with portions or extras: its lines are changed on the Order tab. */
  onReview: () => void;
}

/**
 * One dish as a tile of the cashier's Sell screen: name, price and a small photo when it has one.
 * Tapping the tile opens the dish; its + adds a plain dish straight away.
 */
export function MenuItemCard({ item, cart, onChange, onOpen, onReview }: MenuItemCardProps) {
  const detailsId = useId();
  const [photoFailed, setPhotoFailed] = useState(false);
  const choices = choicesOf(item);
  const hasExtras = Boolean(item.extraGroupIds?.length);
  // Only a real choice (Half / Full, or extras) needs the sheet; a single portion adds straight away.
  const customizable = choices.length > 1 || hasExtras;
  // Every line of this dish: plain, any portion, any extras.
  const quantity = Object.entries(cart)
    .filter(([ref]) => ref === item.sellableRef || ref.startsWith(`${item.sellableRef}@`))
    .reduce((sum, [, q]) => sum + q, 0);
  const priceLine = choices[0].portion
    ? choices.map((c) => `${c.portion} ${menuPrice(c.price)}`).join(' · ')
    : menuPrice(choices[0].price);
  const photoSrc = item.photoUrl && !photoFailed ? guestPhotoSrc(item.photoUrl) : null;

  return (
    <Box
      className={`guest-tile${item.soldOut ? ' guest-tile-off' : ''}${
        photoSrc ? ' guest-tile-has-photo' : ''
      }`}
    >
      <Button
        variant="ghost"
        className="guest-tile-tap"
        aria-label={`View ${item.name}`}
        aria-describedby={detailsId}
        onClick={() => onOpen(item)}
      >
        <Box as="span" className="guest-tile-name">
          <FoodTypeMark foodType={item.foodType} />
          <Text as="span" className="guest-title" weight="semibold">
            {item.name}
          </Text>
          {photoSrc ? (
            <img
              src={photoSrc}
              onError={() => setPhotoFailed(true)}
              alt={item.name}
              loading="lazy"
              width={56}
              height={56}
              className="guest-tile-photo"
            />
          ) : null}
        </Box>
        <Box as="span" id={detailsId} className="guest-tile-details">
          {item.spicy || item.bestseller ? (
            <Inline as="span" gap="sm" className="guest-tile-tags">
              {item.spicy ? (
                <Inline as="span" gap="xs" className="guest-tag-spicy">
                  <Flame size={12} aria-hidden="true" />
                  <Text as="span">Spicy</Text>
                </Inline>
              ) : null}
              {item.bestseller ? (
                <Inline as="span" gap="xs" className="guest-tag-best">
                  <Star size={12} fill="currentColor" aria-hidden="true" />
                  <Text as="span">Bestseller</Text>
                </Inline>
              ) : null}
            </Inline>
          ) : null}
          <Box as="span" className="guest-tile-meta">
            <Text as="span" weight="semibold" className="guest-tile-price">
              {priceLine}
            </Text>
            {customizable && !item.soldOut ? (
              <Text as="span" className="guest-tile-note">
                {hasExtras ? 'Choose extras' : `${choices.length} portions`}
              </Text>
            ) : null}
          </Box>
        </Box>
      </Button>
      <Box className="guest-tile-foot">
        {item.soldOut ? (
          <Badge variant="neutral">Sold out</Badge>
        ) : (
          <AddButton
            customizable={customizable}
            label={customizable ? item.name : choices[0].label}
            quantity={quantity}
            onAdd={() => (customizable ? onOpen(item) : onChange(choices[0].ref, 1))}
            onRemove={() => (customizable ? onReview() : onChange(choices[0].ref, -1))}
          />
        )}
      </Box>
    </Box>
  );
}
