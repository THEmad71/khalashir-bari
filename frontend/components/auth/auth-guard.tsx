
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { getCurrentUser } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";

import { AuthProvider } from "@/components/auth/auth-context";

import type { User } from "@/types/auth";

interface AuthGuardProps {
  children: React.ReactNode;
}

export default function AuthGuard({
  children,
}: AuthGuardProps) {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let cancelled = false;

    getCurrentUser()
      .then((currentUser) => {
        if (!cancelled) {
          setUser(currentUser);
          setError("");
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;

        if (
          err instanceof ApiError &&
          err.status === 401
        ) {
          router.replace("/login");
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Unable to verify your session.",
        );

        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [router, retry]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />

          <p className="text-sm text-muted-foreground">
            Verifying your session...
          </p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="w-full max-w-md rounded-xl border border-border bg-surface p-8 text-center shadow-lg">

          <h2 className="text-xl font-bold text-foreground">
            Session Verification Failed
          </h2>

          <p className="mt-3 text-sm text-muted-foreground">
            {error}
          </p>

          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setRetry((value) => value + 1);
            }}
            className="mt-6 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            Try Again
          </button>

        </div>
      </main>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <AuthProvider user={user}>
      {children}
    </AuthProvider>
  );
}
