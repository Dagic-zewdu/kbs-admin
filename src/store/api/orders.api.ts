import type { ApiResponse } from "@/types/auth";
import type { ExchangeRate, Order, OrderLineInput, OrderPage, OrderStatus, ReceiveOrderLine, SupplierFileChanges, UpdateOrderLine } from "@/types/order";
import { baseApi } from "./base-api";

const fileBody = (file: File) => {
  const body = new FormData();
  body.append("file", file);
  return body;
};

export interface ListOrdersArgs {
  page: number;
  limit: number;
  status: "all" | "open" | OrderStatus;
  supplierId?: string;
  search?: string;
}

/** Supplier orders (/v1/admin/orders) and the exchange rates in Settings */
export const ordersApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listExchangeRates: build.query<ApiResponse<ExchangeRate[]>, void>({
      query: () => "/admin/settings/exchange-rates",
      providesTags: ["ExchangeRates"],
    }),
    createExchangeRate: build.mutation<ApiResponse<ExchangeRate>, { name: string; rate: number }>({
      query: (body) => ({ url: "/admin/settings/exchange-rates", method: "POST", body }),
      invalidatesTags: ["ExchangeRates"],
    }),
    updateExchangeRate: build.mutation<ApiResponse<ExchangeRate>, { id: string; name?: string; rate?: number; isDefault?: true }>({
      query: ({ id, ...body }) => ({ url: `/admin/settings/exchange-rates/${id}`, method: "PATCH", body }),
      invalidatesTags: ["ExchangeRates"],
    }),
    deleteExchangeRate: build.mutation<ApiResponse<{ id: string }>, string>({
      query: (id) => ({ url: `/admin/settings/exchange-rates/${id}`, method: "DELETE" }),
      invalidatesTags: ["ExchangeRates"],
    }),
    reorderExchangeRates: build.mutation<ApiResponse<ExchangeRate[]>, string[]>({
      query: (ids) => ({ url: "/admin/settings/exchange-rates/order", method: "PUT", body: { ids } }),
      invalidatesTags: ["ExchangeRates"],
    }),

    listOrders: build.query<ApiResponse<OrderPage>, ListOrdersArgs>({
      query: (params) => ({ url: "/admin/orders", params }),
      providesTags: ["Orders"],
    }),
    getOrder: build.query<ApiResponse<Order>, string>({
      query: (id) => `/admin/orders/${id}`,
      providesTags: ["Orders"],
    }),
    createOrder: build.mutation<
      ApiResponse<Order>,
      { name?: string | null; supplierId?: string | null; note?: string | null; hostessPrice?: number | null; lines?: OrderLineInput[] }
    >({
      query: (body) => ({ url: "/admin/orders", method: "POST", body }),
      invalidatesTags: ["Orders", "Wishlists"],
    }),
    updateOrder: build.mutation<
      ApiResponse<Order>,
      { id: string; name?: string | null; supplierId?: string | null; note?: string | null; hostessPrice?: number | null; status?: "draft" | "ordered" | "cancelled" }
    >({
      query: ({ id, ...body }) => ({ url: `/admin/orders/${id}`, method: "PATCH", body }),
      invalidatesTags: ["Orders", "Wishlists"],
    }),
    deleteOrder: build.mutation<ApiResponse<{ id: string }>, string>({
      query: (id) => ({ url: `/admin/orders/${id}`, method: "DELETE" }),
      invalidatesTags: ["Orders", "Wishlists"],
    }),
    addOrderLines: build.mutation<ApiResponse<Order>, { orderId: string; lines: OrderLineInput[] }>({
      query: ({ orderId, lines }) => ({ url: `/admin/orders/${orderId}/lines`, method: "POST", body: { lines } }),
      invalidatesTags: ["Orders", "Wishlists"],
    }),
    updateOrderLine: build.mutation<ApiResponse<Order>, UpdateOrderLine & { orderId: string; lineId: string }>({
      query: ({ orderId, lineId, ...body }) => ({ url: `/admin/orders/${orderId}/lines/${lineId}`, method: "PATCH", body }),
      invalidatesTags: ["Orders", "Wishlists"],
    }),
    removeOrderLine: build.mutation<ApiResponse<Order>, { orderId: string; lineId: string }>({
      query: ({ orderId, lineId }) => ({ url: `/admin/orders/${orderId}/lines/${lineId}`, method: "DELETE" }),
      invalidatesTags: ["Orders", "Wishlists"],
    }),
    markArrived: build.mutation<ApiResponse<Order>, { orderId: string; lineIds: string[]; arrived: boolean }>({
      query: ({ orderId, ...body }) => ({ url: `/admin/orders/${orderId}/arrived`, method: "POST", body }),
      invalidatesTags: ["Orders"],
    }),
    /** Reads the supplier's file; nothing is saved */
    previewSupplierFile: build.mutation<ApiResponse<SupplierFileChanges>, { orderId: string; file: File }>({
      query: ({ orderId, file }) => ({ url: `/admin/orders/${orderId}/import/preview`, method: "POST", body: fileBody(file) }),
    }),
    importSupplierFile: build.mutation<ApiResponse<SupplierFileChanges & { order: Order }>, { orderId: string; file: File }>({
      query: ({ orderId, file }) => ({ url: `/admin/orders/${orderId}/import`, method: "POST", body: fileBody(file) }),
      invalidatesTags: ["Orders"],
    }),
    receiveOrderLine: build.mutation<ApiResponse<Order>, ReceiveOrderLine & { orderId: string; lineId: string }>({
      query: ({ orderId, lineId, ...body }) => ({ url: `/admin/orders/${orderId}/lines/${lineId}/receive`, method: "POST", body }),
      invalidatesTags: ["Orders", "Inventory", "Products", "Product", "Suppliers", "Wishlists"],
    }),
  }),
});

export const {
  useListExchangeRatesQuery,
  useCreateExchangeRateMutation,
  useUpdateExchangeRateMutation,
  useDeleteExchangeRateMutation,
  useReorderExchangeRatesMutation,
  useListOrdersQuery,
  useGetOrderQuery,
  useCreateOrderMutation,
  useUpdateOrderMutation,
  useDeleteOrderMutation,
  useAddOrderLinesMutation,
  useUpdateOrderLineMutation,
  useRemoveOrderLineMutation,
  useReceiveOrderLineMutation,
  useMarkArrivedMutation,
  usePreviewSupplierFileMutation,
  useImportSupplierFileMutation,
} = ordersApi;
