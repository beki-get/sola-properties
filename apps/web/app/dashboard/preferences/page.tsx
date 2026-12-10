"use client";

import React from "react";
import { DashboardSubpageShell } from "../components/DashboardSubpageShell";
import { BuyerPreferencesPanel } from "../components/BuyerPreferencesPanel";

export default function BuyerPreferencesPage() {
  return (
    <DashboardSubpageShell
      title="Home Search Preferences"
      subtitle="Choose your ideal areas, property types, and ETB price range."
      allowedRoles={["buyer"]}
    >
      <BuyerPreferencesPanel />
    </DashboardSubpageShell>
  );
}
