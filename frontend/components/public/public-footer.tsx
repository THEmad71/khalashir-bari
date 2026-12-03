
import Link from "next/link";

import type {
  PublicOrganization,
} from "@/lib/api/public";

const quickLinks = [
  { label: "হোম", href: "/" },
  { label: "আয়-ব্যয়ের হিসাব", href: "/accounts" },
  { label: "আমাদের কার্যক্রম", href: "/activities" },
  { label: "গ্যালারি", href: "/gallery" },
  { label: "আমাদের সম্পর্কে", href: "/about" },
  { label: "দান করুন", href: "/donate" },
];

function safeFacebookUrl(
  value: string | null | undefined,
) {
  if (!value) return null;

  try {
    const url = new URL(value);

    const allowedHosts = [
      "facebook.com",
      "www.facebook.com",
      "m.facebook.com",
    ];

    if (
      url.protocol !== "https:" ||
      !allowedHosts.includes(url.hostname) ||
      url.username ||
      url.password ||
      url.port
    ) {
      return null;
    }

    return url.href;

  } catch {
    return null;
  }
}

export default function PublicFooter({
  organization,
}: {
  organization: PublicOrganization | null;
}) {
  const name =
    organization?.name_bn ||
    "খালাছির বাড়ি উন্নয়নমূলক সংগঠন";

  const facebookUrl = safeFacebookUrl(
    organization?.facebook_url,
  );

  const year = new Intl.DateTimeFormat("bn-BD", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
  }).format(new Date());

  const phone = organization?.contact_phone;
  const email = organization?.contact_email;

  const safePhone =
    phone && /^\+?[0-9 ()-]{5,30}$/.test(phone)
      ? phone.replace(/[ ()-]/g, "")
      : null;

  const safeEmail =
    email && /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(email)
      ? email
      : null;

  return (
    <footer className="border-t border-border bg-primary-deep text-white">

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-5 py-12 sm:grid-cols-2 lg:grid-cols-3 lg:px-8">

        {/* Organization information */}

        <div>

          <h2 className="text-xl font-bold leading-relaxed">
            {name}
          </h2>

          <p className="mt-4 max-w-sm text-base leading-8 text-green-100/80">
            মানবতার সেবায়, স্বচ্ছতার অঙ্গীকারে।
            সকলের সম্মিলিত প্রচেষ্টায় একটি সুন্দর
            ও মানবিক সমাজ গড়ে তোলাই আমাদের লক্ষ্য।
          </p>

          {facebookUrl && (
            <a
              href={facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex min-h-12 items-center rounded-xl border border-white/20 px-5 text-sm font-medium transition hover:bg-white/10"
            >
              Facebook-এ যুক্ত থাকুন
            </a>
          )}

        </div>

        {/* Quick links */}

        <div>

          <h3 className="text-lg font-semibold">
            প্রয়োজনীয় লিংক
          </h3>

          <nav
            aria-label="ফুটার মেনু"
            className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-1"
          >

            {quickLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex min-h-12 items-center text-green-100/80 transition hover:text-white"
              >
                {item.label}
              </Link>
            ))}

          </nav>

        </div>

        {/* Public contact information */}

        <div>

          <h3 className="text-lg font-semibold">
            যোগাযোগ করুন
          </h3>

          <div className="mt-5 space-y-4 text-green-100/80">

            {organization?.address && (
              <div>

                <p className="text-sm font-semibold text-white">
                  ঠিকানা
                </p>

                <p className="mt-1 whitespace-pre-wrap break-words">
                  {organization.address}
                </p>

              </div>
            )}

            {phone && (
              <div>

                <p className="text-sm font-semibold text-white">
                  মোবাইল নম্বর
                </p>

                {safePhone ? (
                  <a
                    href={`tel:${safePhone}`}
                    className="inline-flex min-h-12 items-center hover:text-white"
                  >
                    {phone}
                  </a>
                ) : (
                  <p className="break-words">{phone}</p>
                )}

              </div>
            )}

            {email && (
              <div>

                <p className="text-sm font-semibold text-white">
                  ইমেইল
                </p>

                {safeEmail ? (
                  <a
                    href={`mailto:${safeEmail}`}
                    className="inline-flex min-h-12 items-center break-all hover:text-white"
                  >
                    {email}
                  </a>
                ) : (
                  <p className="break-all">{email}</p>
                )}

              </div>
            )}

            {!organization?.address &&
              !phone &&
              !email && (
                <p className="text-sm">
                  যোগাযোগের তথ্য এখনো প্রকাশ করা হয়নি।
                </p>
              )}

          </div>

          <Link
            href="/login"
            className="mt-6 inline-flex min-h-12 items-center rounded-xl border border-white/20 px-5 text-sm transition hover:bg-white/10"
          >
            অ্যাডমিন / স্বেচ্ছাসেবক লগইন
          </Link>

        </div>

      </div>

      {/* Copyright */}

      <div className="border-t border-white/10">

        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-5 py-6 text-center text-sm text-green-100/70 md:flex-row md:text-left lg:px-8">

          <p>
            © {year} {name}।
            সর্বস্বত্ব সংরক্ষিত।
          </p>

          <p>
            স্বচ্ছতা • মানবিকতা • সম্মিলিত উন্নয়ন
          </p>

        </div>

      </div>

    </footer>
  );
}
