/** open = can change; closed = closed by hand (reopen to change). As a filter, ordered = every product is on a supplier order */
export type WishlistStatus = "open" | "ordered" | "closed";

export interface WishlistSummary {
  id: string;
  name: string;
  note: string | null;
  status: WishlistStatus;
  closedAt: string | null;
  itemCount: number;
  /** All asked quantities added up */
  totalAsked: number;
  /** Products on it that are on a supplier order */
  orderedCount: number;
  by: string | null;
  createdAt: string;
  updatedAt: string;
}

interface WishedProduct {
  /** Not a registered product: name, optional link and photo only */
  isNew: boolean;
  /** Registered: "Product · variation"; new: the typed name */
  name: string;
  variation: { id: string; name: string | null; sku: string; product: { id: string; name: string; status: string } } | null;
  url: string | null;
  photo: { fileId: string; url: string | null; isOwn: boolean } | null;
  /** Units in stock now (registered only) */
  onHand: number | null;
}

export interface WishlistItem extends WishedProduct {
  id: string;
  wishlistId: string;
  /** How many times customers asked */
  quantity: number;
  note: string | null;
  /** The supplier order it's on; null = not ordered */
  order: { id: string; number: number; code: string; status: string; lineId: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface Wishlist extends WishlistSummary {
  /** Most asked first */
  items: WishlistItem[];
}

export interface MostWished extends WishedProduct {
  asked: number;
  wishlists: { id: string; name: string }[];
}

export interface AddWishlistItem {
  variationId?: string;
  name?: string;
  url?: string | null;
  photoFileId?: string | null;
  quantity: number;
  note?: string | null;
}

export interface UpdateWishlistItem {
  quantity?: number;
  note?: string | null;
  name?: string;
  url?: string | null;
  photoFileId?: string | null;
  /** Move to another open wishlist (sent as wishlistId) */
  moveTo?: string;
}

export const wishlistStatusLabels: Record<WishlistStatus, string> = { open: "Open", ordered: "Ordered", closed: "Closed" };
