"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useOrganization } from "@/components/public/organization-context";
import {
  getPublicFinancialSummary,
  getPublicProjects,
  formatBanglaMoney,
  formatBanglaDate,
  type PublicFinancialSummary,
  type PublicProject,
} from "@/lib/api/public";

// =========================================
// CATEGORY LABELS
// =========================================

const CATEGORY_LABELS: Record<string, string> = {
  general: "সাধারণ কার্যক্রম",
  education: "শিক্ষা সহায়তা",
  health: "স্বাস্থ্যসেবা",
  relief: "ত্রাণ ও মানবিক সহায়তা",
  community_development: "সামাজিক উন্নয়ন",
  other: "অন্যান্য কার্যক্রম",
};

// =========================================
// SHARED COMPONENTS
// =========================================

function SectionHeading({
  label,
  title,
  mobileTitle,
  description,
}: {
  label: string;
  title: string;
  mobileTitle?: string;
  description?: string;
}) {
  return (
    <div className="mx-auto mb-6 max-w-2xl text-center sm:mb-10">
      <p className="mb-2 text-xs font-semibold tracking-[0.12em] text-primary sm:mb-3 sm:text-sm">
        {label}
      </p>

      <h2 className="text-2xl font-bold leading-snug text-primary-deep sm:text-4xl">
        {mobileTitle ? (
          <>
            <span className="sm:hidden">{mobileTitle}</span>
            <span className="hidden sm:inline">{title}</span>
          </>
        ) : (
          title
        )}
      </h2>

      {description && (
        <p className="mt-3 text-sm leading-7 text-muted-foreground sm:mt-4 sm:text-lg sm:leading-8">
          {description}
        </p>
      )}
    </div>
  );
}

type IconName =
  | "heart"
  | "donation"
  | "expense"
  | "wallet"
  | "shield"
  | "people"
  | "arrow"
  | "calendar"
  | "education"
  | "health";

function Icon({
  name,
  className = "h-6 w-6",
}: {
  name: IconName;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {name === "heart" && (
        <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />
      )}

      {name === "donation" && (
        <>
          <circle cx="16" cy="6" r="3" />
          <path d="M2 14h4v7H2zM6 15l5-3h4a2 2 0 0 1 0 4h-4M6 20h9l6-5" />
        </>
      )}

      {name === "expense" && (
        <>
          <path d="M5 3h14v18l-3-2-4 2-4-2-3 2z" />
          <path d="M8 8h8M8 12h8M8 16h4" />
        </>
      )}

      {name === "wallet" && (
        <>
          <rect x="3" y="5" width="18" height="15" rx="3" />
          <path d="M3 8h18M16 12h5v5h-5a2.5 2.5 0 0 1 0-5z" />
        </>
      )}

      {name === "shield" && (
        <>
          <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
          <path d="m9 12 2 2 4-4" />
        </>
      )}

      {name === "people" && (
        <>
          <circle cx="9" cy="7" r="3" />
          <path d="M2 21v-3a7 7 0 0 1 14 0v3M16 4a3 3 0 0 1 0 6M18 14a6 6 0 0 1 4 6" />
        </>
      )}

      {name === "arrow" && (
        <path d="M4 12h15m-6-6 6 6-6 6" />
      )}

      {name === "calendar" && (
        <>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M16 3v4M8 3v4M3 10h18" />
        </>
      )}

      {name === "education" && (
        <>
          <path d="m2 9 10-5 10 5-10 5z" />
          <path d="M6 11v6c4 3 8 3 12 0v-6M22 9v8" />
        </>
      )}

      {name === "health" && (
        <>
          <rect x="3" y="3" width="18" height="18" rx="4" />
          <path d="M12 7v10M7 12h10" />
        </>
      )}
    </svg>
  );
}

function ProjectIcon({
  category,
}: {
  category: string;
}) {
  const icon: IconName =
    category === "education"
      ? "education"
      : category === "health"
        ? "health"
        : category === "community_development"
          ? "people"
          : "heart";

  return <Icon name={icon} className="h-12 w-12" />;
}

// =========================================
// HOMEPAGE
// =========================================

