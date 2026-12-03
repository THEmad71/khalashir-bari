
"use client";

import Link from "next/link";

import {
  useOrganization,
} from "@/components/public/organization-context";

export default function AboutPage() {
  const {
    organization,
    loading,
    error,
    refresh,
  } = useOrganization();

  return (
    <main>

      <section className="bg-primary-deep text-white">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">

          <p className="text-sm font-semibold text-green-100">
            আমাদের পরিচিতি
          </p>

          <h1 className="mt-3 text-3xl font-bold sm:text-5xl">
            আমাদের সম্পর্কে
          </h1>

          <p className="mt-4 leading-8 text-green-100/90">
            মানবতার সেবায়, স্বচ্ছতার অঙ্গীকারে।
          </p>

        </div>
      </section>

      <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">

        {loading ? (

          <p
            role="status"
            className="rounded-2xl border border-border bg-white p-10 text-center text-muted-foreground"
          >
            সংগঠনের তথ্য লোড হচ্ছে...
          </p>

        ) : error || !organization ? (

          <div
            role="alert"
            className="rounded-2xl border border-border bg-white p-8 text-center"
          >
            <p>সংগঠনের তথ্য পাওয়া যাচ্ছে না।</p>

            <button
              type="button"
              onClick={refresh}
              className="mt-4 min-h-12 rounded-xl border border-primary px-5 font-semibold text-primary"
            >
              আবার চেষ্টা করুন
            </button>

          </div>

        ) : (

          <>

            {/* Organization information */}

            <section className="rounded-2xl border border-border bg-white p-6 sm:p-8">

              <h2 className="break-words text-2xl font-bold leading-relaxed text-primary-deep sm:text-3xl">
                {organization.name_bn}
              </h2>

              <p
                lang="en"
                className="mt-2 break-words font-english text-sm text-muted-foreground"
              >
                {organization.name_en}
              </p>

              <div className="mt-5 h-px bg-border" />

              <p className="mt-5 whitespace-pre-wrap break-words leading-9 text-muted-foreground">
                {organization.about_bn ||
                  "সংগঠনের বিস্তারিত পরিচিতি এখনো প্রকাশ করা হয়নি।"}
              </p>

            </section>

            {/* Shared values */}

            <section className="rounded-2xl border border-border bg-white p-6 sm:p-8">

              <h2 className="text-2xl font-bold text-primary-deep">
                আমাদের অঙ্গীকার
              </h2>

              <div className="mt-5 grid gap-4 sm:grid-cols-3">

                {[
                  {
                    title: "মানবিকতা",
                    description:
                      "মানুষের কল্যাণে সহযোগিতার হাত বাড়িয়ে দেওয়া।",
                  },
                  {
                    title: "স্বচ্ছতা",
                    description:
                      "সংগঠনের আর্থিক হিসাব সবার জন্য উন্মুক্ত রাখা।",
                  },
                  {
                    title: "সম্মিলিত উন্নয়ন",
                    description:
                      "সবার অংশগ্রহণে সামাজিক উন্নয়নে কাজ করা।",
                  },
                ].map((item) => (
                  <article
                    key={item.title}
                    className="rounded-xl bg-primary-soft p-5"
                  >

                    <h3 className="text-lg font-bold text-primary">
                      {item.title}
                    </h3>

                    <p className="mt-3 text-base leading-7 text-muted-foreground">
                      {item.description}
                    </p>

                  </article>
                ))}

              </div>

            </section>

            {/* Contact information */}

            <section className="rounded-2xl border border-border bg-white p-6 sm:p-8">

              <h2 className="text-2xl font-bold text-primary-deep">
                যোগাযোগের তথ্য
              </h2>

              <div className="mt-5 space-y-4">

                {organization.address && (
                  <div className="rounded-xl bg-background p-4">

                    <h3 className="text-sm font-semibold text-primary">
                      ঠিকানা
                    </h3>

                    <p className="mt-2 whitespace-pre-wrap break-words">
                      {organization.address}
                    </p>

                  </div>
                )}

                {organization.contact_phone && (
                  <div className="rounded-xl bg-background p-4">

                    <h3 className="text-sm font-semibold text-primary">
                      মোবাইল নম্বর
                    </h3>

                    <p className="mt-2 break-words">
                      {organization.contact_phone}
                    </p>

                  </div>
                )}

                {organization.contact_email && (
                  <div className="rounded-xl bg-background p-4">

                    <h3 className="text-sm font-semibold text-primary">
                      ইমেইল
                    </h3>

                    <p className="mt-2 break-all">
                      {organization.contact_email}
                    </p>

                  </div>
                )}

                {!organization.address &&
                  !organization.contact_phone &&
                  !organization.contact_email && (

                    <p className="text-muted-foreground">
                      যোগাযোগের তথ্য এখনো প্রকাশ করা হয়নি।
                    </p>

                  )}

              </div>

            </section>

          </>

        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

          <Link
            href="/activities"
            className="flex min-h-12 items-center justify-center rounded-xl bg-primary px-5 font-semibold text-white"
          >
            আমাদের কার্যক্রম দেখুন
          </Link>

          <Link
            href="/accounts"
            className="flex min-h-12 items-center justify-center rounded-xl border border-primary bg-white px-5 font-semibold text-primary"
          >
            আয়-ব্যয়ের হিসাব দেখুন
          </Link>

        </div>

      </div>

    </main>
  );
}
