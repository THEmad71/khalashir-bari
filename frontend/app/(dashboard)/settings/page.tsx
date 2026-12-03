
"use client";

import {
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";

import {
  getOrganizationSettings,
  updateOrganizationSettings,
  type OrganizationSettings,
  type OrganizationSettingsUpdate,

  // Password change temporarily disabled.
  // changePassword,
  // type ChangePasswordRequest,
} from "@/lib/api/settings";

import { ApiError } from "@/lib/api/client";
import { useAuth } from "@/components/auth/auth-context";
import DashboardHeader from "@/components/layout/dashboard-header";


// =========================================
// STYLES
// =========================================

const inputClass =
  "min-h-12 w-full min-w-0 rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none transition focus:border-primary";

const buttonClass =
  "min-h-12 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50";


// =========================================
// TECHNICAL SUPPORT INFORMATION
// =========================================

const TECHNICAL_SUPPORT = {
  name: "Amad Uddin Osama",
  designation: "System Administrator & Technical Support",
  phone: "01994423188",
  whatsapp: "https://wa.me/8801994423188",
};


// =========================================
// PASSWORD CHANGE — RESERVED FOR FUTURE
// =========================================

/*
const EMPTY_PASSWORD: ChangePasswordRequest = {
  current_password: "",
  new_password: "",
  confirm_password: "",
};
*/


// =========================================
// HELPER FUNCTIONS
// =========================================

function getErrorMessage(error: unknown): string {
  return error instanceof ApiError
    ? error.message
    : "Something went wrong. Please try again.";
}


function formatDate(value: string): string {
  return new Date(value).toLocaleString("en-GB", {
    timeZone: "Asia/Dhaka",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}


function normalize(value: string | null) {
  return value?.trim() || null;
}


function createFormData(
  settings: OrganizationSettings,
): OrganizationSettingsUpdate {
  return {
    name_bn: settings.name_bn,
    name_en: settings.name_en,
    about_bn: settings.about_bn,
    address: settings.address,
    contact_phone: settings.contact_phone,
    contact_email: settings.contact_email,
    facebook_url: settings.facebook_url,
    donation_instructions:
      settings.donation_instructions,
  };
}


// =========================================
// REUSABLE SETTINGS SECTION
// =========================================

function SettingsSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">

      <div className="border-b border-border px-5 py-5 sm:px-6">

        <h2 className="text-lg font-bold">
          {title}
        </h2>

        <p className="mt-1 text-sm text-muted-foreground">
          {description}
        </p>

      </div>

      <div className="p-5 sm:p-6">
        {children}
      </div>

    </section>
  );
}


// =========================================
// REUSABLE FIELD
// =========================================

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">

      <label
        htmlFor={htmlFor}
        className="mb-2 block text-sm font-semibold"
      >
        {label}
      </label>

      {children}

    </div>
  );
}


// =========================================
// TECHNICAL SUPPORT COMPONENT
// =========================================

