import { Tag, Truck } from "lucide-react";
import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { BrandPanel } from "@/components/auth/BrandPanel";
import { SignUpForm } from "@/components/auth/SignUpForm";

export const metadata: Metadata = {
  title: "Create account — URBIX",
  description: "Create your URBIX account to save addresses, track orders and unlock member offers.",
};

export default function SignUpPage() {
  return (
    <AuthShell
      switchPrompt="Already have an account?"
      switchLabel="Sign in"
      switchHref="/login"
      panel={
        <BrandPanel
          image="/images/auth/signup-brand-panel.jpg"
          tag="Welcome gift inside"
          title="Hydrate better with Urnova. Cook bolder with URBIX."
          body="Members get early access to new flavours, quick reorder and 10% off their first order."
          benefits={[
            { icon: Tag, label: "10% off first order" },
            { icon: Truck, label: "Delivery by tomorrow" },
          ]}
        />
      }
    >
      <SignUpForm />
    </AuthShell>
  );
}
