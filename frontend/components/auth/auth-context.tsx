
"use client";

import {
  createContext,
  useContext,
  type ReactNode,
} from "react";

import type { User } from "@/types/auth";

const AuthContext = createContext<User | null>(null);

interface AuthProviderProps {
  user: User;
  children: ReactNode;
}

export function AuthProvider({
  user,
  children,
}: AuthProviderProps) {
  return (
    <AuthContext.Provider value={user}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): User {
  const user = useContext(AuthContext);

  if (!user) {
    throw new Error(
      "useAuth must be used inside AuthProvider.",
    );
  }

  return user;
}
