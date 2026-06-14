"use client";

import { AppShell } from "@/src/components/AppShell";
import { ProtectedRoute } from "@/src/components/ProtectedRoute";

export default function OnboardingPage() {
  return (
    <ProtectedRoute>
      <AppShell>
        <section className="rounded-3xl bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-bold text-gray-950">Onboarding</h1>
          <p className="mt-2 text-gray-600">Wedding setup questions will go here later.</p>
        </section>
      </AppShell>
    </ProtectedRoute>
  );
}
