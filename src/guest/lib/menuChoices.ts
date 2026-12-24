import type { GuestExtraGroup, GuestMenu, GuestMenuItem } from '../types/guest';

/** One thing a guest can add: a plain item, or one portion of an item. */
export interface MenuChoice {
  ref: string;
  /** Shown on the item card ("Half"); a plain item has none. */
  portion: string | null;
  /** Shown in the cart ("Malai Chaap · Half"). */
  label: string;
  price: number;
}

export function choicesOf(item: GuestMenuItem): MenuChoice[] {
  if (item.portions?.length) {
    return item.portions.map((p) => ({
      ref: `${item.sellableRef}@${p.id}`,
      portion: p.name,
      label: `${item.name} · ${p.name}`,
      price: p.price,
    }));
  }
  return [{ ref: item.sellableRef, portion: null, label: item.name, price: item.price ?? 0 }];
}

export interface ExtraChoice {
  groupId: string;
  optionId: string;
}

// Plain code-unit order, as the API's MenuChoices sorts; never localeCompare.
const byCodeUnit = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * The ref for a dish as configured: `menu:x`, `menu:x@half`, `menu:x@half~crust=thin~top=olives`,
 * or `menu:x@~crust=thin` with no portion. Choices are sorted by (group, option) so one selection
 * always has one ref, the same rule as the API.
 */
export function menuRef(
  sellableRef: string,
  portion: string | null,
  choices: ExtraChoice[],
): string {
  const extras = [...choices]
    .sort((a, b) => byCodeUnit(a.groupId, b.groupId) || byCodeUnit(a.optionId, b.optionId))
    .map((c) => `~${c.groupId}=${c.optionId}`)
    .join('');
  if (!portion && !extras) return sellableRef;
  return `${sellableRef}@${portion ?? ''}${extras}`;
}

/** The dish's extra groups in its own order; an id the menu does not carry is skipped. */
export function groupsOf(item: GuestMenuItem, menu: GuestMenu): GuestExtraGroup[] {
  const all = menu.extraGroups ?? [];
  return (item.extraGroupIds ?? []).flatMap((id) => all.filter((g) => g.id === id));
}

/** A required group with fewer available options than it needs: the dish cannot be ordered. */
export function cannotBeCompleted(item: GuestMenuItem, menu: GuestMenu): boolean {
  return groupsOf(item, menu).some((g) => g.options.filter((o) => o.available).length < g.min);
}

/** What a cart line shows: the dish (and portion), with the chosen extras listed under it. */
export function describeLine(menu: GuestMenu, ref: string): { label: string; extras: string[] } {
  const at = ref.indexOf('@');
  const base = at < 0 ? ref : ref.slice(0, at);
  const [portionId, ...pairs] = at < 0 ? [''] : ref.slice(at + 1).split('~');
  const item = menu.sections.flatMap((s) => s.items).find((i) => i.sellableRef === base);
  if (!item) return { label: ref, extras: [] };
  const portion = item.portions?.find((p) => p.id === portionId);
  const extras = pairs.map((pair) => {
    const [groupId, optionId] = pair.split('=');
    const group = menu.extraGroups?.find((g) => g.id === groupId);
    return group?.options.find((o) => o.id === optionId)?.name ?? optionId;
  });
  return { label: portion ? `${item.name} · ${portion.name}` : item.name, extras };
}
