import type { ApiResponse } from "@/types/auth";
import type { Dashboard } from "@/types/dashboard";
import { baseApi } from "./base-api";

export const dashboardApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** Every money change in the shop moves it, so it is fetched again after any of them */
    getDashboard: build.query<ApiResponse<Dashboard>, { from?: string; to?: string }>({
      query: ({ from, to }) => ({ url: "/admin/dashboard", params: { ...(from ? { from } : {}), ...(to ? { to } : {}) } }),
      providesTags: ["Sales", "Expenses", "Tithe", "Inventory", "Products", "Suppliers", "Settings", "Loans"],
    }),
  }),
});

export const { useGetDashboardQuery } = dashboardApi;
