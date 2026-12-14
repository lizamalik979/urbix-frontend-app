import { ShieldCheck, Truck } from "lucide-react";
import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { BrandPanel } from "@/components/auth/BrandPanel";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Forgot password — URBIX",
  description: "Get a link to reset your URBIX account password.",
};

export default function ForgotPasswordPage() {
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
      <ForgotPasswordForm />
    </AuthShell>
  );
}
