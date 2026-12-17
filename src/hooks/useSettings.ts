import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import {
  getCatalogue,
  getFeatures,
  getSystemSettings,
  updateSystemSettings,
} from "../api/services/settings";
import { getApiErrorMessage } from "../api/services/api";
import type { GetSettingsResponse } from "../api/types/settings";

export const settingsKey = ["system-settings"] as const;
export const featuresKey = ["settings-features"] as const;

/**
 * Public portal + institution settings. Loaded once at app start; re-fetched
 * after a Settings or Features save. Never persisted across sessions.
 */
export const useSystemSettings = () =>
  useQuery({
    queryKey: settingsKey,
    queryFn: getSystemSettings,
    staleTime: 10 * 60 * 1000,
    retry: 2,
  });

export const useUpdateSystemSettings = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (formData: FormData) => updateSystemSettings(formData),
    onSuccess: (data) => {
      // The response carries the full settings: use it straight away.
      if (data?.settings) {
        queryClient.setQueryData<GetSettingsResponse>(settingsKey, data);
      }
      queryClient.invalidateQueries({ queryKey: settingsKey });
      toast.success(data?.message || "Settings updated successfully!");
    },
    onError: (err: unknown) =>
      toast.error(getApiErrorMessage(err, "Failed to update settings.")),
  });
};

/** Stored + effective Features values. Needs a features key. */
export const useFeatures = (enabled: boolean) =>
  useQuery({
    queryKey: featuresKey,
    queryFn: getFeatures,
    enabled,
    retry: false,
    staleTime: 0,
  });

/** Every institution type's preset. Public. */
export const useCatalogue = () =>
  useQuery({
    queryKey: ["settings-catalogue"],
    queryFn: getCatalogue,
    staleTime: 60 * 60 * 1000,
  });
