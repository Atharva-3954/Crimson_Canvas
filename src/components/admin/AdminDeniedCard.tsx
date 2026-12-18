import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { getButtonClasses } from "@/components/ui/Button";

/**
 * Friendly access-denied alert displayed when a visitor lacks admin privileges.
 */
export function AdminDeniedCard() {
  return (
    <section className="bg-white py-12 sm:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div
          role="alert"
          className="border-l-4 border-brand bg-paper p-6 sm:p-10"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert
              aria-hidden="true"
              className="mt-0.5 h-6 w-6 shrink-0 text-brand"
            />
            <div>
              <h1 className="font-heading text-2xl font-bold uppercase tracking-wide text-ink">
                Admin Access Required
              </h1>
              <p className="mt-2 max-w-xl text-sm text-ink/80 sm:text-base">
                Your account does not have administrator permissions to view the
                studio management area.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/account"
                  className={getButtonClasses({ variant: "solid" })}
                >
                  Go to My Account
                </Link>
                <Link
                  href="/"
                  className={getButtonClasses({ variant: "outline" })}
                >
                  Return Home
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
