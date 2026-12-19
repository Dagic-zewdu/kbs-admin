import type { ApiResponse } from "@/types/auth";
import type { ExpensesReport, HealthReport, LoansReport, ProductsReport } from "@/types/report";
import { baseApi } from "./base-api";

type Range = { from: string; to: string };
/** Reports read sales, expenses, loans, the tithe and stock: any change there fetches them again */
const READS = ["Sales", "Expenses", "Loans", "Tithe", "Settings", "Inventory", "Products"] as const;

export const reportsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getHealthReport: build.query<ApiResponse<HealthReport>, Range>({ query: (params) => ({ url: "/admin/reports/health", params }), providesTags: [...READS] }),
    getExpensesReport: build.query<ApiResponse<ExpensesReport>, Range>({ query: (params) => ({ url: "/admin/reports/expenses", params }), providesTags: [...READS] }),
    getLoansReport: build.query<ApiResponse<LoansReport>, Range>({ query: (params) => ({ url: "/admin/reports/loans", params }), providesTags: [...READS] }),
    getProductsReport: build.query<ApiResponse<ProductsReport>, Range>({ query: (params) => ({ url: "/admin/reports/products", params }), providesTags: [...READS] }),
  }),
});

export const { useGetHealthReportQuery, useGetExpensesReportQuery, useGetLoansReportQuery, useGetProductsReportQuery } = reportsApi;