function AccountSecuritySupport() {
  return (
    <SettingsSection
      title="Account Security"
      description="অ্যাকাউন্ট সুরক্ষা ও কারিগরি সহায়তা"
    >

      <div className="space-y-5">

        {/* Security notice */}

        <div className="flex items-start gap-4 rounded-2xl border border-green-100 bg-green-50/70 p-4 sm:p-5">

          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-green-100 text-primary">

            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-6 w-6"
              aria-hidden="true"
            >
              <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11" />
              <path d="m9 12 2 2 4-4" />
            </svg>

          </div>

          <div className="min-w-0">

            <h3 className="font-bold text-green-900">
              আপনার অ্যাকাউন্টের নিরাপত্তা
            </h3>

            <p className="mt-2 text-sm leading-7 text-green-800">
              অ্যাকাউন্টের নিরাপত্তা নিশ্চিত করতে
              পাসওয়ার্ড পরিবর্তনের দায়িত্ব সিস্টেম
              পরিচালকের কাছে সংরক্ষিত রয়েছে।
            </p>

          </div>

        </div>


        {/* Contact instructions */}

        <p className="text-sm leading-7 text-muted-foreground">
          পাসওয়ার্ড পরিবর্তন, লগইন সমস্যা অথবা
          অ্যাকাউন্ট সংক্রান্ত যেকোনো কারিগরি সহায়তার
          জন্য নিচের ব্যক্তির সঙ্গে যোগাযোগ করুন।
        </p>


        {/* Technical support card */}

        <div className="overflow-hidden rounded-2xl border border-border bg-white">

          <div className="h-1.5 bg-primary" />

          <div className="space-y-5 p-5 sm:p-6">

            {/* Support person */}

            <div className="flex items-center gap-4">

              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-green-50 text-xl font-bold text-primary">

                AO

              </div>

              <div className="min-w-0">

                <h3 className="break-words text-lg font-bold">
                  {TECHNICAL_SUPPORT.name}
                </h3>

                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  {TECHNICAL_SUPPORT.designation}
                </p>

              </div>

            </div>


            {/* WhatsApp information */}

            <div className="flex items-center gap-3 rounded-xl bg-background p-4">

              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-6 w-6 shrink-0 text-primary"
                aria-hidden="true"
              >
                <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z" />
              </svg>

              <div>

                <p className="text-xs text-muted-foreground">
                  WhatsApp Support
                </p>

                <p className="mt-1 text-lg font-bold tabular-nums">
                  {TECHNICAL_SUPPORT.phone}
                </p>

              </div>

            </div>


            {/* WhatsApp contact button */}

            <a
              href={
                TECHNICAL_SUPPORT.whatsapp +
                "?text=" +
                encodeURIComponent(
                  "আসসালামু আলাইকুম। আমার অ্যাকাউন্ট সংক্রান্ত সহায়তা প্রয়োজন।",
                )
              }
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-12 w-full items-center justify-center gap-3 rounded-xl bg-[#006b3c] px-5 py-3 font-semibold text-white transition hover:bg-[#005830]"
            >

              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5 shrink-0"
                aria-hidden="true"
              >
                <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z" />
              </svg>

              WhatsApp-এ যোগাযোগ করুন

            </a>

          </div>

        </div>


        {/* Security reminder */}

        <div className="flex items-start gap-3 text-muted-foreground">

          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="mt-0.5 h-4 w-4 shrink-0"
            aria-hidden="true"
          >
            <rect
              x="3"
              y="11"
              width="18"
              height="11"
              rx="2"
            />

            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>

          <p className="text-xs leading-6">
            নিরাপত্তার স্বার্থে কারও সঙ্গে আপনার বর্তমান
            পাসওয়ার্ড, PIN অথবা OTP শেয়ার করবেন না।
          </p>

        </div>

      </div>

    </SettingsSection>
  );
}


// =========================================
// ADMIN ACCESS
// =========================================

export default function SettingsPage() {
  const user = useAuth();

  if (user.role !== "admin") {
    return (
      <div className="p-8">

        <h1 className="text-xl font-bold">
          Access Denied
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Only administrators can manage organization settings.
        </p>

      </div>
    );
  }

  return <SettingsManagement />;
}


// =========================================
// SETTINGS MANAGEMENT
// =========================================

function SettingsManagement() {

  const [settings, setSettings] =
    useState<OrganizationSettings | null>(null);

  const [form, setForm] =
    useState<OrganizationSettingsUpdate | null>(null);

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [loadError, setLoadError] = useState("");

  const [saveError, setSaveError] = useState("");

  const [saveSuccess, setSaveSuccess] = useState("");


  // =========================================
  // PASSWORD STATE — RESERVED FOR FUTURE
  // =========================================

  /*
  const [password, setPassword] =
    useState<ChangePasswordRequest>(EMPTY_PASSWORD);

  const [changingPassword, setChangingPassword] =
    useState(false);

  const [passwordError, setPasswordError] =
    useState("");

  const [showPasswords, setShowPasswords] =
    useState(false);
  */

  // Password change temporarily disabled.
  const changingPassword = false;


  // =========================================
  // LOAD SETTINGS
  // =========================================

  useEffect(() => {
    let cancelled = false;

    getOrganizationSettings()

      .then((data) => {

        if (!cancelled) {

          setSettings(data);

          setForm(createFormData(data));

        }

      })

      .catch((error: unknown) => {

        if (!cancelled) {

          setLoadError(
            getErrorMessage(error),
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
  // UPDATE FORM FIELD
  // =========================================

  function updateField<
    K extends keyof OrganizationSettingsUpdate
  >(
    key: K,
    value: OrganizationSettingsUpdate[K],
  ) {
    setForm((previous) =>
      previous
        ? {
            ...previous,
            [key]: value,
          }
        : previous,
    );

    setSaveSuccess("");
  }


  // =========================================
  // SAVE ORGANIZATION INFORMATION
  // =========================================

  async function handleSave(
    event: FormEvent<HTMLFormElement>,
  ) {

    event.preventDefault();

    if (!form || saving || changingPassword) {
      return;
    }

    setSaveError("");
    setSaveSuccess("");

    if (
      form.name_bn.trim().length < 3 ||
      form.name_en.trim().length < 3
    ) {

      setSaveError(
        "Organization names must contain at least 3 characters.",
      );

      return;

    }

    const payload: OrganizationSettingsUpdate = {
      name_bn: form.name_bn.trim(),

      name_en: form.name_en.trim(),

      about_bn: normalize(form.about_bn),

      address: normalize(form.address),

      contact_phone: normalize(
        form.contact_phone,
      ),

      contact_email: normalize(
        form.contact_email,
      ),

      facebook_url: normalize(
        form.facebook_url,
      ),

      donation_instructions: normalize(
        form.donation_instructions,
      ),
    };

    setSaving(true);

    try {

      const updated =
        await updateOrganizationSettings(payload);

      setSettings(updated);

      setForm(createFormData(updated));

      setSaveSuccess(
        "Organization settings saved successfully.",
      );

    } catch (error) {

      setSaveError(
        getErrorMessage(error),
      );

    } finally {

      setSaving(false);

    }
  }


  // =========================================
  // RESET FORM
  // =========================================

  function resetForm() {

    if (!settings) return;

    setForm(
      createFormData(settings),
    );

    setSaveError("");

    setSaveSuccess("");

  }


  // =========================================
  // CHANGE PASSWORD — RESERVED FOR FUTURE
  // =========================================

  /*
  async function handleChangePassword(
    event: FormEvent<HTMLFormElement>,
  ) {

    event.preventDefault();

    if (changingPassword || saving) return;

    setPasswordError("");

    if (!password.current_password) {

      setPasswordError(
        "Enter your current password.",
      );

      return;
    }

    if (
      password.new_password.length < 12 ||
      !password.new_password.trim()
    ) {

      setPasswordError(
        "New password must contain at least 12 characters.",
      );

      return;
    }

    if (
      password.new_password !==
      password.confirm_password
    ) {

      setPasswordError(
        "New passwords do not match.",
      );

      return;
    }

    if (
      password.current_password ===
      password.new_password
    ) {

      setPasswordError(
        "New password must be different from the current password.",
      );

      return;
    }

    const confirmed = window.confirm(
      "Changing your password will sign you out of all active sessions. Continue?",
    );

    if (!confirmed) return;

    setChangingPassword(true);

    try {

      await changePassword(password);

      setPassword(EMPTY_PASSWORD);

      window.location.replace("/login");

    } catch (error) {

      setPasswordError(
        getErrorMessage(error),
      );

      setChangingPassword(false);

    }
  }
  */


  // =========================================
  // PAGE UI
  // =========================================

  return (
    <div className="min-h-screen bg-background">

      <DashboardHeader />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">


        {/* Page heading */}

        <header>

          <p className="text-sm font-semibold text-primary">
            Organization Management
          </p>

          <h1 className="mt-2 text-3xl font-bold">
            Settings
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Manage organization information and account security.
          </p>

        </header>


        {/* Public information notice */}

        <div className="rounded-xl border border-green-200 bg-green-50 p-4">

          <p className="text-sm font-semibold text-green-800">
            Public Organization Information
          </p>

          <p className="mt-1 text-sm leading-6 text-green-700">
            Saved organization details will be available
            through the public website. Do not enter
            passwords, PINs, OTPs or other private information.
          </p>

        </div>


        {/* Loading state */}

        {loading && (

          <div className="rounded-2xl border border-border bg-white p-10 text-center text-sm text-muted-foreground">

            Loading organization settings...

          </div>

        )}


        {/* Load error */}

        {loadError && (

          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >

            {loadError}

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-3 block font-semibold underline"
            >

              Try Again

            </button>

          </div>

        )}


        {/* Organization settings form */}

        {form && !loading && !loadError && (

          <form
            onSubmit={handleSave}
            className="space-y-6"
          >


            {/* Organization profile */}

            <SettingsSection
              title="Organization Profile"
              description="Basic information about the organization."
            >

              <div className="grid grid-cols-1 gap-5">


                <Field
                  label="Organization Name (Bangla)"
                  htmlFor="name-bn"
                >

                  <input
                    id="name-bn"
                    type="text"
                    required
                    minLength={3}
                    maxLength={150}
                    value={form.name_bn}
                    onChange={(event) =>
                      updateField(
                        "name_bn",
                        event.target.value,
                      )
                    }
                    className={inputClass}
                  />

                </Field>


                <Field
                  label="Organization Name (English)"
                  htmlFor="name-en"
                >

                  <input
                    id="name-en"
                    type="text"
                    required
                    minLength={3}
                    maxLength={150}
                    value={form.name_en}
                    onChange={(event) =>
                      updateField(
                        "name_en",
                        event.target.value,
                      )
                    }
                    className={inputClass}
                  />

                </Field>


                <Field
                  label="About Organization"
                  htmlFor="about-bn"
                >

                  <textarea
                    id="about-bn"
                    rows={5}
                    maxLength={5000}
                    value={form.about_bn ?? ""}
                    onChange={(event) =>
                      updateField(
                        "about_bn",
                        event.target.value,
                      )
                    }
                    placeholder="সংগঠন সম্পর্কে বিস্তারিত লিখুন..."
                    className={inputClass}
                  />

                  <p className="mt-1 text-right text-xs text-muted-foreground">
                    {(form.about_bn ?? "").length}/5000
                  </p>

                </Field>


                <Field
                  label="Organization Address"
                  htmlFor="address"
                >

                  <textarea
                    id="address"
                    rows={3}
                    maxLength={500}
                    value={form.address ?? ""}
                    onChange={(event) =>
                      updateField(
                        "address",
                        event.target.value,
                      )
                    }
                    placeholder="Enter organization address"
                    className={inputClass}
                  />

                </Field>

              </div>

            </SettingsSection>


            {/* Contact information */}

            <SettingsSection
              title="Contact Information"
              description="Public contact and social media details."
            >

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">


                <Field
                  label="Contact Number"
                  htmlFor="contact-phone"
                >

                  <input
                    id="contact-phone"
                    type="tel"
                    maxLength={30}
                    value={form.contact_phone ?? ""}
                    onChange={(event) =>
                      updateField(
                        "contact_phone",
                        event.target.value,
                      )
                    }
                    placeholder="01XXXXXXXXX"
                    className={inputClass}
                  />

                </Field>


                <Field
                  label="Contact Email"
                  htmlFor="contact-email"
                >

                  <input
                    id="contact-email"
                    type="email"
                    maxLength={254}
                    value={form.contact_email ?? ""}
                    onChange={(event) =>
                      updateField(
                        "contact_email",
                        event.target.value,
                      )
                    }
                    placeholder="organization@example.com"
                    className={inputClass}
                  />

                </Field>


                <div className="sm:col-span-2">

                  <Field
                    label="Facebook Page URL"
                    htmlFor="facebook-url"
                  >

                    <input
                      id="facebook-url"
                      type="url"
                      maxLength={500}
                      value={form.facebook_url ?? ""}
                      onChange={(event) =>
                        updateField(
                          "facebook_url",
                          event.target.value,
                        )
                      }
                      placeholder="https://www.facebook.com/..."
                      className={inputClass}
                    />

                  </Field>

                </div>

              </div>

            </SettingsSection>


            {/* Donation information */}

            <SettingsSection
              title="Donation Information"
              description="Instructions for people who want to donate."
            >

              <Field
                label="Donation Instructions"
                htmlFor="donation-instructions"
              >

                <textarea
                  id="donation-instructions"
                  rows={6}
                  maxLength={3000}
                  value={
                    form.donation_instructions ?? ""
                  }
                  onChange={(event) =>
                    updateField(
                      "donation_instructions",
                      event.target.value,
                    )
                  }
                  placeholder="অনুদান দেওয়ার নিয়ম, যোগাযোগ ও অনুমোদিত পেমেন্টের তথ্য লিখুন..."
                  className={inputClass}
                />

                <p className="mt-2 text-xs leading-5 text-muted-foreground">
                  Only publish verified organization payment
                  information. Never include PINs or
                  confidential credentials.
                </p>

              </Field>

            </SettingsSection>


            {/* Save error */}

            {saveError && (

              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              >

                {saveError}

              </div>

            )}


            {/* Save success */}

            {saveSuccess && (

              <div
                role="status"
                className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700"
              >

                {saveSuccess}

              </div>

            )}


            {/* Save controls */}

            <div className="rounded-2xl border border-border bg-white p-5 shadow-sm">

              <div className="flex flex-wrap gap-3">

                <button
                  type="submit"
                  disabled={saving || changingPassword}
                  className={`${buttonClass} w-full sm:w-auto`}
                >

                  {saving
                    ? "Saving Settings..."
                    : "Save Settings"}

                </button>


                <button
                  type="button"
                  onClick={resetForm}
                  disabled={saving || changingPassword}
                  className="min-h-12 w-full rounded-xl border border-border px-6 py-3 text-sm font-semibold disabled:opacity-50 sm:w-auto"
                >

                  Reset Changes

                </button>

              </div>


              {settings && (

                <p className="mt-4 text-xs text-muted-foreground">

                  Last updated:{" "}

                  {formatDate(settings.updated_at)}

                </p>

              )}

            </div>

          </form>

        )}


        {/* =========================================
            PASSWORD CHANGE UI
            RESERVED FOR FUTURE USE
        ========================================== */}

        {/*
        <SettingsSection
          title="Account Security"
          description="Change your administrator account password."
        >

          <form
            onSubmit={handleChangePassword}
            className="space-y-5"
          >

            <Field
              label="Current Password"
              htmlFor="current-password"
            >

              <input
                id="current-password"
                type={
                  showPasswords
                    ? "text"
                    : "password"
                }
                autoComplete="current-password"
                required
                maxLength={128}
                value={password.current_password}
                onChange={(event) =>
                  setPassword((previous) => ({
                    ...previous,
                    current_password:
                      event.target.value,
                  }))
                }
                className={inputClass}
              />

            </Field>


            <Field
              label="New Password"
              htmlFor="new-password"
            >

              <input
                id="new-password"
                type={
                  showPasswords
                    ? "text"
                    : "password"
                }
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={128}
                value={password.new_password}
                onChange={(event) =>
                  setPassword((previous) => ({
                    ...previous,
                    new_password:
                      event.target.value,
                  }))
                }
                className={inputClass}
              />

              <p className="mt-2 text-xs text-muted-foreground">
                Use at least 12 characters.
              </p>

            </Field>


            <Field
              label="Confirm New Password"
              htmlFor="confirm-password"
            >

              <input
                id="confirm-password"
                type={
                  showPasswords
                    ? "text"
                    : "password"
                }
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={128}
                value={password.confirm_password}
                onChange={(event) =>
                  setPassword((previous) => ({
                    ...previous,
                    confirm_password:
                      event.target.value,
                  }))
                }
                className={inputClass}
              />

            </Field>


            <label className="flex min-h-11 items-center gap-3">

              <input
                type="checkbox"
                checked={showPasswords}
                onChange={(event) =>
                  setShowPasswords(
                    event.target.checked,
                  )
                }
                className="h-5 w-5 accent-primary"
              />

              <span className="text-sm font-medium">
                Show passwords
              </span>

            </label>


            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-800">

              Changing your password will revoke all
              existing login sessions. You must log in
              again with your new password.

            </div>


            {passwordError && (

              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              >

                {passwordError}

              </div>

            )}


            <button
              type="submit"
              disabled={changingPassword || saving}
              className={`${buttonClass} w-full sm:w-auto`}
            >

              {changingPassword
                ? "Changing Password..."
                : "Change Password"}

            </button>

          </form>

        </SettingsSection>
        */}


        {/* =========================================
            ACTIVE ACCOUNT SECURITY SUPPORT
        ========================================== */}

        <AccountSecuritySupport />

      </main>

    </div>
  );
}
