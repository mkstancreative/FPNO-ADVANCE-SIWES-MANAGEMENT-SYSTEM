import { api } from "./api";
import type {
  CatalogueResponse,
  FeaturesResponse,
  FeaturesUnlockResponse,
  GetSettingsResponse,
  UpdateFeaturesPayload,
} from "../types/settings";

export const getSystemSettings = async (): Promise<GetSettingsResponse> => {
  const response = await api.get("/settings");
  return response.data;
};

export const updateSystemSettings = async (
  formData: FormData,
): Promise<GetSettingsResponse> => {
  const response = await api.put("/settings", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};

// ─── Features page (super admin) ──────────────────────────────────────────────

/** Kept in sessionStorage (never localStorage): it lasts 60 minutes. */
export const FEATURES_KEY_STORAGE = "featuresKey";

export const getFeaturesKey = () => sessionStorage.getItem(FEATURES_KEY_STORAGE);
export const setFeaturesKey = (key: string) =>
  sessionStorage.setItem(FEATURES_KEY_STORAGE, key);
export const clearFeaturesKey = () =>
  sessionStorage.removeItem(FEATURES_KEY_STORAGE);

/** Thrown when the features key is missing or expired: show the unlock dialog. */
export class FeaturesLockedError extends Error {
  constructor() {
    super("Features are locked. Enter the features password to continue.");
    this.name = "FeaturesLockedError";
  }
}

const featuresHeaders = () => {
  const key = getFeaturesKey();
  return key ? { "X-Features-Key": key } : {};
};

const isLocked = (err: unknown) => {
  const e = err as { response?: { status?: number; data?: { code?: string } } };
  return e?.response?.status === 403 && e.response.data?.code === "FEATURES_LOCKED";
};

const withLock = async <T>(fn: () => Promise<T>): Promise<T> => {
  try {
    return await fn();
  } catch (err) {
    if (isLocked(err)) {
      clearFeaturesKey();
      throw new FeaturesLockedError();
    }
    throw err;
  }
};

export const unlockFeatures = async (
  password: string,
): Promise<FeaturesUnlockResponse> => {
  const response = await api.post<FeaturesUnlockResponse>(
    "/settings/features/unlock",
    { password },
  );
  return response.data;
};

export const getFeatures = (): Promise<FeaturesResponse> =>
  withLock(async () => {
    const response = await api.get<FeaturesResponse>("/settings/features", {
      headers: featuresHeaders(),
    });
    return response.data;
  });

export const updateFeatures = (
  payload: UpdateFeaturesPayload,
): Promise<FeaturesResponse> =>
  withLock(async () => {
    const response = await api.put<FeaturesResponse>(
      "/settings/features",
      payload,
      { headers: featuresHeaders() },
    );
    return response.data;
  });

export const getCatalogue = async (): Promise<CatalogueResponse> => {
  const response = await api.get<CatalogueResponse>("/settings/catalogue");
  return response.data;
};
