import { formatPrice } from "@/lib/labels";
import type { RunningDiscount } from "@/types/discount";

/** "2 at 700 ETB": units of a product on discount */
export function DiscountBadge({ discount }: { discount: RunningDiscount | null | undefined }) {
  if (!discount) return null;
  return (
    <span className="inline-flex w-fit rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium whitespace-nowrap text-brand-700">
      {discount.left} at {formatPrice(discount.price)}
    </span>
  );
}
