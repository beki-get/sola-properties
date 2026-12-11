"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, AlertCircle, Sliders, Save } from "lucide-react";
import {
  buyerApi,
  propertyApi,
  PropertyCategory,
  PropertyLocation,
  BuyerPreferencesInput,
} from "../../../lib/api";
import styles from "./workstations.module.css";

const FEATURE_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "garden", label: "Garden" },
  { value: "parking", label: "Parking" },
  { value: "balcony", label: "Balcony" },
  { value: "elevator", label: "Elevator" },
  { value: "security", label: "24/7 Security" },
  { value: "swimming_pool", label: "Swimming Pool" },
  { value: "gym", label: "Gym" },
  { value: "storage", label: "Storage Room" },
  { value: "furnished", label: "Furnished" },
  { value: "air_conditioning", label: "Air Conditioning" },
];

export function BuyerPreferencesPanel() {
  const [categories, setCategories] = useState<PropertyCategory[]>([]);
  const [locations, setLocations] = useState<PropertyLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const [budgetMin, setBudgetMin] = useState<string>("");
  const [budgetMax, setBudgetMax] = useState<string>("");
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [locationIds, setLocationIds] = useState<string[]>([]);
  const [features, setFeatures] = useState<string[]>([]);
  const [minSizeSqm, setMinSizeSqm] = useState<string>("");
  const [minBedrooms, setMinBedrooms] = useState<string>("");
  const [paymentPreference, setPaymentPreference] = useState<
    "" | "cash" | "installment" | "mortgage"
  >("");

  useEffect(() => {
    let active = true;
    Promise.all([
      propertyApi.getCategories(),
      propertyApi.getLocations(),
      buyerApi.getPreferences(),
    ])
      .then(([catRes, locRes, prefRes]) => {
        if (!active) return;
        if (catRes.ok && catRes.data) {
          setCategories(catRes.data.categories || catRes.data.data || []);
        }
        if (locRes.ok && locRes.data) {
          setLocations(locRes.data.locations || locRes.data.data || []);
        }
        if (prefRes.ok && prefRes.data) {
          const prefs = (prefRes.data.preferences || prefRes.data.data || prefRes.data) as any;
          if (prefs && typeof prefs === "object") {
            if (prefs.budget_min != null) setBudgetMin(String(Number(prefs.budget_min)));
            if (prefs.budget_max != null) setBudgetMax(String(Number(prefs.budget_max)));
            if (Array.isArray(prefs.category_ids)) setCategoryIds(prefs.category_ids);
            if (Array.isArray(prefs.location_ids)) setLocationIds(prefs.location_ids);
            if (Array.isArray(prefs.features)) setFeatures(prefs.features);
            if (prefs.min_size_sqm != null) setMinSizeSqm(String(Number(prefs.min_size_sqm)));
            if (prefs.min_bedrooms != null) setMinBedrooms(String(prefs.min_bedrooms));
            if (prefs.payment_preference) setPaymentPreference(prefs.payment_preference);
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const toggleItem = (list: string[], id: string, setter: (next: string[]) => void) => {
    if (list.includes(id)) {
      setter(list.filter((item) => item !== id));
    } else {
      setter([...list, id]);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const parsedMin = budgetMin.trim() ? Number(budgetMin) : null;
    const parsedMax = budgetMax.trim() ? Number(budgetMax) : null;
    if (parsedMin !== null && (!Number.isFinite(parsedMin) || parsedMin < 0)) {
      setFeedback({ ok: false, msg: "Minimum budget must be 0 or higher." });
      return;
    }
    if (parsedMax !== null && (!Number.isFinite(parsedMax) || parsedMax < 0)) {
      setFeedback({ ok: false, msg: "Maximum budget must be 0 or higher." });
      return;
    }
    if (parsedMin !== null && parsedMax !== null && parsedMin > parsedMax) {
      setFeedback({ ok: false, msg: "Minimum budget cannot be higher than maximum budget." });
      return;
    }

    const parsedSize = minSizeSqm.trim() ? Number(minSizeSqm) : null;
    if (parsedSize !== null && (!Number.isFinite(parsedSize) || parsedSize <= 0)) {
      setFeedback({ ok: false, msg: "Minimum area must be greater than 0 m²." });
      return;
    }

    const parsedBeds = minBedrooms.trim() ? Number(minBedrooms) : null;
    if (parsedBeds !== null && (!Number.isInteger(parsedBeds) || parsedBeds <= 0)) {
      setFeedback({ ok: false, msg: "Minimum bedrooms must be at least 1." });
      return;
    }

    const payload: BuyerPreferencesInput = {
      budget_min: parsedMin,
      budget_max: parsedMax,
      category_ids: categoryIds,
      location_ids: locationIds,
      features: features as BuyerPreferencesInput["features"],
      min_size_sqm: parsedSize,
      min_bedrooms: parsedBeds,
      payment_preference: paymentPreference || null,
    };

    setSaving(true);
    const res = await buyerApi.updatePreferences(payload);
    setSaving(false);

    if (res.ok) {
      setFeedback({
        ok: true,
        msg: "Your home preferences have been saved. Recommendations will use these settings.",
      });
    } else {
      setFeedback({ ok: false, msg: res.message || "Could not save preferences." });
    }
  };

  return (
    <div className={styles.sectionCard}>
      <div className={styles.sectionHeader}>
        <div>
          <h2 className={styles.sectionTitle}>Home Search Preferences</h2>
          <p className={styles.sectionSubtitle}>
            Tell us your budget, areas, and must-have features so we can suggest better homes.
          </p>
        </div>
        <Sliders size={20} color="#6b7280" />
      </div>

      {feedback && (
        <div
          style={{
            padding: "12px 16px",
            backgroundColor: feedback.ok ? "#ecfdf5" : "#fef2f2",
            border: `1px solid ${feedback.ok ? "#10b981" : "#ef4444"}`,
            color: feedback.ok ? "#065f46" : "#991b1b",
            fontSize: "0.85rem",
            fontWeight: 700,
            display: "flex",
            alignItems: "center",
            gap: 8,
            marginBottom: 20,
          }}
        >
          {feedback.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{feedback.msg}</span>
        </div>
      )}

      {loading ? (
        <div className={styles.emptyBlock}>Loading your saved preferences...</div>
      ) : (
        <form onSubmit={handleSave}>
          <div className={styles.formGrid}>
            <div className={styles.formField}>
              <label className={styles.formLabel}>Minimum Budget (ETB)</label>
              <input
                type="number"
                min={0}
                placeholder="e.g. 2,000,000"
                className={styles.formInput}
                value={budgetMin}
                onChange={(e) => setBudgetMin(e.target.value)}
              />
            </div>

            <div className={styles.formField}>
              <label className={styles.formLabel}>Maximum Budget (ETB)</label>
              <input
                type="number"
                min={0}
                placeholder="e.g. 15,000,000"
                className={styles.formInput}
                value={budgetMax}
                onChange={(e) => setBudgetMax(e.target.value)}
              />
            </div>
          </div>

          <div className={styles.formGrid} style={{ gridTemplateColumns: "1fr 1fr 1fr" }}>
            <div className={styles.formField}>
              <label className={styles.formLabel}>Minimum Size (m²)</label>
              <input
                type="number"
                min={1}
                placeholder="e.g. 100"
                className={styles.formInput}
                value={minSizeSqm}
                onChange={(e) => setMinSizeSqm(e.target.value)}
              />
            </div>

            <div className={styles.formField}>
              <label className={styles.formLabel}>Minimum Bedrooms</label>
              <input
                type="number"
                min={1}
                step={1}
                placeholder="e.g. 2"
                className={styles.formInput}
                value={minBedrooms}
                onChange={(e) => setMinBedrooms(e.target.value)}
              />
            </div>

            <div className={styles.formField}>
              <label className={styles.formLabel}>Payment Plan</label>
              <select
                className={styles.formSelect}
                value={paymentPreference}
                onChange={(e) => setPaymentPreference(e.target.value as any)}
              >
                <option value="">Any payment option</option>
                <option value="cash">Cash</option>
                <option value="installment">Installment</option>
                <option value="mortgage">Mortgage</option>
              </select>
            </div>
          </div>

          <div className={styles.formField}>
            <label className={styles.formLabel}>Property Types</label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {categories.length === 0 ? (
                <span style={{ fontSize: "0.82rem", color: "#9ca3af" }}>
                  No categories available right now.
                </span>
              ) : (
                categories.map((cat) => {
                  const selected = categoryIds.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => toggleItem(categoryIds, cat.id, setCategoryIds)}
                      style={{
                        padding: "7px 14px",
                        border: selected ? "2px solid #000000" : "1px solid #d1d5db",
                        background: selected ? "#000000" : "#ffffff",
                        color: selected ? "#ffffff" : "#111827",
                        fontSize: "0.8rem",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      {cat.name}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className={styles.formField}>
            <label className={styles.formLabel}>Preferred Locations / Areas</label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {locations.length === 0 ? (
                <span style={{ fontSize: "0.82rem", color: "#9ca3af" }}>
                  No areas available right now.
                </span>
              ) : (
                locations.map((loc) => {
                  const selected = locationIds.includes(loc.id);
                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => toggleItem(locationIds, loc.id, setLocationIds)}
                      style={{
                        padding: "7px 14px",
                        border: selected ? "2px solid #000000" : "1px solid #d1d5db",
                        background: selected ? "#000000" : "#ffffff",
                        color: selected ? "#ffffff" : "#111827",
                        fontSize: "0.8rem",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      {loc.name}
                      {loc.sub_city ? ` (${loc.sub_city})` : ""}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className={styles.formField}>
            <label className={styles.formLabel}>Must-Have Features</label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {FEATURE_OPTIONS.map((f) => {
                const selected = features.includes(f.value);
                return (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => toggleItem(features, f.value, setFeatures)}
                    style={{
                      padding: "7px 14px",
                      border: selected ? "2px solid #000000" : "1px solid #d1d5db",
                      background: selected ? "#000000" : "#ffffff",
                      color: selected ? "#ffffff" : "#111827",
                      fontSize: "0.8rem",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ marginTop: 24, display: "flex", justifyContent: "flex-end" }}>
            <button
              type="submit"
              disabled={saving}
              className={styles.actionBtnPrimary}
              style={{ padding: "12px 24px" }}
            >
              <Save size={15} />
              <span>{saving ? "Saving..." : "Save Preferences"}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
