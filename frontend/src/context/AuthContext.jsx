import { createContext, useContext, useEffect, useState, useCallback } from "react";
import authService from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const token = localStorage.getItem("prepflow_token");
    const handleUnauthorized = () => {
      if (active) {
        setUser(null);
        setLoading(false);
      }
    };
    window.addEventListener("prepflow:unauthorized", handleUnauthorized);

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
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const { data } = await authService.login(credentials);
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
    authService.logout();
    localStorage.removeItem("prepflow_token");
    localStorage.removeItem("prepflow_user");
    setUser(null);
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
            "mimopmmkbmcjdpobamkkbbpbgcapnegf",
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
