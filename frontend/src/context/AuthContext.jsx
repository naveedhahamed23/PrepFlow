import { createContext, useContext, useEffect, useState, useCallback } from "react";
import authService from "../services/authService";

const AuthContext = createContext(null);
const SESSION_STORAGE_KEYS = [
  "prepflow_token",
  "prepflow_user",
  "prepflow_ai_conversations",
  "prepflow_ai_active",
  "prepflow.study-planner.focus-session.v1",
];
const EXTENSION_ID = "mimopmmkbmcjdpobamkkbbpbgcapnegf";

function clearStoredSession() {
  SESSION_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
}

function clearExtensionSession() {
  const chromeRuntime = globalThis.chrome?.runtime;
  if (!chromeRuntime?.sendMessage) return;

  chromeRuntime.sendMessage(EXTENSION_ID, { type: "PREPFLOW_LOGOUT" }, (response) => {
    if (chromeRuntime.lastError || !response?.success) {
      console.warn("Could not clear the PrepFlow extension session during logout.");
    }
  });
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const token = localStorage.getItem("prepflow_token");
    const clearSessionState = () => {
      clearStoredSession();
      if (active) {
        setUser(null);
        setLoading(false);
      }
    };
    const handleUnauthorized = () => {
      clearSessionState();
      clearExtensionSession();
    };
    const handleStorage = (event) => {
      if (event.key === "prepflow_token" && !event.newValue) clearSessionState();
    };
    const handlePageShow = (event) => {
      if (event.persisted && !localStorage.getItem("prepflow_token")) {
        clearSessionState();
      }
    };

    window.addEventListener("prepflow:unauthorized", handleUnauthorized);
    window.addEventListener("storage", handleStorage);
    window.addEventListener("pageshow", handlePageShow);

    if (!token) {
      localStorage.removeItem("prepflow_user");
      setLoading(false);
    } else {
      authService.getCurrentUser()
        .then(({ data }) => {
          if (!active) return;
          localStorage.setItem("prepflow_user", JSON.stringify(data));
          setUser(data);
        })
        .catch(() => {
          if (active) setUser(null);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }

    return () => {
      active = false;
      window.removeEventListener("prepflow:unauthorized", handleUnauthorized);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const { data } = await authService.login(credentials);
    localStorage.setItem("prepflow_token", data.token);
    localStorage.setItem("prepflow_user", JSON.stringify(data.user));
    setUser(data.user);
    return data;
  }, []);

  const loginWithGoogle = useCallback(async (idToken) => {
    const { data } = await authService.loginWithGoogle(idToken);
    localStorage.setItem("prepflow_token", data.token);
    localStorage.setItem("prepflow_user", JSON.stringify(data.user));
    setUser(data.user);
    return data;
  }, []);

  const register = useCallback(async (payload) => {
    const { data } = await authService.register(payload);
    localStorage.setItem("prepflow_token", data.token);
    localStorage.setItem("prepflow_user", JSON.stringify(data.user));
    setUser(data.user);
    return data;
  }, []);

  const logout = useCallback(() => {
    clearStoredSession();
    setUser(null);
    clearExtensionSession();
  }, []);
  const updateUser = useCallback((updatedUser) => {
    localStorage.setItem("prepflow_user", JSON.stringify(updatedUser));
    setUser(updatedUser);
  }, []);
  const connectExtension = useCallback(async () => {
    const token = localStorage.getItem("prepflow_token");

    if (!token) {
        throw new Error("You must be logged in to connect the extension.");
    }

    const chromeRuntime = globalThis.chrome?.runtime;
    if (!chromeRuntime?.sendMessage) {
        throw new Error("Chrome extension messaging is unavailable.");
    }

    return new Promise((resolve, reject) => {
        chromeRuntime.sendMessage(
            EXTENSION_ID,
            {
                type: "PREPFLOW_CONNECT",
                token
            },
            (response) => {

                if (chromeRuntime.lastError) {
                    reject(
                        new Error(
                            chromeRuntime.lastError.message ||
                            "Could not connect to PrepFlow extension."
                        )
                    );
                    return;
                }

                if (!response?.success) {
                    reject(
                        new Error(
                            response?.error ||
                            "Extension connection failed."
                        )
                    );
                    return;
                }

                resolve(response);
            }
        );
    });
}, []);

  const value = {
    user,
    loading,
    isAuthenticated: !!user,
    login,
    loginWithGoogle,
    register,
    logout,
    updateUser,
    connectExtension
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
