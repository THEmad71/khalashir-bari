
"use client";

import {
  useEffect,
  useState,
  type FormEvent,
} from "react";

import {
  createVolunteer,
  getVolunteers,
  updateVolunteerStatus,
} from "@/lib/api/volunteers";

import { ApiError } from "@/lib/api/client";
import { useAuth } from "@/components/auth/auth-context";
import type { User } from "@/types/auth";

const inputClass =
  "min-h-12 w-full rounded-xl border border-border bg-background px-4 py-3 outline-none focus:border-primary disabled:opacity-50";


export default function VolunteersPage() {
  const auth = useAuth();

  const user = (
    "user" in auth ? auth.user : auth
  ) as User;

  if (user.role !== "admin") {
    return (
      <div className="p-8">
        <h1 className="text-xl font-bold">
          Access Denied
        </h1>

        <p className="mt-2 text-muted-foreground">
          Only administrators can manage volunteers.
        </p>
      </div>
    );
  }

  return <VolunteerManagement />;
}


function VolunteerManagement() {
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [volunteers, setVolunteers] = useState<User[]>([]);

  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");


  // =========================================
  // LOAD VOLUNTEERS
  // =========================================

  async function loadVolunteers() {
    setLoading(true);
    setError("");

    try {
      const data = await getVolunteers();
      setVolunteers(data);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load volunteers."
      );
    } finally {
      setLoading(false);
    }
  }


  // =========================================
  // INITIAL VOLUNTEER LOAD
  // =========================================

  useEffect(() => {
    let cancelled = false;

    getVolunteers()
      .then((data) => {
        if (!cancelled) {
          setVolunteers(data);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : "Unable to load volunteers."
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);


  // =========================================
  // CREATE VOLUNTEER
  // =========================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (password.length < 8) {
      setError(
        "Password must contain at least 8 characters."
      );
      return;
    }

    setSaving(true);

    try {
      const volunteer = await createVolunteer({
        full_name: fullName.trim(),
        username: username.trim().toLowerCase(),
        password,
      });

      setFullName("");
      setUsername("");
      setPassword("");

      setSuccess(
        `${volunteer.full_name} created successfully.`
      );

      await loadVolunteers();

    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to create volunteer."
      );
    } finally {
      setSaving(false);
    }
  }


  // =========================================
  // ACTIVATE / DEACTIVATE
  // =========================================

  async function handleStatusChange(
    volunteer: User
  ) {
    setError("");
    setSuccess("");

    const nextStatus = !volunteer.is_active;

    const confirmed = window.confirm(
      `Are you sure you want to ${
        nextStatus ? "activate" : "deactivate"
      } ${volunteer.full_name}?`
    );

    if (!confirmed) return;

    setUpdatingId(volunteer.id);

    try {
      const updated = await updateVolunteerStatus(
        volunteer.id,
        nextStatus
      );

      setVolunteers((previous) =>
        previous.map((item) =>
          item.id === updated.id ? updated : item
        )
      );

      setSuccess(
        `${updated.full_name} ${
          updated.is_active
            ? "activated"
            : "deactivated"
        } successfully.`
      );

    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to update volunteer status."
      );
    } finally {
      setUpdatingId(null);
    }
  }


  // =========================================
  // SUMMARY COUNTS
  // =========================================

  const activeCount = volunteers.filter(
    (volunteer) => volunteer.is_active
  ).length;

  const inactiveCount =
    volunteers.length - activeCount;


  // =========================================
  // PAGE UI
  // =========================================

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">

      {/* Page Header */}

      <header>
        <p className="mb-2 text-sm font-semibold text-primary">
          User Management
        </p>

        <h1 className="text-3xl font-bold">
          Volunteers
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Add and manage your organization volunteers.
        </p>
      </header>


      {/* Alerts */}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800"
        >
          {success}
        </div>
      )}


      {/* Summary Cards */}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">

        <div className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-sm text-muted-foreground">
            Total Volunteers
          </p>

          <p className="mt-2 text-3xl font-bold">
            {volunteers.length}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-sm text-muted-foreground">
            Active
          </p>

          <p className="mt-2 text-3xl font-bold text-green-700">
            {activeCount}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-sm text-muted-foreground">
            Inactive
          </p>

          <p className="mt-2 text-3xl font-bold text-slate-500">
            {inactiveCount}
          </p>
        </div>

      </section>


      {/* Add Volunteer */}

      <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">

        <h2 className="mb-5 text-xl font-bold">
          Add New Volunteer
        </h2>

        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 gap-5 sm:grid-cols-2"
        >

          <div>
            <label
              htmlFor="fullName"
              className="mb-2 block text-sm font-semibold"
            >
              Full Name
            </label>

            <input
              id="fullName"
              type="text"
              value={fullName}
              onChange={(event) =>
                setFullName(event.target.value)
              }
              placeholder="Enter volunteer name"
              minLength={2}
              maxLength={150}
              required
              disabled={saving}
              className={inputClass}
            />
          </div>


          <div>
            <label
              htmlFor="username"
              className="mb-2 block text-sm font-semibold"
            >
              Username
            </label>

            <input
              id="username"
              type="text"
              value={username}
              onChange={(event) =>
                setUsername(event.target.value)
              }
              placeholder="Enter username"
              minLength={3}
              maxLength={50}
              required
              disabled={saving}
              autoComplete="off"
              className={inputClass}
            />

            <p className="mt-1 text-xs text-muted-foreground">
              Username will be saved in lowercase.
            </p>
          </div>


          <div className="sm:col-span-2">
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-semibold"
            >
              Temporary Password
            </label>

            <input
              id="password"
              type="password"
              value={password}
              onChange={(event) =>
                setPassword(event.target.value)
              }
              placeholder="Minimum 8 characters"
              minLength={8}
              maxLength={128}
              required
              disabled={saving}
              autoComplete="new-password"
              className={inputClass}
            />
          </div>


          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="min-h-12 w-full rounded-xl bg-primary px-5 py-3 font-semibold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              {saving
                ? "Creating Account..."
                : "Create Volunteer"}
            </button>
          </div>

        </form>
      </section>


      {/* Volunteer List */}

      <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5 sm:p-6">

          <div>
            <h2 className="text-xl font-bold">
              Volunteer List
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Manage registered volunteers.
            </p>
          </div>

          <button
            type="button"
            onClick={loadVolunteers}
            disabled={loading}
            className="rounded-xl border border-border px-4 py-2 text-sm font-semibold transition hover:bg-background disabled:opacity-50"
          >
            {loading ? "Loading..." : "Refresh"}
          </button>

        </div>


        {loading ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            Loading volunteers...
          </div>

        ) : volunteers.length === 0 ? (
          <div className="p-10 text-center">

            <p className="font-semibold">
              No volunteers found.
            </p>

            <p className="mt-2 text-sm text-muted-foreground">
              Create your first volunteer using the form above.
            </p>

          </div>

        ) : (

          <div className="divide-y divide-border">

            {volunteers.map((volunteer) => (

              <div
                key={volunteer.id}
                className="flex flex-wrap items-center justify-between gap-4 p-5 transition hover:bg-background/50 sm:px-6"
              >

                <div className="flex min-w-0 items-center gap-3">

                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-soft font-bold text-primary">
                    {volunteer.full_name
                      .charAt(0)
                      .toUpperCase()}
                  </div>

                  <div className="min-w-0">

                    <p className="truncate font-semibold">
                      {volunteer.full_name}
                    </p>

                    <p className="mt-1 text-xs text-muted-foreground">
                      @{volunteer.username}
                    </p>

                  </div>

                </div>


                <div className="flex items-center gap-3">

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      volunteer.is_active
                        ? "bg-green-50 text-green-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {volunteer.is_active
                      ? "Active"
                      : "Inactive"}
                  </span>


                  <button
                    type="button"
                    onClick={() =>
                      handleStatusChange(volunteer)
                    }
                    disabled={updatingId !== null}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                      volunteer.is_active
                        ? "border-red-200 text-red-600 hover:bg-red-50"
                        : "border-green-200 text-green-700 hover:bg-green-50"
                    }`}
                  >
                    {updatingId === volunteer.id
                      ? "Updating..."
                      : volunteer.is_active
                        ? "Deactivate"
                        : "Activate"}
                  </button>

                </div>

              </div>

            ))}

          </div>

        )}

      </section>

    </main>
  );
}