export default function Home() {
  const { organization } = useOrganization();

  const [summary, setSummary] =
    useState<PublicFinancialSummary | null>(null);

  const [projects, setProjects] =
    useState<PublicProject[]>([]);

  const [financialLoading, setFinancialLoading] =
    useState(true);

  const [projectLoading, setProjectLoading] =
    useState(true);

  const [financialError, setFinancialError] =
    useState(false);

  const [projectError, setProjectError] =
    useState(false);

  const [revision, setRevision] = useState(0);

  // =========================================
  // LOAD PUBLIC INFORMATION
  // =========================================

  useEffect(() => {
    let cancelled = false;

    getPublicFinancialSummary()
      .then((data) => {
        if (!cancelled) {
          setSummary(data);
          setFinancialError(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSummary(null);
          setFinancialError(true);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setFinancialLoading(false);
        }
      });

    getPublicProjects()
      .then((data) => {
        if (!cancelled) {
          setProjects(data);
          setProjectError(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setProjects([]);
          setProjectError(true);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setProjectLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [revision]);

  function refreshData() {
    setFinancialLoading(true);
    setProjectLoading(true);
    setFinancialError(false);
    setProjectError(false);
    setRevision((previous) => previous + 1);
  }

  const organizationName =
    organization?.name_bn ||
    "খালাছির বাড়ি উন্নয়নমূলক সংগঠন";

  const heroImages = [
    "/images/gallery/photo-001.webp",
    "/images/gallery/photo-002.webp",
    "/images/gallery/photo-003.webp",
  ];

  const [activeHeroSlide, setActiveHeroSlide] = useState(0);
  const touchStartX = useRef<number | null>(null);

  function showPreviousHeroSlide() {
    setActiveHeroSlide((current) =>
      current === 0 ? heroImages.length - 1 : current - 1
    );
  }

  function showNextHeroSlide() {
    setActiveHeroSlide((current) =>
      current === heroImages.length - 1 ? 0 : current + 1
    );
  }

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const interval = window.setInterval(() => {
      setActiveHeroSlide((current) => (current + 1) % heroImages.length);
    }, 6000);

    return () => window.clearInterval(interval);
  }, [heroImages.length]);

  const featuredProjects = projects.slice(0, 3);

  const financialCards: {
    label: string;
    amount: string | null;
    description: string;
    icon: IconName;
  }[] = [
    {
      label: "মোট অনুদান",
      amount: summary?.total_donations ?? null,
      description: "যাচাইকৃত ও হিসাবভুক্ত অনুদান",
      icon: "donation",
    },
    {
      label: "মোট ব্যয়",
      amount: summary?.total_expenses ?? null,
      description: "হিসাবভুক্ত মোট ব্যয়",
      icon: "expense",
    },
    {
      label: "বর্তমান তহবিল",
      amount: summary?.balance_available
        ? summary.current_balance
        : null,
      description: "সংগঠনের বর্তমান হিসাবভুক্ত অর্থ",
      icon: "wallet",
    },
  ];

  return (
    <main>

      {/* ======================================
          HERO SECTION WITH LIGHTWEIGHT IMAGE CAROUSEL
      ====================================== */}

      <section
        className="relative isolate overflow-hidden bg-primary-deep text-white"
        onTouchStart={(event) => {
          touchStartX.current = event.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(event) => {
          const startX = touchStartX.current;
          const endX = event.changedTouches[0]?.clientX;
          touchStartX.current = null;

          if (startX === null || endX === undefined) return;

          const swipeDistance = endX - startX;
          if (Math.abs(swipeDistance) < 45) return;

          if (swipeDistance < 0) showNextHeroSlide();
          else showPreviousHeroSlide();
        }}
      >
        {heroImages.map((image, index) => (
          <div
            key={image}
            aria-hidden="true"
            className={`absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none ${
              activeHeroSlide === index ? "opacity-100" : "opacity-0"
            }`}
          >
            <Image
              src={image}
              alt=""
              fill
              priority={index === 0}
              loading={index === 0 ? undefined : "lazy"}
              sizes="100vw"
              quality={75}
              className="object-cover object-center"
            />
          </div>
        ))}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-primary-deep/80"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "radial-gradient(circle, #ffffff 1px, transparent 1px)",
            backgroundSize: "26px 26px",
          }}
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-40 -top-40 h-96 w-96 rounded-full border border-white/10"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-52 -left-32 h-[420px] w-[420px] rounded-full border border-white/10"
        />

        <button
          type="button"
          onClick={showPreviousHeroSlide}
          aria-label="আগের ছবি দেখুন"
          className="absolute left-3 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-black/20 text-2xl text-white backdrop-blur-sm transition hover:bg-white/20 sm:flex"
        >
          <span aria-hidden="true">‹</span>
        </button>

        <button
          type="button"
          onClick={showNextHeroSlide}
          aria-label="পরের ছবি দেখুন"
          className="absolute right-3 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-black/20 text-2xl text-white backdrop-blur-sm transition hover:bg-white/20 sm:flex"
        >
          <span aria-hidden="true">›</span>
        </button>

        <div className="relative z-10 mx-auto max-w-5xl px-5 pb-12 pt-9 text-center sm:px-8 sm:pb-24 sm:pt-20">
          <p
            lang="ar"
            dir="rtl"
            className="font-arabic text-xl leading-relaxed text-green-100 sm:text-4xl sm:leading-loose"
          >
            بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
          </p>

          <div className="mx-auto my-4 flex max-w-48 items-center justify-center gap-3 sm:my-6">
            <span className="h-px flex-1 bg-white/25" />
            <span className="h-2 w-2 rotate-45 border border-white/50" />
            <span className="h-px flex-1 bg-white/25" />
          </div>

          <p className="text-xs font-medium text-green-100 sm:text-base">
            {organizationName}
          </p>

          <h1 className="mt-4 text-[2rem] font-bold leading-[1.3] sm:mt-5 sm:text-5xl sm:leading-[1.35] lg:text-6xl">
            মানবতার সেবায়,
            <span className="mt-1 block text-[#bce7ca]">
              স্বচ্ছতার অঙ্গীকারে।
            </span>
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-green-50/90 sm:mt-6 sm:text-xl sm:leading-9">
            সকলের সম্মিলিত প্রচেষ্টায় একটি সুন্দর,
            মানবিক ও সমৃদ্ধ সমাজ গড়ে তোলার
            প্রত্যয়ে আমাদের পথচলা।
          </p>

          <div className="mx-auto mt-6 grid max-w-md grid-cols-2 gap-2.5 sm:mt-8 sm:gap-3">
            <Link
              href="/donate"
              className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white px-3 text-sm font-bold text-primary-deep transition hover:bg-green-50 sm:min-h-14 sm:px-6 sm:text-base"
            >
              <Icon name="donation" />
              দান করুন
            </Link>

            <Link
              href="/accounts"
              className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/35 bg-white/10 px-3 text-sm font-semibold text-white transition hover:bg-white/20 sm:min-h-14 sm:px-6 sm:text-base"
            >
              <Icon name="wallet" />
              হিসাব দেখুন
            </Link>
          </div>

          <div
            className="mt-7 flex items-center justify-center gap-2"
            role="group"
            aria-label="হিরো ছবির স্লাইড নির্বাচন"
          >
            {heroImages.map((image, index) => (
              <button
                key={image}
                type="button"
                onClick={() => setActiveHeroSlide(index)}
                aria-label={`ছবি ${index + 1} দেখুন`}
                aria-pressed={activeHeroSlide === index}
                className={`h-2.5 rounded-full transition-all duration-300 ${
                  activeHeroSlide === index
                    ? "w-7 bg-white"
                    : "w-2.5 bg-white/50 hover:bg-white/80"
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ======================================
          LIVE FINANCIAL SUMMARY
      ====================================== */}

      <section
        aria-labelledby="financial-heading"
        className="relative mx-auto -mt-8 max-w-7xl px-4 sm:-mt-12 sm:px-6 lg:px-8"
      >

        <div className="rounded-2xl border border-border bg-white p-4 shadow-[0_8px_30px_rgba(0,77,44,0.07)] sm:rounded-3xl sm:p-8 sm:shadow-[0_10px_45px_rgba(0,77,44,0.08)]">

          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 sm:mb-6">

            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-primary">
                <Icon
                  name="shield"
                  className="h-5 w-5"
                />

                আর্থিক স্বচ্ছতা
              </div>

              <h2
                id="financial-heading"
                className="mt-1.5 text-xl font-bold text-primary-deep sm:mt-2 sm:text-3xl"
              >
                এক নজরে আমাদের হিসাব
              </h2>
            </div>

            {!financialLoading &&
              !financialError &&
              summary && (
                <span className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-3 py-1.5 text-xs font-semibold text-primary">

                  <span className="h-2 w-2 rounded-full bg-primary" />

                  সর্বশেষ প্রাপ্ত হিসাব
                </span>
              )}

          </div>

          {financialLoading ? (

            <div
              role="status"
              className="grid grid-cols-2 gap-3 sm:grid-cols-3"
            >
              {[0, 1, 2].map((item) => (
                <div
                  key={item}
                  className={`rounded-2xl border border-border bg-background p-5 ${
                    item === 2
                      ? "col-span-2 sm:col-span-1"
                      : ""
                  }`}
                >
                  <div className="h-10 w-10 animate-pulse rounded-xl bg-green-100" />

                  <div className="mt-4 h-4 w-24 animate-pulse rounded bg-slate-200" />

                  <div className="mt-3 h-7 w-3/4 animate-pulse rounded bg-slate-200" />

                  <span className="sr-only">
                    হিসাব লোড হচ্ছে
                  </span>
                </div>
              ))}
            </div>

          ) : financialError || !summary ? (

            <div
              role="alert"
              className="rounded-2xl border border-border bg-background p-5 text-center sm:p-6"
            >
              <p className="font-semibold">
                এই মুহূর্তে হিসাব পাওয়া যাচ্ছে না।
              </p>

              <button
                type="button"
                onClick={refreshData}
                className="mt-4 min-h-12 rounded-xl border border-primary px-5 font-semibold text-primary"
              >
                আবার চেষ্টা করুন
              </button>
            </div>

          ) : (

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-5">

              {financialCards.map((item, index) => (
                <article
                  key={item.label}
                  className={`min-w-0 rounded-2xl border p-3.5 sm:p-6 ${
                    index === 2
                      ? "col-span-2 border-primary-soft bg-primary-soft sm:col-span-1"
                      : "border-border bg-background"
                  }`}
                >

                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-primary sm:h-11 sm:w-11 sm:rounded-xl">
                    <Icon name={item.icon} />
                  </div>

                  <p className="mt-3 text-xs font-semibold text-muted-foreground sm:mt-4 sm:text-base">
                    {item.label}
                  </p>

                  <p className="mt-1.5 break-words text-lg font-bold leading-snug text-primary-deep tabular-nums sm:mt-2 sm:text-3xl">
                    {formatBanglaMoney(item.amount)}
                  </p>

                  <p className="mt-1.5 text-[11px] leading-5 text-muted-foreground sm:mt-2 sm:text-xs">
                    {item.description}
                  </p>

                </article>
              ))}

            </div>

          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">

            <p className="text-sm text-muted-foreground">
              প্রকাশিত হিসাব শুধুমাত্র হিসাবভুক্ত
              আর্থিক লেনদেনের ভিত্তিতে প্রদর্শিত হয়।
            </p>

            <Link
              href="/accounts"
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-primary px-5 font-semibold text-primary transition hover:bg-primary-soft sm:w-auto"
            >
              সম্পূর্ণ হিসাব দেখুন
              <Icon name="arrow" className="h-5 w-5" />
            </Link>

          </div>

        </div>

      </section>

      {/* ======================================
          OUR ACTIVITIES
      ====================================== */}

      <section className="mx-auto max-w-7xl px-4 py-11 sm:px-6 sm:py-24 lg:px-8">

        <SectionHeading
          label="আমাদের কার্যক্রম"
          title="মানুষের পাশে, মানুষের জন্য"
          description="শিক্ষা, মানবিক সহায়তা এবং সামাজিক উন্নয়নে আমাদের সম্মিলিত উদ্যোগ।"
        />

        {projectLoading ? (

          <div className="grid gap-3.5 md:grid-cols-3 md:gap-5">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="overflow-hidden rounded-2xl border border-border bg-white"
              >
                <div className="h-36 animate-pulse bg-primary-soft" />

                <div className="space-y-4 p-5">
                  <div className="h-5 w-3/4 animate-pulse rounded bg-slate-200" />
                  <div className="h-4 animate-pulse rounded bg-slate-100" />
                  <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>

        ) : projectError ? (

          <div
            role="alert"
            className="rounded-2xl border border-border bg-white p-8 text-center"
          >
            <p>
              কার্যক্রমের তথ্য পাওয়া যাচ্ছে না।
            </p>

            <button
              onClick={refreshData}
              type="button"
              className="mt-4 min-h-12 rounded-xl border border-primary px-5 font-semibold text-primary"
            >
              আবার চেষ্টা করুন
            </button>
          </div>

        ) : featuredProjects.length === 0 ? (

          <div className="rounded-3xl border border-dashed border-border bg-white px-6 py-12 text-center">

            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <Icon
                name="heart"
                className="h-8 w-8"
              />
            </div>

            <h3 className="mt-4 text-lg font-bold sm:mt-5 sm:text-xl">
              আমাদের কার্যক্রম
            </h3>

            <p className="mt-3 text-muted-foreground">
              প্রকাশিত কার্যক্রমের তথ্য শিগগিরই
              এখানে পাওয়া যাবে।
            </p>

          </div>

        ) : (

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5">

            {featuredProjects.map((project) => (
              <article
                key={project.id}
                className="flex min-w-0 flex-col overflow-hidden rounded-3xl border border-border bg-white shadow-sm"
              >

                {/* Category illustration.
                    Actual project photos will be added later. */}

                <div className="relative flex h-36 items-center justify-center overflow-hidden bg-primary-soft text-primary">

                  <div
                    aria-hidden="true"
                    className="absolute -right-10 -top-16 h-48 w-48 rounded-full border border-primary/10"
                  />

                  <ProjectIcon
                    category={project.category}
                  />

                  <span className="absolute right-3 top-3 rounded-full bg-white px-3 py-1 text-xs font-semibold text-primary">
                    {project.status === "active"
                      ? "চলমান"
                      : "সম্পন্ন"}
                  </span>

                </div>

                <div className="flex flex-1 flex-col p-5 sm:p-6">

                  <p className="text-sm font-medium text-primary">
                    {CATEGORY_LABELS[project.category] ||
                      "সামাজিক কার্যক্রম"}
                  </p>

                  <h3 className="mt-3 break-words text-xl font-bold leading-snug text-primary-deep">
                    {project.name}
                  </h3>

                  <p className="mt-3 line-clamp-4 whitespace-pre-wrap break-words text-base leading-7 text-muted-foreground">
                    {project.description}
                  </p>

                  <div className="mt-auto pt-5">

                    <div className="flex items-center gap-2 border-t border-border pt-4 text-sm text-muted-foreground">
                      <Icon
                        name="calendar"
                        className="h-4 w-4 shrink-0"
                      />

                      {formatBanglaDate(
                        project.start_date,
                      )}
                    </div>

                  </div>

                </div>

              </article>
            ))}

          </div>

        )}

        <div className="mt-8 text-center">
          <Link
            href="/activities"
            className="inline-flex min-h-12 items-center justify-center gap-3 rounded-xl border border-primary px-6 font-semibold text-primary transition hover:bg-primary-soft"
          >
            সকল কার্যক্রম দেখুন
            <Icon name="arrow" className="h-5 w-5" />
          </Link>
        </div>

      </section>

      {/* ======================================
          ORGANIZATION VALUES
      ====================================== */}

      <section className="border-y border-border bg-white">

        <div className="mx-auto max-w-7xl px-4 py-11 sm:px-6 sm:py-20 lg:px-8">

          <SectionHeading
            label="আমাদের অঙ্গীকার"
            title="যে মূল্যবোধে আমরা বিশ্বাসী"
            mobileTitle="আমাদের মূল্যবোধ"
          />

          <div className="grid gap-3.5 md:grid-cols-3 md:gap-5">

            {([
              {
                icon: "shield",
                title: "স্বচ্ছতা ও জবাবদিহিতা",
                description:
                  "অনুদান ও ব্যয়ের হিসাব সবার জন্য সহজভাবে প্রকাশ করা আমাদের অঙ্গীকার।",
              },
              {
                icon: "heart",
                title: "মানবিকতা",
                description:
                  "অসহায় মানুষের পাশে দাঁড়ানো এবং পারস্পরিক সহযোগিতার পরিবেশ গড়ে তোলা।",
              },
              {
                icon: "people",
                title: "সম্মিলিত উন্নয়ন",
                description:
                  "সবার অংশগ্রহণে এলাকার সামাজিক উন্নয়ন ও কল্যাণে কাজ করা।",
              },
            ] as {
              icon: IconName;
              title: string;
              description: string;
            }[]).map((item) => (
              <article
                key={item.title}
                className="rounded-2xl border border-border bg-background p-5 text-center sm:p-6"
              >

                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                  <Icon
                    name={item.icon}
                    className="h-7 w-7"
                  />
                </div>

                <h3 className="mt-4 text-lg font-bold sm:mt-5 sm:text-xl">
                  {item.title}
                </h3>

                <p className="mt-2 text-sm leading-7 text-muted-foreground sm:mt-3 sm:text-base sm:leading-8">
                  {item.description}
                </p>

              </article>
            ))}

          </div>

        </div>

      </section>

      {/* ======================================
          ABOUT ORGANIZATION
      ====================================== */}

      <section className="mx-auto max-w-7xl px-4 py-11 sm:px-6 sm:py-24 lg:px-8">

        <div className="grid items-center gap-6 lg:grid-cols-2 lg:gap-16">

          <div className="flex min-h-48 flex-col items-center justify-center rounded-2xl border border-border bg-primary-soft p-6 text-center sm:min-h-64 sm:rounded-3xl sm:p-8">

            <Icon
              name="people"
              className="h-16 w-16 text-primary"
            />

            <p className="mt-5 text-2xl font-bold text-primary-deep">
              একসঙ্গে এগিয়ে যাই
            </p>

            <p className="mt-2 text-muted-foreground">
              সহযোগিতা ও মানবিকতার বন্ধনে
            </p>

          </div>

          <div>

            <p className="text-sm font-semibold text-primary">
              আমাদের পরিচিতি
            </p>

            <h2 className="mt-3 text-3xl font-bold leading-snug text-primary-deep sm:text-4xl">
              {organizationName}
            </h2>

            <p className="mt-5 line-clamp-6 whitespace-pre-wrap break-words text-base leading-8 text-muted-foreground sm:text-lg">

              {organization?.about_bn ||
                "মানবিক সহযোগিতা, সামাজিক কল্যাণ এবং এলাকার উন্নয়নের লক্ষ্যে আমরা একসঙ্গে কাজ করতে চাই। স্বচ্ছতা ও পারস্পরিক সহযোগিতার মাধ্যমে একটি সুন্দর সমাজ গড়ে তোলাই আমাদের প্রত্যয়।"}

            </p>

            <Link
              href="/about"
              className="mt-6 inline-flex min-h-12 items-center gap-3 rounded-xl bg-primary px-6 font-semibold text-white transition hover:bg-primary-hover"
            >
              আমাদের সম্পর্কে জানুন
              <Icon name="arrow" className="h-5 w-5" />
            </Link>

          </div>

        </div>

      </section>

      {/* ======================================
          GALLERY INTRODUCTION
      ====================================== */}

      <section className="border-t border-border bg-white">

        <div className="mx-auto max-w-7xl px-4 py-10 text-center sm:px-6 sm:py-20 lg:px-8">

          <SectionHeading
            label="স্মৃতির অ্যালবাম"
            title="আমাদের কার্যক্রমের মুহূর্তগুলো"
            description="সংগঠনের কার্যক্রমের বাস্তব ছবি ও স্মৃতি দেখতে আমাদের গ্যালারিতে যান।"
          />

          <Link
            href="/gallery"
            className="inline-flex min-h-12 items-center justify-center gap-3 rounded-xl border border-primary px-6 font-semibold text-primary transition hover:bg-primary-soft"
          >
            গ্যালারি দেখুন
            <Icon name="arrow" className="h-5 w-5" />
          </Link>

        </div>

      </section>

      {/* ======================================
          DONATION CALL TO ACTION
      ====================================== */}

      <section className="mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-16 lg:px-8">

        <div className="relative isolate overflow-hidden rounded-2xl bg-primary-deep px-5 py-9 text-center text-white sm:rounded-3xl sm:px-12 sm:py-16">

          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 opacity-[0.06]"
            style={{
              backgroundImage:
                "radial-gradient(circle, #ffffff 1px, transparent 1px)",
              backgroundSize: "20px 20px",
            }}
          />

          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 text-green-100">

            <Icon
              name="donation"
              className="h-9 w-9"
            />

          </div>

          <h2 className="mt-4 text-2xl font-bold leading-snug sm:mt-6 sm:text-4xl">
            আপনার সহযোগিতা,
            <span className="block text-[#bce7ca]">
              কারও মুখে হাসি।
            </span>
          </h2>

          <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-green-50/80 sm:mt-5 sm:text-lg sm:leading-8">
            সামর্থ্য অনুযায়ী সহযোগিতার মাধ্যমে
            মানবিক ও সামাজিক উন্নয়নের এই
            পথচলায় অংশ নিন।
          </p>

          <Link
            href="/donate"
            className="mt-5 inline-flex min-h-12 items-center justify-center gap-3 rounded-xl bg-white px-6 text-sm font-bold text-primary-deep transition hover:bg-green-50 sm:mt-7 sm:min-h-14 sm:px-8 sm:text-base"
          >
            অনুদান দেওয়ার নিয়ম
            <Icon name="arrow" />
          </Link>

        </div>

      </section>

    </main>
  );
}
