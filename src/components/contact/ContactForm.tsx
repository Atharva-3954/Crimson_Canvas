"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type {
  ContactApiResponse,
  ContactFieldName,
} from "@/lib/contact-validation";

interface ContactFormValues {
  name: string;
  email: string;
  subject: string;
  phone: string;
  message: string;
  company: string;
}

const INITIAL_FORM_VALUES: ContactFormValues = {
  name: "",
  email: "",
  subject: "",
  phone: "",
  message: "",
  company: "",
};

const CONTACT_TIMEOUT_MS = 15_000;

const inputClasses =
  "mt-1.5 block w-full border border-ink/20 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink/45 focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 disabled:opacity-60";

/**
 * Contact inquiry form submitting to /api/contact with Zod validation, honeypot, and rate limiting.
 */
export function ContactForm() {
  const [formData, setFormData] =
    useState<ContactFormValues>(INITIAL_FORM_VALUES);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<ContactFieldName, string>>
  >({});

  const abortRef = useRef<AbortController | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearPendingRequest = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    abortRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      clearPendingRequest();
      setIsSubmitting(false);
    };
  }, [clearPendingRequest]);

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setSuccessMessage(null);
    setFormError(null);
    setFieldErrors({});
    clearPendingRequest();

    const controller = new AbortController();
    abortRef.current = controller;
    let timedOut = false;

    timeoutRef.current = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, CONTACT_TIMEOUT_MS);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
        signal: controller.signal,
      });

      const data = (await response.json().catch(() => null)) as
        | ContactApiResponse
        | null;

      clearPendingRequest();

      if (!response.ok || !data?.ok) {
        setFormError(
          data?.error ?? "Unable to send your message right now. Please try again."
        );
        setFieldErrors(data?.fieldErrors ?? {});
        setIsSubmitting(false);
        return;
      }

      setFormData(INITIAL_FORM_VALUES);
      setSuccessMessage(
        data.message ??
          "Thank you for reaching out! Your message has been received."
      );
      setIsSubmitting(false);
    } catch (err) {
      clearPendingRequest();
      if (
        timedOut ||
        (err instanceof DOMException && err.name === "AbortError")
      ) {
        setFormError("Sending timed out. Please check your connection and try again.");
      } else {
        setFormError("Network error while sending your message. Please try again.");
      }
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="relative space-y-5 border border-ink/10 bg-paper p-5 sm:p-8"
    >
      {/* Hidden honeypot field to catch automated spam bots */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
      >
        <label htmlFor="contact-company">Company</label>
        <input
          id="contact-company"
          name="company"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={formData.company}
          onChange={handleChange}
        />
      </div>

      {successMessage ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-start gap-2.5 border-l-4 border-emerald-600 bg-emerald-50 p-4 text-sm text-emerald-950"
        >
          <CheckCircle2
            className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
            aria-hidden="true"
          />
          <p className="font-medium">{successMessage}</p>
        </div>
      ) : null}

      {formError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 border-l-4 border-brand bg-white p-4 text-sm text-ink"
        >
          <AlertCircle
            className="mt-0.5 h-5 w-5 shrink-0 text-brand"
            aria-hidden="true"
          />
          <p className="font-medium">{formError}</p>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="contact-name"
            className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
          >
            Your Name *
          </label>
          <input
            id="contact-name"
            name="name"
            type="text"
            required
            maxLength={80}
            disabled={isSubmitting}
            value={formData.name}
            onChange={handleChange}
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={fieldErrors.name ? "contact-name-error" : undefined}
            placeholder="Your full name"
            className={inputClasses}
          />
          {fieldErrors.name ? (
            <p
              id="contact-name-error"
              className="mt-1 text-xs font-medium text-brand"
            >
              {fieldErrors.name}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="contact-email"
            className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
          >
            Email Address *
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            required
            maxLength={254}
            disabled={isSubmitting}
            value={formData.email}
            onChange={handleChange}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={
              fieldErrors.email ? "contact-email-error" : undefined
            }
            placeholder="you@example.com"
            className={inputClasses}
          />
          {fieldErrors.email ? (
            <p
              id="contact-email-error"
              className="mt-1 text-xs font-medium text-brand"
            >
              {fieldErrors.email}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="contact-subject"
            className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
          >
            Subject *
          </label>
          <input
            id="contact-subject"
            name="subject"
            type="text"
            required
            maxLength={120}
            disabled={isSubmitting}
            value={formData.subject}
            onChange={handleChange}
            aria-invalid={Boolean(fieldErrors.subject)}
            aria-describedby={
              fieldErrors.subject ? "contact-subject-error" : undefined
            }
            placeholder="Commission or Artwork Inquiry"
            className={inputClasses}
          />
          {fieldErrors.subject ? (
            <p
              id="contact-subject-error"
              className="mt-1 text-xs font-medium text-brand"
            >
              {fieldErrors.subject}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="contact-phone"
            className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
          >
            Phone Number
          </label>
          <input
            id="contact-phone"
            name="phone"
            type="tel"
            maxLength={20}
            disabled={isSubmitting}
            value={formData.phone}
            onChange={handleChange}
            aria-invalid={Boolean(fieldErrors.phone)}
            aria-describedby={
              fieldErrors.phone ? "contact-phone-error" : undefined
            }
            placeholder="Optional"
            className={inputClasses}
          />
          {fieldErrors.phone ? (
            <p
              id="contact-phone-error"
              className="mt-1 text-xs font-medium text-brand"
            >
              {fieldErrors.phone}
            </p>
          ) : null}
        </div>
      </div>

      <div>
        <label
          htmlFor="contact-message"
          className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
        >
          Message *
        </label>
        <textarea
          id="contact-message"
          name="message"
          rows={5}
          required
          maxLength={2000}
          disabled={isSubmitting}
          value={formData.message}
          onChange={handleChange}
          aria-invalid={Boolean(fieldErrors.message)}
          aria-describedby={
            fieldErrors.message ? "contact-message-error" : undefined
          }
          placeholder="Tell us about your space, preferred dimensions, or questions..."
          className={inputClasses}
        />
        {fieldErrors.message ? (
          <p
            id="contact-message-error"
            className="mt-1 text-xs font-medium text-brand"
          >
            {fieldErrors.message}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <p className="text-xs text-ink/65">
          We typically respond within 1–2 business days.
        </p>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Sending..." : "Send Message"}
        </Button>
      </div>
    </form>
  );
}
