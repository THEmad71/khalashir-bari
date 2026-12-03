
"use client";

import Image from "next/image";
import { useState } from "react";

import {
  GALLERY_PHOTOS,
} from "@/lib/data/gallery";

import {
  formatBanglaDate,
} from "@/lib/api/public";

const PAGE_SIZE = 9;

export default function GalleryPage() {
  const [visibleCount, setVisibleCount] =
    useState(PAGE_SIZE);

  const photos = GALLERY_PHOTOS.slice(
    0,
    visibleCount,
  );

  const hasMore =
    visibleCount < GALLERY_PHOTOS.length;

  return (
    <main>

      {/* Page heading */}

      <section className="bg-primary-deep text-white">

        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">

          <p className="text-sm font-semibold text-green-100">
            স্মৃতির অ্যালবাম
          </p>

          <h1 className="mt-3 text-3xl font-bold sm:text-5xl">
            আমাদের গ্যালারি
          </h1>

          <p className="mt-4 max-w-2xl leading-8 text-green-100/90">
            সংগঠনের মানবিক ও সামাজিক কার্যক্রমের
            বাস্তব ছবি এবং স্মরণীয় মুহূর্তগুলো।
          </p>

        </div>

      </section>

      {/* Gallery */}

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">

        {photos.length === 0 ? (

          <section className="rounded-2xl border border-dashed border-border bg-white px-6 py-16 text-center">

            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-soft text-primary">

              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-8 w-8"
                aria-hidden="true"
              >
                <rect
                  x="3"
                  y="3"
                  width="18"
                  height="18"
                  rx="3"
                />

                <circle
                  cx="8.5"
                  cy="8.5"
                  r="1.5"
                />

                <path d="m21 15-5-5L5 21" />

              </svg>

            </div>

            <h2 className="mt-5 text-xl font-bold text-primary-deep">
              আমাদের কার্যক্রমের ছবি
            </h2>

            <p className="mt-3 text-muted-foreground">
              ছবি প্রকাশিত হলে এখানে দেখা যাবে।
            </p>

          </section>

        ) : (

          <>

            <p className="mb-5 text-sm text-muted-foreground">
              মোট{" "}
              {GALLERY_PHOTOS.length.toLocaleString(
                "bn-BD",
              )}
              টি ছবি
            </p>

            <section
              aria-label="কার্যক্রমের ছবিসমূহ"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
            >

              {photos.map((photo) => (

                <article
                  key={photo.id}
                  className="min-w-0 overflow-hidden rounded-2xl border border-border bg-white shadow-sm"
                >

                  <a
                    href={photo.src}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${photo.title} — পূর্ণ ছবি দেখুন (নতুন ট্যাব)`}
                    className="relative block aspect-[4/3] overflow-hidden bg-primary-soft"
                  >

                    <Image
                      src={photo.src}
                      alt={photo.title}
                      fill
                      unoptimized
                      loading="lazy"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover"
                    />

                  </a>

                  <div className="p-4">

                    <h2 className="break-words text-lg font-bold leading-relaxed text-primary-deep">
                      {photo.title}
                    </h2>

                    {photo.date && (

                      <p className="mt-2 text-sm text-muted-foreground">
                        {formatBanglaDate(photo.date)}
                      </p>

                    )}

                  </div>

                </article>

              ))}

            </section>

            {hasMore && (

              <div className="mt-8 text-center">

                <button
                  type="button"
                  onClick={() =>
                    setVisibleCount(
                      (previous) =>
                        previous + PAGE_SIZE,
                    )
                  }
                  className="min-h-12 rounded-xl border border-primary bg-white px-7 font-semibold text-primary transition hover:bg-primary-soft"
                >
                  আরও ছবি দেখুন
                </button>

              </div>

            )}

          </>

        )}

      </div>

    </main>
  );
}
