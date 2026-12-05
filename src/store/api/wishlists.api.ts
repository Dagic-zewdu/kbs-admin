import type { ApiResponse, PaginatedResult } from "@/types/auth";
import type { AddWishlistItem, MostWished, UpdateWishlistItem, Wishlist, WishlistStatus, WishlistSummary } from "@/types/wishlist";
import { baseApi } from "./base-api";

export interface ListWishlistsArgs {
  page: number;
  limit: number;
  status: "all" | WishlistStatus;
  search?: string;
}

/** Products customers asked for (/v1/admin/wishlists) */
export const wishlistsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listWishlists: build.query<ApiResponse<PaginatedResult<WishlistSummary>>, ListWishlistsArgs>({
      query: (params) => ({ url: "/admin/wishlists", params }),
      providesTags: ["Wishlists"],
    }),
    getWishlist: build.query<ApiResponse<Wishlist>, string>({
      query: (id) => `/admin/wishlists/${id}`,
      providesTags: ["Wishlists"],
    }),
    mostWished: build.query<ApiResponse<MostWished[]>, number | void>({
      query: (limit) => ({ url: "/admin/wishlists/most-wished", params: { limit: limit ?? 5 } }),
      providesTags: ["Wishlists"],
    }),
    createWishlist: build.mutation<ApiResponse<Wishlist>, { name: string; note?: string | null }>({
      query: (body) => ({ url: "/admin/wishlists", method: "POST", body }),
      invalidatesTags: ["Wishlists"],
    }),
    updateWishlist: build.mutation<ApiResponse<Wishlist>, { id: string; name?: string; note?: string | null; status?: "open" | "closed" }>({
      query: ({ id, ...body }) => ({ url: `/admin/wishlists/${id}`, method: "PATCH", body }),
      invalidatesTags: ["Wishlists"],
    }),
    deleteWishlist: build.mutation<ApiResponse<{ id: string }>, string>({
      query: (id) => ({ url: `/admin/wishlists/${id}`, method: "DELETE" }),
      invalidatesTags: ["Wishlists"],
    }),
    addWishlistItem: build.mutation<ApiResponse<Wishlist>, AddWishlistItem & { wishlistId: string }>({
      query: ({ wishlistId, ...body }) => ({ url: `/admin/wishlists/${wishlistId}/items`, method: "POST", body }),
      invalidatesTags: ["Wishlists"],
    }),
    updateWishlistItem: build.mutation<ApiResponse<Wishlist>, UpdateWishlistItem & { wishlistId: string; itemId: string }>({
      query: ({ wishlistId, itemId, moveTo, ...body }) => ({ url: `/admin/wishlists/${wishlistId}/items/${itemId}`, method: "PATCH", body: { ...body, ...(moveTo ? { wishlistId: moveTo } : {}) } }),
      invalidatesTags: ["Wishlists"],
    }),
    removeWishlistItem: build.mutation<ApiResponse<Wishlist>, { wishlistId: string; itemId: string }>({
      query: ({ wishlistId, itemId }) => ({ url: `/admin/wishlists/${wishlistId}/items/${itemId}`, method: "DELETE" }),
      invalidatesTags: ["Wishlists"],
    }),
  }),
});

export const {
  useListWishlistsQuery,
  useGetWishlistQuery,
  useMostWishedQuery,
  useCreateWishlistMutation,
  useUpdateWishlistMutation,
  useDeleteWishlistMutation,
  useAddWishlistItemMutation,
  useUpdateWishlistItemMutation,
  useRemoveWishlistItemMutation,
} = wishlistsApi;
