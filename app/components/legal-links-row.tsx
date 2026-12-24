import Link from "next/link";

/** Terms and Privacy, shown under every subscribe button. */
export function LegalLinksRow({ className = "" }: { className?: string }) {
  return (
    <p
      className={`flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs font-medium text-[#1D4ED8] ${className}`}
    >
      <Link href="/terms-of-service" className="underline underline-offset-2">
        Terms of Use
      </Link>
      <span className="text-[#94A3B8]" aria-hidden>
        ·
      </span>
      <Link href="/privacy-policy" className="underline underline-offset-2">
        Privacy Policy
      </Link>
    </p>
  );
}
