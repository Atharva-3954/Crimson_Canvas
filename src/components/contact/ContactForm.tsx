"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";

interface ContactFormState {
  name: string;
  email: string;
  subject: string;
  phone: string;
  message: string;
}

const INITIAL_FORM_STATE: ContactFormState = {
  name: "",
  email: "",
  subject: "",
  phone: "",
  message: "",
};

const inputClasses =
  "mt-1.5 block w-full border border-ink/20 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink/45 focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/30";

/**
 * Demo contact form with HTML5 validation that intentionally blocks sending until backend wiring is added.
 */
export function ContactForm() {
  const [formData, setFormData] =
    useState<ContactFormState>(INITIAL_FORM_STATE);
  const [submittedDemo, setSubmittedDemo] = useState(false);

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmittedDemo(true);
    setFormData(INITIAL_FORM_STATE);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 border border-ink/10 bg-paper p-5 sm:p-8"
    >
      {submittedDemo ? (
        <div
          role="status"
          aria-live="polite"
          className="border-l-4 border-brand bg-white p-4 text-sm text-ink"
        >
          <p className="font-heading text-sm font-bold uppercase tracking-wider text-brand">
            Demo Form — Not Connected Yet
          </p>
          <p className="mt-1 text-ink/80">
            This is a portfolio preview. Your message was{" "}
            <strong>not sent</strong> because email delivery will be wired in a
            later step.
          </p>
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
            minLength={2}
            value={formData.name}
            onChange={handleChange}
            placeholder="Sample Name"
            className={inputClasses}
          />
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
            value={formData.email}
            onChange={handleChange}
            placeholder="you@example.com"
            className={inputClasses}
          />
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
            minLength={3}
            value={formData.subject}
            onChange={handleChange}
            placeholder="Commission or Artwork Inquiry"
            className={inputClasses}
          />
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
            pattern="[0-9+\-\s()]{7,20}"
            title="Enter 7 to 20 digits, spaces, +, -, or parentheses"
            value={formData.phone}
            onChange={handleChange}
            placeholder="+00 0000 000 000"
            className={inputClasses}
          />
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
          minLength={10}
          value={formData.message}
          onChange={handleChange}
          placeholder="Tell us about your space, preferred dimensions, or questions..."
          className={inputClasses}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <p className="text-xs text-ink/65">
          Portfolio preview only — submissions do not send emails yet.
        </p>
        <Button type="submit">Send Message (Demo)</Button>
      </div>
    </form>
  );
}

