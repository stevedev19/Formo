import type { Metadata } from "next";
import AppOnboarding from "@/components/onboarding/AppOnboarding";

export const metadata: Metadata = { title: "Get started · Formo" };

export default function OnboardingPage() {
  return <AppOnboarding />;
}
