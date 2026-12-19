import type { ApiResponse, PaginatedResult } from "@/types/auth";
import type { LenderDetail, Lender, LendersSummary, LenderStatusFilter, LoanEntryKind } from "@/types/loan";
import { baseApi } from "./base-api";

export type LendersPage = PaginatedResult<Lender> & { summary: LendersSummary };

const clean = (params: object) => Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined && value !== ""));

export interface LoanEntryRequest {
  kind: LoanEntryKind;
  amount: number;
  onDate?: string;
  methodId?: string;
  note?: string | null;
}

export const loansApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** The month's net profit comes with it, so sales and expenses refresh it too */
    listLenders: build.query<ApiResponse<LendersPage>, { page: number; limit: number; status: LenderStatusFilter; search?: string }>({
      query: (params) => ({ url: "/admin/loans", params: clean(params) }),
      providesTags: ["Loans", "Sales", "Expenses"],
    }),
    getLender: build.query<ApiResponse<LenderDetail>, string>({
      query: (id) => `/admin/loans/${id}`,
      providesTags: ["Loans"],
    }),
    createLender: build.mutation<ApiResponse<LenderDetail>, { name: string; phone: string | null; note: string | null; amount: number; borrowedOn?: string; methodId?: string }>({
      query: (body) => ({ url: "/admin/loans", method: "POST", body }),
      invalidatesTags: ["Loans"],
    }),
    updateLender: build.mutation<ApiResponse<LenderDetail>, { id: string; name?: string; phone?: string | null; note?: string | null }>({
      query: ({ id, ...body }) => ({ url: `/admin/loans/${id}`, method: "PATCH", body }),
      invalidatesTags: ["Loans"],
    }),
    deleteLender: build.mutation<ApiResponse<{ id: string }>, string>({
      query: (id) => ({ url: `/admin/loans/${id}`, method: "DELETE" }),
      invalidatesTags: ["Loans"],
    }),
    addLoanEntry: build.mutation<ApiResponse<LenderDetail>, LoanEntryRequest & { lenderId: string }>({
      query: ({ lenderId, ...body }) => ({ url: `/admin/loans/${lenderId}/entries`, method: "POST", body }),
      invalidatesTags: ["Loans"],
    }),
    removeLoanEntry: build.mutation<ApiResponse<LenderDetail>, string>({
      query: (id) => ({ url: `/admin/loans/entries/${id}`, method: "DELETE" }),
      invalidatesTags: ["Loans"],
    }),
  }),
});

export const {
  useListLendersQuery,
  useGetLenderQuery,
  useCreateLenderMutation,
  useUpdateLenderMutation,
  useDeleteLenderMutation,
  useAddLoanEntryMutation,
  useRemoveLoanEntryMutation,
} = loansApi;
