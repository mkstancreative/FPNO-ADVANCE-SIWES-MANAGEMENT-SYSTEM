import { useState, useEffect, useCallback, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { AuthContext } from "./AuthContext";
import type { AuthUser } from "../api/types/auth";
import { getAccessToken } from "../api/services/api";
import { getMe } from "../api/services/auth";
import { t } from "../helpers/institution";

const USER_KEY = "siwes_user";

function getStoredUser(): AuthUser | null {
  try {
    const stored = localStorage.getItem(USER_KEY);
    return stored ? (JSON.parse(stored) as AuthUser) : null;
  } catch {
    return null;
  }
}

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(getStoredUser);

  const [isLoading, setIsLoading] = useState<boolean>(
    () => !!getAccessToken() && !getStoredUser(),
  );

  const refreshUser = useCallback(async (): Promise<AuthUser | null> => {
    if (!getAccessToken()) return null;
    try {
      const data = await getMe();
      const me = data.data.user;
      let merged: AuthUser | null = null;
      setUser((prev) => {
        merged = {
          ...(prev ?? {}),
          ...me,
          // /auth/me may omit the flag; keep what login told us.
          mustChangePassword:
            me.mustChangePassword ?? prev?.mustChangePassword ?? false,
        } as AuthUser;
        localStorage.setItem(USER_KEY, JSON.stringify(merged));
        return merged;
      });
      return merged;
    } catch {
      return null;
    }
  }, []);

  // On start, always re-read /auth/me when signed in: a cached user can be
  // missing `permissions` or carry stale bank-detail flags.
  useEffect(() => {
    if (!getAccessToken()) return;
    let cancelled = false;
    Promise.resolve()
      .then(refreshUser)
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshUser]);

  const setAuth = (authUser: AuthUser) => {
    setUser(authUser);
    localStorage.setItem(USER_KEY, JSON.stringify(authUser));
  };

  const clearAuth = useCallback(() => {
    setUser(null);
    localStorage.removeItem(USER_KEY);
  }, []);

  // ── Listen for session-expiry events fired by the Axios interceptor ─────────
  const navigate = useNavigate();
  useEffect(() => {
    const handleExpired = () => {
      clearAuth();
      toast.info("Your session has expired. Please log in again.", {
        toastId: "session-expired", // prevent duplicates
      });
      navigate("/", { replace: true });
    };
    // A deactivated account is not an expired session — say so, or the user is
    // dropped at the login screen with no idea why their password stopped
    // working.
    const handleDeactivated = (event: Event) => {
      const message =
        (event as CustomEvent<{ message?: string }>).detail?.message ||
        "This account has been deactivated.";
      clearAuth();
      toast.error(`${message} Contact the ${t("scheme")} administrator.`, {
        toastId: "account-deactivated",
        autoClose: false,
      });
      navigate("/", { replace: true });
    };

    // Fired by the Axios interceptor on a 403 carrying bankDetailsRequired:
    // e.g. a student enrolled into a batch while already signed in.
    const handleBankRequired = () => {
      setUser((prev) => {
        if (!prev) return prev;
        const next = { ...prev, bankDetailsApplicable: true, bankDetailsRequired: true };
        localStorage.setItem(USER_KEY, JSON.stringify(next));
        return next;
      });
      navigate("/bank-details", { replace: true });
    };

    window.addEventListener("siwes:session-expired", handleExpired);
    window.addEventListener("siwes:bank-details-required", handleBankRequired);
    window.addEventListener("siwes:account-deactivated", handleDeactivated);
    return () => {
      window.removeEventListener("siwes:session-expired", handleExpired);
      window.removeEventListener(
        "siwes:bank-details-required",
        handleBankRequired,
      );
      window.removeEventListener(
        "siwes:account-deactivated",
        handleDeactivated,
      );
    };
  }, [clearAuth, navigate]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        setAuth,
        clearAuth,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
