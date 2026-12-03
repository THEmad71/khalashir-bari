
import Image from "next/image";

import { BRANDING } from "@/lib/data/branding";

export default function OrganizationLogo({
  className = "h-12 w-12",
}: {
  className?: string;
}) {
  if (BRANDING.hasLogo) {
    return (
      <div
        className={`relative shrink-0 overflow-hidden rounded-xl bg-white ${className}`}
      >
        <Image
          src={BRANDING.logoSrc}
          alt={BRANDING.nameBn}
          fill
          unoptimized
          sizes="64px"
          className="object-contain"
        />
      </div>
    );
  }

  // Temporary icon until the real logo is added.

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary ${className}`}
    >

      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-3/5 w-3/5"
        aria-hidden="true"
      >

        <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />

        <path d="m8.5 12 2.5 2.5 4.5-5" />

      </svg>

    </div>
  );
}
