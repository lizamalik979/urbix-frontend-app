import { ShieldCheck, Truck } from "lucide-react";
import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { BrandPanel } from "@/components/auth/BrandPanel";
import { SignInForm } from "@/components/auth/SignInForm";

export const metadata: Metadata = {
  title: "Sign in — URBIX",
  description: "Sign in to track orders, reorder your favourites and check out faster.",
};

export default function LoginPage() {
  return (
    <AuthShell
      switchPrompt="New to URBIX?"
      switchLabel="Create account"
      switchHref="/signup"
      panel={
        <BrandPanel
          image="/images/auth/signin-brand-panel.jpg"
          tag="Pure & fresh, since day one"
          title="From our kitchen to yours — masalas, namkeen & Urnova water."
          body="Sign in to pick up where you left off. Your cart and saved addresses are waiting."
          benefits={[
            { icon: Truck, label: "Free delivery above ₹499" },
            { icon: ShieldCheck, label: "Secure payments" },
          ]}
        />
      }
    >
      <SignInForm />
    </AuthShell>
  );
}
