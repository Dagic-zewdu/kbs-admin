import type { ApiResponse } from "@/types/auth";
import type { CategoriesReport, ExpensesReport, HealthReport, LoansReport, MoneyOwedReport, ProductsReport, SalesReport, SuppliersReport } from "@/types/report";
import { baseApi } from "./base-api";

type Range = { from: string; to: string };
/** Reports read sales, expenses, loans, the tithe and stock: any change there fetches them again */
const READS = ["Sales", "Expenses", "Loans", "Tithe", "Settings", "Inventory", "Products", "Suppliers", "Deliverers"] as const;

export const reportsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getHealthReport: build.query<ApiResponse<HealthReport>, Range>({ query: (params) => ({ url: "/admin/reports/health", params }), providesTags: [...READS] }),
    getExpensesReport: build.query<ApiResponse<ExpensesReport>, Range>({ query: (params) => ({ url: "/admin/reports/expenses", params }), providesTags: [...READS] }),
    getLoansReport: build.query<ApiResponse<LoansReport>, Range>({ query: (params) => ({ url: "/admin/reports/loans", params }), providesTags: [...READS] }),
    getSalesReport: build.query<ApiResponse<SalesReport>, Range>({ query: (params) => ({ url: "/admin/reports/sales", params }), providesTags: [...READS] }),
    getMoneyOwedReport: build.query<ApiResponse<MoneyOwedReport>, void>({ query: () => "/admin/reports/money-owed", providesTags: [...READS] }),
    getSuppliersReport: build.query<ApiResponse<SuppliersReport>, Range>({ query: (params) => ({ url: "/admin/reports/suppliers", params }), providesTags: [...READS] }),
    getCategoriesReport: build.query<ApiResponse<CategoriesReport>, Range>({ query: (params) => ({ url: "/admin/reports/categories", params }), providesTags: [...READS] }),
    getProductsReport: build.query<ApiResponse<ProductsReport>, Range>({ query: (params) => ({ url: "/admin/reports/products", params }), providesTags: [...READS] }),
  }),
});

export const { useGetSuppliersReportQuery, useGetCategoriesReportQuery, useGetSalesReportQuery, useGetMoneyOwedReportQuery, useGetHealthReportQuery, useGetExpensesReportQuery, useGetLoansReportQuery, useGetProductsReportQuery } = reportsApi;
