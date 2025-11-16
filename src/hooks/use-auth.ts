// src/hooks/use-auth.ts — stable local mock auth
import { useState, useEffect } from "react";

export function useAuth() {
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const storedUser = localStorage.getItem("mockUser");
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        // update next tick to avoid StrictMode double render problems
        setTimeout(() => {
          setUser(parsed);
          setIsAuthenticated(true);
        }, 0);
      } catch {
        localStorage.removeItem("mockUser");
      }
    }
  }, []);

  const signIn = async (provider: string, formData?: FormData) => {
    setIsLoading(true);

    if (provider === "anonymous") {
      const guestUser = { name: "Guest User", email: "guest@example.com" };
      localStorage.setItem("mockUser", JSON.stringify(guestUser));
      setUser(guestUser);
      setIsAuthenticated(true);
      setIsLoading(false);
      return guestUser;
    }

    if (provider === "email-otp" && formData) {
      const email = String(formData.get("email") || "");
      const mockUser = { name: email.split("@")[0] || "User", email };
      localStorage.setItem("mockUser", JSON.stringify(mockUser));
      setUser(mockUser);
      setIsAuthenticated(true);
      setIsLoading(false);
      return mockUser;
    }

    setIsLoading(false);
    throw new Error("Invalid sign-in method");
  };

  const signOut = () => {
    localStorage.removeItem("mockUser");
    setUser(null);
    setIsAuthenticated(false);
  };

  return { user, isAuthenticated, isLoading, signIn, signOut };
}
