
"use client";

import Link from "next/link";

import {
  useOrganization,
} from "@/components/public/organization-context";

function getSafePhone(
  value: string | null | undefined,
) {
  if (!value) return null;

  const normalized = value
    .replace(/[০-৯]/g, (digit) =>
      String("০১২৩৪৫৬৭৮৯".indexOf(digit)),
    )
    .replace(/[ ()-]/g, "");

  return /^\+?[0-9]{7,15}$/.test(normalized)
    ? normalized
    : null;
}

export default function DonatePage() {
  const {
    organization,
    loading,
    error,
    refresh,
  } = useOrganization();

  const phone = getSafePhone(
    organization?.contact_phone,
  );

  return (
    <main>

      {/* Page heading */}

      <section className="bg-primary-deep text-white">

        <div className="mx-auto max-w-5xl px-5 py-12 text-center sm:py-16">

          <p
            lang="ar"
            dir="rtl"
            className="font-arabic text-2xl text-green-100"
          >
            بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
          </p>

          <h1 className="mt-5 text-3xl font-bold sm:text-5xl">
            দান করুন
          </h1>

          <p className="mx-auto mt-4 max-w-xl leading-8 text-green-100/90">
            আপনার সামর্থ্য অনুযায়ী সহযোগিতা
            মানবিক ও সামাজিক উন্নয়নের কাজে
            গুরুত্বপূর্ণ ভূমিকা রাখতে পারে।
          </p>

        </div>

      </section>

      <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">

        {/* Donation instructions */}

        <section className="rounded-2xl border border-border bg-white p-6 shadow-sm sm:p-8">

          <h2 className="text-2xl font-bold text-primary-deep">
            অনুদান দেওয়ার নিয়ম
          </h2>

          {loading ? (

            <p
              role="status"
              className="mt-5 text-muted-foreground"
            >
              তথ্য লোড হচ্ছে...
            </p>

          ) : error || !organization ? (

            <div
              role="alert"
              className="mt-5 rounded-xl bg-background p-5"
            >

              <p>
                অনুদান দেওয়ার তথ্য পাওয়া যাচ্ছে না।
              </p>

              <button
                type="button"
                onClick={refresh}
                className="mt-3 min-h-12 font-semibold text-primary underline"
              >
                আবার চেষ্টা করুন
              </button>

            </div>

          ) : (

            <>

              <div className="mt-5 rounded-xl border border-border bg-background p-5">

                <p className="whitespace-pre-wrap break-words leading-9">

                  {organization.donation_instructions ||
                    "অনুদান দেওয়ার বিস্তারিত নিয়ম এখনো প্রকাশ করা হয়নি। অনুগ্রহ করে সংগঠনের দায়িত্বপ্রাপ্ত ব্যক্তির সঙ্গে যোগাযোগ করুন।"}

                </p>

              </div>

              {organization.contact_phone && (

                <div className="mt-6">

                  <p className="text-sm text-muted-foreground">
                    অনুদান সংক্রান্ত যোগাযোগ
                  </p>

                  <p className="mt-2 break-words text-2xl font-bold text-primary-deep">
                    {organization.contact_phone}
                  </p>

                  {phone && (
                    <a
                      href={`tel:${phone}`}
                      className="mt-4 flex min-h-14 w-full items-center justify-center gap-3 rounded-xl bg-primary px-5 font-semibold text-white hover:bg-primary-hover"
                    >

                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-5 w-5"
                        aria-hidden="true"
                      >
                        <path d="M22 16.9v3a2 2 0 0 1-2.2 2A18 18 0 0 1 3 5.2 2 2 0 0 1 5 3h3a2 2 0 0 1 2 1.7l.5 3a2 2 0 0 1-.6 2L8.5 11a14 14 0 0 0 4.5 4.5l1.3-1.4a2 2 0 0 1 2-.6l3 .5a2 2 0 0 1 2 2.9z" />
                      </svg>

                      ফোন করুন

                    </a>
                  )}

                </div>

              )}

              {!organization.contact_phone && (

                <Link
                  href="/about"
                  className="mt-5 flex min-h-12 items-center justify-center rounded-xl border border-primary px-5 font-semibold text-primary"
                >
                  যোগাযোগের তথ্য দেখুন
                </Link>

              )}

            </>

          )}

        </section>

        {/* Donation verification */}

        <section className="rounded-2xl border border-border bg-white p-6 sm:p-8">

          <h2 className="text-xl font-bold text-primary-deep">
            আপনার অনুদানের হিসাব কীভাবে যুক্ত হবে?
          </h2>

          <div className="mt-6 space-y-5">

            {[
              {
                number: "১",
                title: "অনুদান প্রদান",
                description:
                  "সংগঠনের অনুমোদিত নিয়ম অনুযায়ী অনুদান প্রদান করুন।",
              },
              {
                number: "২",
                title: "হিসাব যাচাই",
                description:
                  "দায়িত্বপ্রাপ্ত ব্যক্তি অনুদানের তথ্য নথিভুক্ত করবেন এবং অ্যাডমিন তা যাচাই করবেন।",
              },
              {
                number: "৩",
                title: "স্বচ্ছ হিসাব প্রকাশ",
                description:
                  "যাচাই ও হিসাবভুক্ত হওয়ার পর অনুদানের তথ্য ওয়েবসাইটে দেখা যাবে।",
              },
            ].map((item) => (

              <div
                key={item.number}
                className="flex items-start gap-4"
              >

                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-lg font-bold text-primary">
                  {item.number}
                </div>

                <div>

                  <h3 className="font-bold">
                    {item.title}
                  </h3>

                  <p className="mt-1 text-sm leading-7 text-muted-foreground">
                    {item.description}
                  </p>

                </div>

              </div>

            ))}

          </div>

        </section>

        {/* Safety notice */}

        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">

          <h2 className="font-bold text-amber-900">
            গুরুত্বপূর্ণ সতর্কতা
          </h2>

          <p className="mt-2 text-sm leading-7 text-amber-800">
            অনুদান দেওয়ার আগে সংগঠনের অনুমোদিত
            পেমেন্ট তথ্য যাচাই করুন। কারও সঙ্গে
            আপনার PIN, OTP বা পাসওয়ার্ড শেয়ার করবেন না।
          </p>

        </section>

        {/* Transparency link */}

        <Link
          href="/accounts"
          className="flex min-h-14 w-full items-center justify-center rounded-xl border border-primary bg-white px-5 font-bold text-primary hover:bg-primary-soft"
        >
          অনুদান ও ব্যয়ের স্বচ্ছ হিসাব দেখুন
        </Link>

      </div>

    </main>
  );
}
