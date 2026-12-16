import type { ApiResponse, PaginatedResult } from "@/types/auth";
import type { DiscountSale, DiscountStatusFilter, ProductDiscount, ProductDiscountInput } from "@/types/discount";
import { baseApi } from "./base-api";

type ProductDiscountsPage = PaginatedResult<ProductDiscount> & {
  counts: Record<DiscountStatusFilter, number>;
  summary: { units: number; discount: number; sales: number; profit: number };
};
type DiscountSalesPage = PaginatedResult<DiscountSale> & {
  summary: { sales: number; original: number; discount: number; productDiscount: number; agreedDiscount: number; soldFor: number; cost: number; profit: number };
};

const clean = <T extends object>(params: T) => Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined && value !== ""));

/** Units on discount and the sales with a discount. They follow stock and sales, so they share those tags. */
export const discountsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listProductDiscounts: build.query<ApiResponse<ProductDiscountsPage>, { page: number; limit: number; status: DiscountStatusFilter; search?: string }>({
      query: (params) => ({ url: "/admin/discounts/products", params: clean(params) }),
      providesTags: ["Inventory", "Sales", "Products"],
    }),
    listDiscountSales: build.query<ApiResponse<DiscountSalesPage>, { page: number; limit: number; from?: string; to?: string; search?: string }>({
      query: (params) => ({ url: "/admin/discounts/sales", params: clean(params) }),
      providesTags: ["Sales"],
    }),
    createProductDiscount: build.mutation<ApiResponse<ProductDiscount>, ProductDiscountInput & { variationId: string }>({
      query: (body) => ({ url: "/admin/discounts/products", method: "POST", body }),
      invalidatesTags: ["Inventory"],
    }),
    updateProductDiscount: build.mutation<ApiResponse<ProductDiscount>, ProductDiscountInput & { id: string }>({
      query: ({ id, ...body }) => ({ url: `/admin/discounts/products/${id}`, method: "PATCH", body }),
      invalidatesTags: ["Inventory"],
    }),
    endProductDiscount: build.mutation<ApiResponse<ProductDiscount>, string>({
      query: (id) => ({ url: `/admin/discounts/products/${id}/end`, method: "POST" }),
      invalidatesTags: ["Inventory"],
    }),
  }),
});

export const {
  useListProductDiscountsQuery,
  useListDiscountSalesQuery,
  useCreateProductDiscountMutation,
  useUpdateProductDiscountMutation,
  useEndProductDiscountMutation,
} = discountsApi;
