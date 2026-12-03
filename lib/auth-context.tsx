"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { apiRequest, getAuthToken, setAuthTokens } from "@/services/api-client";
import { UserProfile, UserRole } from "@/lib/types/user";

interface AuthContextType {
  user: UserProfile | null;
  profile: UserProfile | null;
  role: UserRole | null;
  isAdmin: boolean;
  isStaff: boolean;
  canManage: boolean;
  isReader: boolean;
  isLoading: boolean;
  login: (
    email: string,
    pass: string,
    portal?: "admin" | "oxucu"
  ) => Promise<{ success: boolean; error?: string; role?: UserRole }>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateCategory: (newCategory: "Tələbə" | "Müəllim") => Promise<{ success: boolean; error?: string }>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  role: null,
  isAdmin: false,
  isStaff: false,
  canManage: false,
  isReader: false,
  isLoading: true,
  login: async () => ({ success: false }),
  logout: async () => {},
  refreshProfile: async () => {},
  updateCategory: async () => ({ success: false }),
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    try {
      const data = await apiRequest<{
        authenticated: boolean;
        actorType: string;
        csrfToken?: string;
        user: UserProfile;
      }>("/auth/me?portal=admin", { portal: "admin" });

      if (data?.authenticated && data.user && data.actorType === "user") {
        setUser(data.user);
        setProfile(data.user);
        setRole(data.user.role);
        if (data.csrfToken) {
          const existingToken = getAuthToken("admin");
          if (existingToken) {
            setAuthTokens("admin", existingToken, data.csrfToken);
          }
        }
      } else {
        setUser(null);
        setProfile(null);
        setRole(null);
      }
    } catch {
      setUser(null);
      setProfile(null);
      setRole(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = async (
    email: string,
    pass: string,
    portal: "admin" | "oxucu" = "admin"
  ): Promise<{ success: boolean; error?: string; role?: UserRole }> => {
    try {
      const data = await apiRequest<{
        token: string;
        csrfToken: string;
        user: UserProfile;
      }>("/auth/login", {
        method: "POST",
        portal: portal === "oxucu" ? "reader" : "admin",
        body: {
          email: email.trim(),
          password: pass,
          portal,
        },
      });

      if (data?.token && data?.user) {
        setAuthTokens("admin", data.token, data.csrfToken || null);
        setUser(data.user);
        setProfile(data.user);
        setRole(data.user.role);
        return {
          success: true,
          role: data.user.role,
        };
      }

      return { success: false, error: "Giriş məlumatları təsdiqlənmədi." };
    } catch (err: any) {
      return {
        success: false,
        error: err?.message || "E-poçt və ya şifrə yanlışdır.",
      };
    }
  };

  const logout = async () => {
    try {
      await apiRequest("/auth/logout", { method: "POST", portal: "admin" }).catch(() => null);
    } finally {
      setAuthTokens("admin", null, null);
      setUser(null);
      setProfile(null);
      setRole(null);
      if (typeof window !== "undefined") {
        window.location.href = "/admin";
      }
    }
  };

  const updateCategory = async (
    newCategory: "Tələbə" | "Müəllim"
  ): Promise<{ success: boolean; error?: string }> => {
    setProfile((prev) => (prev ? { ...prev, category: newCategory } : null));
    return { success: true };
  };

  const isStaff = role === "admin" || role === "librarian" || role === "readonly";
  const isAdmin = role === "admin";
  const canManage = role === "admin" || role === "librarian";

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        role,
        isAdmin,
        isStaff,
        canManage,
        isReader: !isStaff && (role === "oxucu" || role === "reader"),
        isLoading,
        login,
        logout,
        refreshProfile,
        updateCategory,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
