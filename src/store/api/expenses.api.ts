import type { ApiResponse, PaginatedResult } from "@/types/auth";
import type { Expense, ExpensePage, ExpenseRequest, ExpenseType, NetProfit } from "@/types/expense";
import type { UploadedFile } from "@/types/file";
import type { TithePage, TithePayment } from "@/types/tithe";
import { baseApi } from "./base-api";

export interface ListExpensesArgs {
  page: number;
  limit: number;
  from?: string;
  to?: string;
  typeId?: string;
  kind?: "all" | "business" | "owner";
  search?: string;
}

const clean = (params: object) => Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined && value !== ""));

export const expensesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listExpenses: build.query<ApiResponse<ExpensePage>, ListExpensesArgs>({
      query: (params) => ({ url: "/admin/expenses", params: clean(params) }),
      providesTags: ["Expenses"],
    }),
    /** Sales profit − expenses; sales change it, so it's always fetched again */
    getNetProfit: build.query<ApiResponse<NetProfit>, { from?: string; to?: string }>({
      query: (params) => ({ url: "/admin/expenses/net-profit", params: clean(params) }),
      providesTags: ["Expenses", "Sales", "Tithe", "Settings"],
    }),
    createExpense: build.mutation<ApiResponse<Expense>, ExpenseRequest>({
      query: (body) => ({ url: "/admin/expenses", method: "POST", body }),
      invalidatesTags: ["Expenses"],
    }),
    updateExpense: build.mutation<ApiResponse<Expense>, Partial<ExpenseRequest> & { id: string }>({
      query: ({ id, ...body }) => ({ url: `/admin/expenses/${id}`, method: "PATCH", body }),
      invalidatesTags: ["Expenses"],
    }),
    deleteExpense: build.mutation<ApiResponse<{ id: string }>, string>({
      query: (id) => ({ url: `/admin/expenses/${id}`, method: "DELETE" }),
      invalidatesTags: ["Expenses"],
    }),
    uploadExpenseReceipt: build.mutation<ApiResponse<UploadedFile>, File>({
      query: (file) => {
        const body = new FormData();
        body.append("purpose", "expense_receipt");
        body.append("file", file);
        return { url: "/admin/files", method: "POST", body };
      },
    }),

    /** all: also the hidden ones (Settings) */
    listExpenseTypes: build.query<ApiResponse<ExpenseType[]>, { all?: boolean } | void>({
      query: (args) => ({ url: "/admin/expense-types", params: { all: args?.all ? "true" : "false" } }),
      providesTags: ["ExpenseTypes"],
    }),
    createExpenseType: build.mutation<ApiResponse<ExpenseType>, string>({
      query: (name) => ({ url: "/admin/expense-types", method: "POST", body: { name } }),
      invalidatesTags: ["ExpenseTypes"],
    }),
    updateExpenseType: build.mutation<ApiResponse<ExpenseType>, { id: string; name?: string; isActive?: boolean }>({
      query: ({ id, ...body }) => ({ url: `/admin/expense-types/${id}`, method: "PATCH", body }),
      invalidatesTags: ["ExpenseTypes", "Expenses"],
    }),
    deleteExpenseType: build.mutation<ApiResponse<{ id: string }>, string>({
      query: (id) => ({ url: `/admin/expense-types/${id}`, method: "DELETE" }),
      invalidatesTags: ["ExpenseTypes"],
    }),
    reorderExpenseTypes: build.mutation<ApiResponse<ExpenseType[]>, string[]>({
      query: (ids) => ({ url: "/admin/expense-types/order", method: "PUT", body: { ids } }),
      invalidatesTags: ["ExpenseTypes"],
    }),

    listTithe: build.query<ApiResponse<TithePage>, { page: number; limit: number; status: "all" | "open" | "paid" }>({
      query: (params) => ({ url: "/admin/tithe", params }),
      providesTags: ["Tithe", "Sales", "Settings"],
    }),
    listTithePayments: build.query<ApiResponse<PaginatedResult<TithePayment>>, { page: number; limit: number }>({
      query: (params) => ({ url: "/admin/tithe/payments", params }),
      providesTags: ["Tithe"],
    }),
    payTithe: build.mutation<ApiResponse<TithePage>, { upTo?: string; amount?: number; paidOn?: string; methodId?: string; note?: string | null }>({
      query: (body) => ({ url: "/admin/tithe/payments", method: "POST", body }),
      invalidatesTags: ["Tithe"],
    }),
    removeTithePayment: build.mutation<ApiResponse<{ id: string }>, string>({
      query: (id) => ({ url: `/admin/tithe/payments/${id}`, method: "DELETE" }),
      invalidatesTags: ["Tithe"],
    }),
  }),
});

export const {
  useListExpensesQuery,
  useGetNetProfitQuery,
  useCreateExpenseMutation,
  useUpdateExpenseMutation,
  useDeleteExpenseMutation,
  useUploadExpenseReceiptMutation,
  useListExpenseTypesQuery,
  useCreateExpenseTypeMutation,
  useUpdateExpenseTypeMutation,
  useDeleteExpenseTypeMutation,
  useReorderExpenseTypesMutation,
  useListTitheQuery,
  useListTithePaymentsQuery,
  usePayTitheMutation,
  useRemoveTithePaymentMutation,
} = expensesApi;
