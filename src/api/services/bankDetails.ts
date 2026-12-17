import { api } from "./api";
import type {
  AdminBankDetailsResponse,
  BankDetailsPayload,
  BankDetailsResponse,
  BankListResponse,
} from "../types/bankDetails";

/** GET /students/banks — commercial and non-interest banks only. */
export const getBanks = async (): Promise<BankListResponse> =>
  (await api.get<BankListResponse>("/students/banks")).data;

/** GET /students/bank-details */
export const getMyBankDetails = async (): Promise<BankDetailsResponse> =>
  (await api.get<BankDetailsResponse>("/students/bank-details")).data;

/** POST /students/bank-details — one-time submission. */
export const submitBankDetails = async (
  payload: BankDetailsPayload,
): Promise<BankDetailsResponse> =>
  (await api.post<BankDetailsResponse>("/students/bank-details", payload)).data;

/** PUT /admin/students/:studentId/bank-details — admin only, no surname check. */
export const adminUpdateBankDetails = async (
  studentId: string,
  payload: BankDetailsPayload,
): Promise<AdminBankDetailsResponse> =>
  (
    await api.put<AdminBankDetailsResponse>(
      `/admin/students/${studentId}/bank-details`,
      payload,
    )
  ).data;
