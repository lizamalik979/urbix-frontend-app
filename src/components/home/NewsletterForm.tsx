"use client";

import { useState } from "react";

/**
 * Newsletter signup. Not yet wired to a backend — submitting just confirms
 * locally. Hook up the subscribe endpoint / Server Action when it exists.
 */
export function NewsletterForm() {
  const [submitted, setSubmitted] = useState(false);

  if (submitted) {
    return (
      <p role="status" className="pt-5 text-base leading-[52px] font-semibold text-rust">
        Thanks! Check your inbox to confirm your subscription.
      </p>
    );
  }

  return (
    <form
      className="flex flex-col gap-2.5 pt-5 sm:flex-row sm:items-center"
      onSubmit={(e) => {
        e.preventDefault();
        setSubmitted(true);
      }}
    >
      <label htmlFor="newsletter-email" className="sr-only">
        Email address
      </label>
      <input
        id="newsletter-email"
        type="email"
        name="email"
        required
        autoComplete="email"
        placeholder="Enter your email"
        className="h-[52px] min-w-0 rounded-full sm:flex-1 bg-white px-[22px] text-[15px] leading-[22.5px] placeholder:text-espresso focus:ring-2 focus:ring-rust focus:outline-none"
      />
      <button
        type="submit"
        className="h-12 shrink-0 rounded-full bg-rust px-6 text-base leading-6 font-semibold text-white drop-shadow-[0px_4px_7px_rgba(0,0,0,0.12)] transition-colors hover:bg-brown"
      >
        Subscribe →
      </button>
    </form>
  );
}
