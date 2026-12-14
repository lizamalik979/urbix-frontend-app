import { ShieldCheck, Truck } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { BrandPanel } from "@/components/auth/BrandPanel";
import { FormHeading } from "@/components/auth/FormParts";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = {
  title: "Set a new password — URBIX",
  description: "Choose a new password for your URBIX account.",
  // The URL carries a one-time reset token: don't hand it to other sites, and keep it out of search results
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

/** Opened from the password reset email: /reset-password?token=… (the API builds the link from FRONTEND_URL). */
export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  // Read inside the Suspense boundary, so the rest of the page stays in the static shell
  const token = searchParams.then(({ token }) => (typeof token === "string" ? token : null));

  return (
    <AuthShell
      switchPrompt="Remembered it?"
      switchLabel="Sign in"
      switchHref="/login"
      panel={
        <BrandPanel
          image="/images/auth/signin-brand-panel.jpg"
          tag="Pure & fresh, since day one"
          title="From our kitchen to yours — masalas, namkeen & Urnova water."
          body="We’ll get you back in. Your cart and saved addresses are waiting."
          benefits={[
            { icon: Truck, label: "Free delivery above ₹499" },
            { icon: ShieldCheck, label: "Secure payments" },
          ]}
        />
      }
    >
      <div className="flex flex-col gap-7">
        <FormHeading
          eyebrow="ACCOUNT HELP"
          title="Set a new password"
          description="Choose a password you don’t use anywhere else."
        />
        <Suspense>
          <ResetPasswordForm token={token} />
        </Suspense>
      </div>
    </AuthShell>
  );
}
