import { useId, useState } from 'react';
import { Flame, Plus, Star } from 'lucide-react';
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
  /** Open the chooser for a dish with portions or extras. */
  onCustomize: (item: GuestMenuItem) => void;
  /** − on a dish with extras: its lines are changed on the Order tab. */
  onReview?: () => void;
}

/** Three lines of a tile hold about this much on a small phone; longer text gets a "more" button. */
const LONG_DESCRIPTION = 50;

/**
 * One dish as a tile of the cashier's Sell screen: tap the tile to add it (or to choose its portion
 * and extras). Once picked, a stepper shows under it. A photo shows only when the dish has one.
 */
export function MenuItemCard({ item, cart, onChange, onCustomize, onReview }: MenuItemCardProps) {
  const detailsId = useId();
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
  const photoSrc = item.photoUrl && !photoFailed ? guestPhotoSrc(item.photoUrl) : null;
  const label = customizable ? item.name : choices[0].label;
  const add = () => (customizable ? onCustomize(item) : onChange(choices[0].ref, 1));
  const remove = () => {
    if (!customizable) onChange(choices[0].ref, -1);
    else if (hasExtras && onReview) onReview();
    else onCustomize(item);
  };

  return (
    <Box className={`guest-tile${item.soldOut ? ' guest-tile-off' : ''}`}>
      <Button
        variant="ghost"
        className="guest-tile-tap"
        disabled={item.soldOut}
        aria-label={item.soldOut ? item.name : customizable ? `Add ${label}` : `Add one ${label}`}
        aria-describedby={detailsId}
        onClick={add}
      >
        {photoSrc ? (
          <img
            src={photoSrc}
            onError={() => setPhotoFailed(true)}
            alt={item.name}
            loading="lazy"
            className="guest-tile-photo"
          />
        ) : null}
        <Box as="span" className="guest-tile-name">
          <FoodTypeMark foodType={item.foodType} />
          <Text as="span" className="guest-title" weight="semibold">
            {item.name}
          </Text>
          {item.soldOut ? null : <Plus size={16} aria-hidden="true" className="guest-tile-plus" />}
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
          {description ? (
            <Text as="span" className={`guest-tile-note${expanded ? '' : ' guest-tile-clamp'}`}>
              {description}
            </Text>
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
      {description.length > LONG_DESCRIPTION ? (
        <Button
          variant="ghost"
          size="sm"
          className="guest-tile-more"
          aria-expanded={expanded}
          aria-label={`${expanded ? 'less' : 'more'} about ${item.name}`}
          onClick={() => setExpanded((open) => !open)}
        >
          {expanded ? 'less' : 'more'}
        </Button>
      ) : null}
      {item.soldOut ? (
        <Box className="guest-tile-foot">
          <Badge variant="neutral">Sold out</Badge>
        </Box>
      ) : quantity > 0 ? (
        <Box className="guest-tile-foot">
          <AddButton
            customizable={customizable}
            label={label}
            quantity={quantity}
            onAdd={add}
            onRemove={remove}
          />
        </Box>
      ) : null}
    </Box>
  );
}
