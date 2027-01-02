/** Before cooking, after eating, or any time (the guest may pay before the food). */
export type CafePaymentTiming = 'PAY_FIRST' | 'PAY_LAST' | 'PAY_ANY';

export type GuestOrderStatus =
  | 'AWAITING_PAYMENT'
  | 'CUSTOMER_SAYS_PAID'
  | 'READY'
  | 'SENT'
  | 'REJECTED';

export interface GuestPortion {
  id: string;
  name: string;
  price: number;
}

export interface GuestMenuItem {
  /** Send back as the line's `sellableRef`; with a portion, `<sellableRef>@<portion id>`. */
  sellableRef: string;
  name: string;
  /** Null when the item has portions. */
  price: number | null;
  portions: GuestPortion[] | null;
  soldOut: boolean;
  /**
   * What the owner set on the dish. Optional so a menu from an older API still parses: absent
   * means unmarked, not spicy, no description or photo, not a bestseller.
   */
  foodType?: 'VEG' | 'EGG' | 'NON_VEG' | null;
  spicy?: boolean;
  description?: string | null;
  /** Relative to the API origin (`/api/public/cafe/t/<token>/photos/<file>`). */
  photoUrl?: string | null;
  bestseller?: boolean;
  /** Ids into `GuestMenu.extraGroups`, in the order to show them; absent when the dish has none. */
  extraGroupIds?: string[] | null;
}

export interface GuestExtraOption {
  /** Frozen; rides in the ref (`~<group id>=<option id>`). */
  id: string;
  name: string;
  /** Added to the dish's price by the API; shown, never summed here. */
  price: number;
  foodType: 'VEG' | 'EGG' | 'NON_VEG' | null;
  /** False when switched off: shown greyed and cannot be picked. */
  available: boolean;
}

/** A set of choices shared by many dishes ("Choose your crust", "Add toppings"). */
export interface GuestExtraGroup {
  id: string;
  name: string;
  required: boolean;
  min: number;
  max: number;
  options: GuestExtraOption[];
}

export interface GuestMenuSection {
  title: string;
  items: GuestMenuItem[];
}

export interface GuestMenu {
  shopName: string;
  /** The shop's logo, relative to the API origin like a dish photo; absent when none. */
  logoUrl?: string | null;
  tableName: string;
  pricesIncludeGst: boolean;
  paymentTiming: CafePaymentTiming;
  upiId: string | null;
  upiQrImageUrl: string | null;
  sections: GuestMenuSection[];
  /** Each group the dishes use, once. Absent from an older API. */
  extraGroups?: GuestExtraGroup[] | null;
  /** Shop vouchers running now; the customer applies one. Absent from an older API. */
  offers?: GuestOffer[] | null;
  /** One customer per table and somebody has it. Absent from an older API. */
  tableTaken?: boolean;
  /** Opened from the shop's QR without a table: the guest gets a token. Absent from an older API. */
  shopQr?: boolean;
}

export interface GuestOffer {
  code: string;
  text: string;
}

/** What a voucher would do to the picked order. */
export interface GuestVoucherPreview {
  code: string;
  discount: number;
  amount: number;
}

export interface GuestLineExtra {
  name: string;
  price: number;
}

/** The API's price for one configured dish; the sheet shows `lineTotal` as is. */
export interface GuestQuote {
  name: string;
  unitPrice: number;
  lineTotal: number;
  extras: GuestLineExtra[];
}

export interface GuestOrderLine {
  name: string;
  quantity: number;
  unitPrice: number;
  /** The server's line total; the page never multiplies. */
  lineTotal: number;
  note: string | null;
  /** Chosen extras, names to list under the dish; their price is already in `unitPrice`. */
  extras?: GuestLineExtra[] | null;
}

/** A guest's own order. Amounts are the server's; the page never adds prices up. */
export interface GuestOrder {
  id: string;
  orderNo: number;
  /** The table, or "Token 12" while a Shop QR guest has none. */
  tableName: string;
  /** A Shop QR guest's token; null or absent at a table. */
  tokenNo?: string | null;
  status: GuestOrderStatus;
  /** The cafe has handed the food over. Absent from an older API. */
  delivered?: boolean;
  lines: GuestOrderLine[];
  /** The voucher on this order, already out of `amount`. */
  voucherCode?: string | null;
  voucherDiscount?: number | null;
  amount: number;
  paid: number;
  balance: number;
  /** What the guest pays for this order, as the server words it. */
  payAmount: number;
  /** You paid but an item sold out first; the cashier refunds. */
  soldOut: boolean;
  createdAt: string;
  /** Only on the order that opened the session; keep it, it is how this phone finds its orders. */
  groupSecret: string | null;
}

/** Eaten at the table, or packed to go. */
export type GuestOrderType = 'DINE_IN' | 'TAKE_AWAY';

export interface GuestPlaceOrderInput {
  orderType: GuestOrderType;
  name: string;
  phone: string;
  lines: { sellableRef: string; quantity: number; note?: string }[];
  voucherCode?: string;
}
