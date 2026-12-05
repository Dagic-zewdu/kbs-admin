import type { Metadata } from "next";
import { WishlistView } from "@/components/wishlists/wishlist-view";

export const metadata: Metadata = { title: "Wishlist" };

export default async function WishlistPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <WishlistView id={id} />;
}
