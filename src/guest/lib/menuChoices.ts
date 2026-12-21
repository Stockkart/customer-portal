import type { GuestMenu, GuestMenuItem } from '../types/guest';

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

/** Cart label by ref, so the review screen can name what was picked. */
export function labelsByRef(menu: GuestMenu): Record<string, string> {
  const out: Record<string, string> = {};
  for (const section of menu.sections) {
    for (const item of section.items) {
      for (const choice of choicesOf(item)) out[choice.ref] = choice.label;
    }
  }
  return out;
}
