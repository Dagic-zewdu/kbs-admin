import clsx from "clsx";
import { wishlistStatusLabels, type WishlistStatus } from "@/types/wishlist";

const styles: Record<WishlistStatus, string> = {
  open: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  ordered: "bg-blue-50 text-blue-700 ring-blue-200",
  closed: "bg-gray-100 text-gray-600 ring-gray-200",
};

export function WishlistStatusBadge({ status }: { status: WishlistStatus }) {
  return <span className={clsx("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset", styles[status])}>{wishlistStatusLabels[status]}</span>;
}
