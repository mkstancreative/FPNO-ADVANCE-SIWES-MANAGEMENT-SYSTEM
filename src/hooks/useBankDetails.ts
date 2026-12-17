import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  adminUpdateBankDetails,
  getBanks,
  getMyBankDetails,
  submitBankDetails,
} from "../api/services/bankDetails";
import type { BankDetailsPayload } from "../api/types/bankDetails";

export const useBanks = (enabled = true) =>
  useQuery({
    queryKey: ["banks"],
    queryFn: getBanks,
    staleTime: 60 * 60 * 1000,
    enabled,
  });

export const useMyBankDetails = (enabled = true) =>
  useQuery({
    queryKey: ["my-bank-details"],
    queryFn: getMyBankDetails,
    enabled,
  });

/** Errors (400/403/409/422) are shown in the form as the server words them. */
export const useSubmitBankDetails = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: BankDetailsPayload) => submitBankDetails(payload),
    onSuccess: (data) => {
      queryClient.setQueryData(["my-bank-details"], data);
    },
  });
};

export const useAdminUpdateBankDetails = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      studentId,
      payload,
    }: {
      studentId: string;
      payload: BankDetailsPayload;
    }) => adminUpdateBankDetails(studentId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["student"] });
      queryClient.invalidateQueries({ queryKey: ["students"] });
    },
  });
};
