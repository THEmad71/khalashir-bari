
"use client";

import { useEffect, useState } from "react";

import {
  getPublicProjects,
  formatBanglaDate,
  type PublicProject,
} from "@/lib/api/public";

const CATEGORIES: Record<string, string> = {
  general: "সাধারণ কার্যক্রম",
  education: "শিক্ষা সহায়তা",
  health: "স্বাস্থ্যসেবা",
  relief: "ত্রাণ ও মানবিক সহায়তা",
  community_development: "সামাজিক উন্নয়ন",
  other: "অন্যান্য",
};

type FilterType = "all" | "active" | "completed";

const FILTERS: {
  value: FilterType;
  label: string;
}[] = [
  { value: "all", label: "সকল কার্যক্রম" },
  { value: "active", label: "চলমান" },
  { value: "completed", label: "সম্পন্ন" },
];

export default function ActivitiesPage() {
  const [projects, setProjects] = useState<PublicProject[]>([]);
  const [filter, setFilter] = useState<FilterType>("all");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let cancelled = false;

    getPublicProjects()
      .then((data) => {
        if (!cancelled) {
          setProjects(data);
          setError(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError(true);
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
  }, [revision]);

  function retry() {
    setLoading(true);
    setError(false);
    setRevision((previous) => previous + 1);
  }

  const filteredProjects = projects.filter(
    (project) =>
      filter === "all" || project.status === filter,
  );

  return (
    <main>
      {/* Page Heading */}

      <section className="bg-primary-deep text-white">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
          <p className="text-sm font-semibold text-green-100">
            মানবিক ও সামাজিক উন্নয়ন
          </p>

          <h1 className="mt-3 text-3xl font-bold sm:text-5xl">
            আমাদের কার্যক্রম
          </h1>

          <p className="mt-4 max-w-2xl leading-8 text-green-100/90">
            মানুষের কল্যাণে সংগঠনের চলমান ও সম্পন্ন
            কার্যক্রম সম্পর্কে জানুন।
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">

        {/* Status Filters */}

        <div className="grid grid-cols-3 gap-1 rounded-2xl border border-border bg-white p-1.5">
          {FILTERS.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={filter === item.value}
              onClick={() => setFilter(item.value)}
              className={`min-h-12 rounded-xl px-2 text-sm font-semibold sm:text-base ${
                filter === item.value
                  ? "bg-primary text-white"
                  : "text-muted-foreground hover:bg-background"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Loading State */}

        {loading ? (
          <p
            role="status"
            className="rounded-2xl border border-border bg-white p-10 text-center text-muted-foreground"
          >
            কার্যক্রমের তথ্য লোড হচ্ছে...
          </p>

        ) : error ? (

          /* Error State */

          <div
            role="alert"
            className="rounded-2xl border border-border bg-white p-8 text-center"
          >
            <p>কার্যক্রমের তথ্য পাওয়া যাচ্ছে না।</p>

            <button
              type="button"
              onClick={retry}
              className="mt-4 min-h-12 rounded-xl border border-primary px-5 font-semibold text-primary"
            >
              আবার চেষ্টা করুন
            </button>
          </div>

        ) : filteredProjects.length === 0 ? (

          /* Empty State */

          <div className="rounded-2xl border border-dashed border-border bg-white p-10 text-center">
            <h2 className="text-xl font-bold">
              কোনো কার্যক্রম পাওয়া যায়নি
            </h2>

            <p className="mt-2 text-muted-foreground">
              নতুন কার্যক্রম প্রকাশিত হলে এখানে দেখা যাবে।
            </p>
          </div>

        ) : (

          /* Project Cards */

          <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredProjects.map((project) => (
              <article
                key={project.id}
                className="flex min-w-0 flex-col rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6"
              >

                {/* Category and Status */}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-primary">
                    {CATEGORIES[project.category] || "অন্যান্য"}
                  </span>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      project.status === "active"
                        ? "bg-primary-soft text-primary"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {project.status === "active"
                      ? "চলমান"
                      : "সম্পন্ন"}
                  </span>
                </div>

                {/* Project Name */}

                <h2 className="mt-4 break-words text-xl font-bold leading-relaxed text-primary-deep">
                  {project.name}
                </h2>

                {/* Project Description */}

                <p className="mt-3 whitespace-pre-wrap break-words text-base leading-8 text-muted-foreground">
                  {project.description}
                </p>

                {/* Completion Details */}

                {project.status === "completed" &&
                  project.completion_details?.trim() && (
                    <div className="mt-5 rounded-xl border border-primary/15 bg-primary-soft/40 p-4">
                      <div className="flex items-center gap-2">
                        <span
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-white"
                          aria-hidden="true"
                        >
                          ✓
                        </span>

                        <h3 className="font-bold text-primary-deep">
                          কাজের সমাপ্তির বিবরণ
                        </h3>
                      </div>

                      <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-foreground">
                        {project.completion_details}
                      </p>
                    </div>
                  )}

                {/* Project Dates */}

                <div className="mt-auto space-y-2 pt-5">
                  <div className="border-t border-border pt-4 text-sm">
                    <span className="text-muted-foreground">
                      শুরুর তারিখ:{" "}
                    </span>

                    <span className="font-semibold">
                      {formatBanglaDate(project.start_date)}
                    </span>
                  </div>

                  {project.end_date && (
                    <p className="text-sm">
                      <span className="text-muted-foreground">
                        শেষের তারিখ:{" "}
                      </span>

                      <span className="font-semibold">
                        {formatBanglaDate(project.end_date)}
                      </span>
                    </p>
                  )}
                </div>

              </article>
            ))}
          </section>
        )}

      </div>
    </main>
  );
}
