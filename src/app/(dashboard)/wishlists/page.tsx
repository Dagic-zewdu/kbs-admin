import type { Metadata } from "next";
import { Suspense } from "react";
import { WishlistsView } from "@/components/wishlists/wishlists-view";

export const metadata: Metadata = { title: "Wishlists" };

export default function WishlistsPage() {
  // The page number is in the URL, which needs a Suspense boundary
  return (
    <Suspense>
      <WishlistsView />
    </Suspense>
  );
}
