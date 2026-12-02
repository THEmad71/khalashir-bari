
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { login } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";

export default function LoginPage() {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (loading) return;

    setError("");
    setSuccess("");

    if (!username.trim() || !password) {
      setError(
        "Please enter your username and password.",
      );
      return;
    }

    setLoading(true);

    try {
      const user = await login({
        username: username.trim(),
        password,
      });

      // Clear sensitive form data
      setPassword("");
      setShowPassword(false);

      // Display successful authentication message
      setSuccess(`Welcome, ${user.full_name}!`);

      // Navigate to the protected dashboard
      router.replace("/dashboard");

    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          setError("Invalid username or password.");
        } else if (err.status === 403) {
          setError(
            "Security verification failed. Please try again.",
          );
        } else if (err.status === 0) {
          setError(
            "Unable to connect to the server. Please try again.",
          );
        } else if (err.status === 422) {
          setError(
            "Please enter a valid username and password.",
          );
        } else {
          setError(err.message);
        }
      } else {
        setError(
          "Something went wrong. Please try again.",
        );
      }

      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">

      <div className="w-full max-w-md">

        {/* Organization Branding */}

        <div className="mb-8 text-center">

          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-2xl bg-primary text-3xl font-bold text-white shadow-lg">
            KB
          </div>

          <h1 className="font-bengali text-2xl font-bold text-primary-deep">
            খালাছির বাড়ি উন্নয়নমূলক সংগঠন
          </h1>

          <p className="mt-2 text-sm font-medium text-muted-foreground">
            Khalashir Bari Development Organization
          </p>

          <p className="mt-3 text-sm text-muted-foreground">
            Transparent Service, Sustainable Development
          </p>

        </div>

        {/* Login Card */}

        <div className="rounded-2xl border border-border bg-surface p-7 shadow-xl sm:p-9">

          <div className="mb-7">

            <h2 className="text-2xl font-bold text-foreground">
              Administrator Login
            </h2>

            <p className="mt-2 text-sm text-muted-foreground">
              Sign in to access your organization dashboard.
            </p>

          </div>

          <form
            onSubmit={handleSubmit}
            className="space-y-5"
            aria-busy={loading}
          >

            {/* Username */}

            <div>

              <label
                htmlFor="username"
                className="mb-2 block text-sm font-semibold text-foreground"
              >
                Username
              </label>

              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                value={username}
                onChange={(event) =>
                  setUsername(event.target.value)
                }
                placeholder="Enter your username"
                minLength={3}
                maxLength={50}
                disabled={loading}
                required
                className="min-h-12 w-full rounded-lg border border-border bg-background px-4 py-3 text-base outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
              />

            </div>

            {/* Password */}

            <div>

              <label
                htmlFor="password"
                className="mb-2 block text-sm font-semibold text-foreground"
              >
                Password
              </label>

              <div className="relative">

                <input
                  id="password"
                  name="password"
                  type={
                    showPassword ? "text" : "password"
                  }
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) =>
                    setPassword(event.target.value)
                  }
                  placeholder="Enter your password"
                  maxLength={128}
                  disabled={loading}
                  required
                  className="min-h-12 w-full rounded-lg border border-border bg-background px-4 py-3 pr-20 text-base outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword((value) => !value)
                  }
                  aria-label={
                    showPassword
                      ? "Hide password"
                      : "Show password"
                  }
                  aria-pressed={showPassword}
                  disabled={loading}
                  className="absolute right-1 top-1/2 flex min-h-11 min-w-12 -translate-y-1/2 items-center justify-center rounded-md text-xs font-semibold text-primary hover:text-primary-hover disabled:opacity-60"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>

              </div>

            </div>

            {/* Error Message */}

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            {/* Success Message */}

            {success && (
              <div
                role="status"
                className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800"
              >
                {success}
              </div>
            )}

            {/* Submit Button */}

            <button
              type="submit"
              disabled={loading}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading && (
                <span
                  aria-hidden="true"
                  className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
                />
              )}

              {loading ? "Signing in..." : "Sign In"}
            </button>

          </form>

        </div>

        {/* Footer */}

        <p className="mt-7 text-center text-xs text-muted-foreground">
          © 2026 Khalashir Bari Development Organization.
          All rights reserved.
        </p>

        <p className="mt-2 text-center text-xs text-muted-foreground">
          Secure Administrative Portal
        </p>

      </div>

    </main>
  );
}
