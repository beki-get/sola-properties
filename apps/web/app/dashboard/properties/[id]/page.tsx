"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  CheckCircle2,
  AlertCircle,
  Upload,
  Star,
  Trash2,
  ExternalLink,
  Save,
  DollarSign,
  Users,
  Clock,
} from "lucide-react";
import { useAuth } from "../../../../context/AuthContext";
import {
  propertyApi,
  developerApi,
  propertyAuthApi,
  Property,
  PropertyImage,
  PropertyHistoryItem,
  PropertyCategory,
  PropertyLocation,
  Project,
} from "../../../../lib/api";
import { DashboardSubpageShell } from "../../components/DashboardSubpageShell";
import { Pagination, usePagination } from "../../../components/Pagination";
import styles from "../../components/workstations.module.css";

const FEATURE_OPTIONS = [
  { value: "garden", label: "Garden" },
  { value: "parking", label: "Parking" },
  { value: "balcony", label: "Balcony" },
  { value: "elevator", label: "Elevator" },
  { value: "security", label: "24/7 Security" },
  { value: "swimming_pool", label: "Swimming Pool" },
  { value: "gym", label: "Gym" },
  { value: "storage", label: "Storage" },
  { value: "furnished", label: "Furnished" },
  { value: "air_conditioning", label: "Air Conditioning" },
];

export default function SellerPropertyStudioPage() {
  const params = useParams<{ id: string }>();
  const propertyId = params?.id;
  const { user } = useAuth();
  const isDeveloper = user?.role === "developer";

  const [property, setProperty] = useState<Property | null>(null);
  const [images, setImages] = useState<PropertyImage[]>([]);
  const [history, setHistory] = useState<PropertyHistoryItem[]>([]);
  const [categories, setCategories] = useState<PropertyCategory[]>([]);
  const [locations, setLocations] = useState<PropertyLocation[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [authorizedAgents, setAuthorizedAgents] = useState<any[]>([]);
  const [approvedAgents, setApprovedAgents] = useState<any[]>([]);
  const [selectedAgentId, setSelectedAgentId] = useState("");

  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Edit Details Form
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [locationId, setLocationId] = useState("");
  const [projectId, setProjectId] = useState("");
  const [sizeSqm, setSizeSqm] = useState("");
  const [bedrooms, setBedrooms] = useState("");
  const [bathrooms, setBathrooms] = useState("");
  const [paymentPlan, setPaymentPlan] = useState<"cash" | "installment" | "mortgage">("cash");
  const [features, setFeatures] = useState<string[]>([]);
  const [savingDetails, setSavingDetails] = useState(false);

  // Quick Pricing Form
  const [priceValue, setPriceValue] = useState("");
  const [savingPrice, setSavingPrice] = useState(false);

  // Photo Upload State
  const [uploadFiles, setUploadFiles] = useState<FileList | null>(null);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [confirmDeleteImageId, setConfirmDeleteImageId] = useState<string | null>(null);

  const historyPagination = usePagination(history, 8);

  const loadAll = useCallback(async () => {
    if (!propertyId) return;
    setLoading(true);
    try {
      const [propRes, imgRes, histRes, catRes, locRes] = await Promise.all([
        propertyApi.getMyProperty(propertyId),
        propertyApi.getImages(propertyId),
        propertyApi.getHistory(propertyId),
        propertyApi.getCategories(),
        propertyApi.getLocations(),
      ]);

      const propData = propRes.data?.property || propRes.data?.data;
      if (propRes.ok && propData) {
        setProperty(propData);
        setTitle(propData.title || "");
        setDescription(propData.description || "");
        setCategoryId(propData.category_id || "");
        setLocationId(propData.location_id || "");
        setProjectId(propData.project_id || "");
        setSizeSqm(propData.size_sqm != null ? String(propData.size_sqm) : "");
        setBedrooms(propData.bedrooms != null ? String(propData.bedrooms) : "");
        setBathrooms(propData.bathrooms != null ? String(propData.bathrooms) : "");
        setPaymentPlan((propData.payment_plan as any) || "cash");
        setFeatures(Array.isArray(propData.features) ? propData.features : []);
        setPriceValue(propData.price != null ? String(propData.price) : "");
      } else {
        setFeedback({ ok: false, msg: propRes.message || "Could not load property." });
      }

      if (imgRes.ok && imgRes.data) {
        setImages(imgRes.data.images || imgRes.data.data || []);
      }
      if (histRes.ok && histRes.data) {
        setHistory(histRes.data.history || histRes.data.data || []);
      }
      if (catRes.ok && catRes.data) {
        setCategories(catRes.data.categories || catRes.data.data || []);
      }
      if (locRes.ok && locRes.data) {
        setLocations(locRes.data.locations || locRes.data.data || []);
      }

      if (user?.role === "developer") {
        const [projRes, authRes, apprRes] = await Promise.all([
          developerApi.getProjects(),
          propertyAuthApi.listAuthorizedAgents(propertyId),
          propertyAuthApi.listApprovedAgents(),
        ]);
        if (projRes.ok && projRes.data) {
          setProjects(projRes.data.projects || projRes.data.result?.projects || []);
        }
        if (authRes.ok && authRes.data) {
          setAuthorizedAgents(authRes.data.agents || authRes.data.items || authRes.data.data || []);
        }
        if (apprRes.ok && apprRes.data) {
          setApprovedAgents(apprRes.data.agents || apprRes.data.items || apprRes.data.data || []);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [propertyId, user?.role]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const toggleFeature = (feat: string) => {
    setFeatures((prev) =>
      prev.includes(feat) ? prev.filter((item) => item !== feat) : [...prev, feat]
    );
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!propertyId) return;
    setFeedback(null);
    setSavingDetails(true);
    const res = await propertyApi.updateProperty(propertyId, {
      title: title.trim(),
      description: description.trim() || null,
      category_id: categoryId,
      location_id: locationId,
      project_id: isDeveloper ? projectId || null : undefined,
      size_sqm: sizeSqm ? Number(sizeSqm) : null,
      bedrooms: bedrooms !== "" ? Number(bedrooms) : null,
      bathrooms: bathrooms !== "" ? Number(bathrooms) : null,
      payment_plan: paymentPlan,
      features,
    });
    setSavingDetails(false);
    if (res.ok) {
      setFeedback({ ok: true, msg: "Property details saved." });
      loadAll();
    } else {
      setFeedback({ ok: false, msg: res.message || "Could not update property details." });
    }
  };

  const handleUpdatePrice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!propertyId) return;
    const numeric = Number(priceValue);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setFeedback({ ok: false, msg: "Please enter a valid positive price in ETB." });
      return;
    }
    setSavingPrice(true);
    setFeedback(null);
    const res = await propertyApi.updatePricing(propertyId, { price: numeric });
    setSavingPrice(false);
    if (res.ok) {
      setFeedback({ ok: true, msg: "Price updated in ETB." });
      loadAll();
    } else {
      setFeedback({ ok: false, msg: res.message || "Could not update price." });
    }
  };

  const handleStatusChange = async (status: "inactive" | "sold") => {
    if (!propertyId) return;
    setFeedback(null);
    const res = await propertyApi.updateStatus(propertyId, { status });
    if (res.ok) {
      setFeedback({ ok: true, msg: `Property marked as ${status}.` });
      loadAll();
    } else {
      setFeedback({ ok: false, msg: res.message || "Could not change listing status." });
    }
  };

  const handleUploadImages = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!propertyId || !uploadFiles || uploadFiles.length === 0) return;
    const fd = new FormData();
    Array.from(uploadFiles).forEach((file) => fd.append("images", file));
    setUploadingPhotos(true);
    setFeedback(null);
    const res = await propertyApi.uploadImages(propertyId, fd);
    setUploadingPhotos(false);
    if (res.ok) {
      setUploadFiles(null);
      setFeedback({ ok: true, msg: "Photos uploaded successfully." });
      loadAll();
    } else {
      setFeedback({ ok: false, msg: res.message || "Could not upload photos." });
    }
  };

  const handleSetPrimary = async (imageId: string) => {
    if (!propertyId) return;
    const res = await propertyApi.setPrimaryImage(propertyId, imageId);
    if (res.ok) {
      setFeedback({ ok: true, msg: "Main photo updated." });
      loadAll();
    } else {
      setFeedback({ ok: false, msg: res.message || "Could not set main photo." });
    }
  };

  const handleDeleteImage = async (imageId: string) => {
    if (!propertyId) return;
    const res = await propertyApi.deleteImage(propertyId, imageId);
    setConfirmDeleteImageId(null);
    if (res.ok) {
      setFeedback({ ok: true, msg: "Photo deleted." });
      loadAll();
    } else {
      setFeedback({ ok: false, msg: res.message || "Could not delete photo." });
    }
  };

  const handleAuthorizeAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!propertyId || !selectedAgentId) return;
    const res = await propertyAuthApi.authorizeAgent(propertyId, selectedAgentId);
    if (res.ok) {
      setSelectedAgentId("");
      setFeedback({ ok: true, msg: "Agent authorized for this listing." });
      loadAll();
    } else {
      setFeedback({ ok: false, msg: res.message || "Could not authorize agent." });
    }
  };

  const handleRevokeAgent = async (agentId: string) => {
    if (!propertyId) return;
    const res = await propertyAuthApi.revokeAgent(propertyId, agentId);
    if (res.ok) {
      setFeedback({ ok: true, msg: "Agent access removed." });
      loadAll();
    } else {
      setFeedback({ ok: false, msg: res.message || "Could not remove agent access." });
    }
  };

  return (
    <DashboardSubpageShell
      title={property ? property.title : "Property Studio"}
      subtitle="Manage listing details, ETB price, photos, and history."
      allowedRoles={["agent", "developer"]}
    >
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
        <div className={styles.sectionCard}>
          <div className={styles.emptyBlock}>Loading property workspace...</div>
        </div>
      ) : !property ? (
        <div className={styles.sectionCard}>
          <div className={styles.emptyBlock}>Property listing not found or unavailable.</div>
        </div>
      ) : (
        <div className={styles.workstationWrapper}>
          {/* Status & Quick Actions Bar */}
          <div className={styles.sectionCard} style={{ padding: 20 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 12,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                <span
                  className={`${styles.badge} ${
                    property.status === "active"
                      ? styles.badgeActive
                      : property.status === "pending_approval"
                      ? styles.badgePending
                      : property.status === "rejected"
                      ? styles.badgeRejected
                      : styles.badgeDraft
                  }`}
                >
                  {property.status.replace(/_/g, " ")}
                </span>
                <span style={{ fontSize: "0.85rem", color: "#4b5563" }}>
                  Listed Price: <strong>{Number(property.price).toLocaleString()} ETB</strong>
                </span>
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <Link href={`/properties/${property.id}`} className={styles.actionBtnSecondary}>
                  <ExternalLink size={14} />
                  <span>View Public Page</span>
                </Link>
                {property.status === "active" && (
                  <>
                    <button
                      type="button"
                      className={styles.actionBtnSecondary}
                      onClick={() => handleStatusChange("inactive")}
                    >
                      Pause Listing
                    </button>
                    <button
                      type="button"
                      className={styles.actionBtnPrimary}
                      onClick={() => handleStatusChange("sold")}
                    >
                      Mark Sold
                    </button>
                  </>
                )}
              </div>
            </div>

            {property.rejection_reason && (
              <div
                style={{
                  marginTop: 14,
                  padding: "10px 14px",
                  background: "#fef2f2",
                  border: "1px solid #fecaca",
                  color: "#991b1b",
                  fontSize: "0.84rem",
                }}
              >
                <strong>Review Feedback:</strong> {property.rejection_reason}
              </div>
            )}
          </div>

          {/* Quick Price Section */}
          <div className={styles.sectionCard}>
            <div className={styles.sectionHeader}>
              <div>
                <h2 className={styles.sectionTitle}>Price Update</h2>
                <p className={styles.sectionSubtitle}>
                  Update the asking price in Ethiopian Birr (ETB). Price changes are saved in history.
                </p>
              </div>
              <DollarSign size={20} color="#6b7280" />
            </div>

            {property.status !== "active" ? (
              <div className={styles.emptyBlock}>
                Asking price updates are available while a listing status is <strong>active</strong>.
              </div>
            ) : (
              <form
                onSubmit={handleUpdatePrice}
                style={{ display: "flex", gap: 12, alignItems: "flex-end", flexWrap: "wrap" }}
              >
                <div style={{ flex: "1 1 260px" }}>
                  <label className={styles.formLabel}>Asking Price (ETB)</label>
                  <input
                    type="number"
                    min={1}
                    required
                    className={styles.formInput}
                    value={priceValue}
                    onChange={(e) => setPriceValue(e.target.value)}
                  />
                </div>
                <button type="submit" disabled={savingPrice} className={styles.actionBtnPrimary}>
                  <Save size={14} />
                  <span>{savingPrice ? "Updating..." : "Update Price"}</span>
                </button>
              </form>
            )}
          </div>

          {/* Photo Gallery Section */}
          <div className={styles.sectionCard}>
            <div className={styles.sectionHeader}>
              <div>
                <h2 className={styles.sectionTitle}>Property Photos ({images.length})</h2>
                <p className={styles.sectionSubtitle}>
                  Upload high-quality photos and choose which one shows first on search cards.
                </p>
              </div>
            </div>

            <form
              onSubmit={handleUploadImages}
              style={{
                display: "flex",
                gap: 12,
                alignItems: "center",
                flexWrap: "wrap",
                marginBottom: 20,
                padding: 14,
                background: "#f9fafb",
                border: "1px dashed #d1d5db",
              }}
            >
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setUploadFiles(e.target.files)}
              />
              <button
                type="submit"
                disabled={uploadingPhotos || !uploadFiles || uploadFiles.length === 0}
                className={styles.actionBtnPrimary}
              >
                <Upload size={14} />
                <span>{uploadingPhotos ? "Uploading..." : "Upload Photos"}</span>
              </button>
            </form>

            {images.length === 0 ? (
              <div className={styles.emptyBlock}>
                No photos uploaded yet. Upload your first photo above.
              </div>
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
                  gap: 16,
                }}
              >
                {images.map((img) => {
                  const src = img.url || img.image_url || "";
                  return (
                    <div
                      key={img.id}
                      style={{
                        border: img.is_primary ? "2px solid #000000" : "1px solid #e5e7eb",
                        background: "#ffffff",
                        display: "flex",
                        flexDirection: "column",
                      }}
                    >
                      <div style={{ height: 150, background: "#f3f4f6", position: "relative" }}>
                        {src ? (
                          <img
                            src={src}
                            alt={img.original_filename || "Property photo"}
                            style={{ width: "100%", height: "100%", objectFit: "cover" }}
                          />
                        ) : (
                          <div
                            style={{
                              height: "100%",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              color: "#9ca3af",
                              fontSize: "0.78rem",
                            }}
                          >
                            Photo preview unavailable
                          </div>
                        )}
                        {img.is_primary && (
                          <span
                            style={{
                              position: "absolute",
                              top: 8,
                              left: 8,
                              background: "#000000",
                              color: "#ffffff",
                              fontSize: "0.68rem",
                              fontWeight: 800,
                              padding: "3px 8px",
                              textTransform: "uppercase",
                            }}
                          >
                            Main Photo
                          </span>
                        )}
                      </div>

                      <div
                        style={{
                          padding: 10,
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        {!img.is_primary ? (
                          <button
                            type="button"
                            className={styles.actionBtnSecondary}
                            style={{ padding: "4px 8px", fontSize: "0.72rem" }}
                            onClick={() => handleSetPrimary(img.id)}
                          >
                            <Star size={12} />
                            <span>Set Main</span>
                          </button>
                        ) : (
                          <span style={{ fontSize: "0.74rem", fontWeight: 700, color: "#065f46" }}>
                            Primary
                          </span>
                        )}

                        {confirmDeleteImageId === img.id ? (
                          <div style={{ display: "flex", gap: 4 }}>
                            <button
                              type="button"
                              className={styles.actionBtnDanger}
                              style={{ padding: "4px 8px", fontSize: "0.7rem" }}
                              onClick={() => handleDeleteImage(img.id)}
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              className={styles.actionBtnSecondary}
                              style={{ padding: "4px 8px", fontSize: "0.7rem" }}
                              onClick={() => setConfirmDeleteImageId(null)}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className={styles.actionBtnDanger}
                            style={{ padding: "4px 8px", fontSize: "0.72rem" }}
                            onClick={() => setConfirmDeleteImageId(img.id)}
                          >
                            <Trash2 size={12} />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Edit Details Form */}
          <div className={styles.sectionCard}>
            <div className={styles.sectionHeader}>
              <div>
                <h2 className={styles.sectionTitle}>Property Details</h2>
                <p className={styles.sectionSubtitle}>
                  Update room counts, size, neighborhood, description, and features.
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveDetails}>
              <div className={styles.formField}>
                <label className={styles.formLabel}>Property Title</label>
                <input
                  type="text"
                  required
                  className={styles.formInput}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className={styles.formField}>
                <label className={styles.formLabel}>Description</label>
                <textarea
                  rows={4}
                  className={styles.formTextarea}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className={styles.formGrid}>
                <div className={styles.formField}>
                  <label className={styles.formLabel}>Category</label>
                  <select
                    required
                    className={styles.formSelect}
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                  >
                    <option value="">Select category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.formField}>
                  <label className={styles.formLabel}>Location</label>
                  <select
                    required
                    className={styles.formSelect}
                    value={locationId}
                    onChange={(e) => setLocationId(e.target.value)}
                  >
                    <option value="">Select location</option>
                    {locations.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                        {l.sub_city ? ` (${l.sub_city})` : ""}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {isDeveloper && (
                <div className={styles.formField}>
                  <label className={styles.formLabel}>Development Project (Optional)</label>
                  <select
                    className={styles.formSelect}
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                  >
                    <option value="">Standalone Listing</option>
                    {projects.map((proj) => (
                      <option key={proj.id} value={proj.id}>
                        {proj.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className={styles.formGrid} style={{ gridTemplateColumns: "1fr 1fr 1fr 1fr" }}>
                <div className={styles.formField}>
                  <label className={styles.formLabel}>Size (m²)</label>
                  <input
                    type="number"
                    min={1}
                    className={styles.formInput}
                    value={sizeSqm}
                    onChange={(e) => setSizeSqm(e.target.value)}
                  />
                </div>
                <div className={styles.formField}>
                  <label className={styles.formLabel}>Bedrooms</label>
                  <input
                    type="number"
                    min={0}
                    className={styles.formInput}
                    value={bedrooms}
                    onChange={(e) => setBedrooms(e.target.value)}
                  />
                </div>
                <div className={styles.formField}>
                  <label className={styles.formLabel}>Bathrooms</label>
                  <input
                    type="number"
                    min={0}
                    className={styles.formInput}
                    value={bathrooms}
                    onChange={(e) => setBathrooms(e.target.value)}
                  />
                </div>
                <div className={styles.formField}>
                  <label className={styles.formLabel}>Payment Plan</label>
                  <select
                    className={styles.formSelect}
                    value={paymentPlan}
                    onChange={(e) => setPaymentPlan(e.target.value as any)}
                  >
                    <option value="cash">Cash</option>
                    <option value="installment">Installment</option>
                    <option value="mortgage">Mortgage</option>
                  </select>
                </div>
              </div>

              <div className={styles.formField}>
                <label className={styles.formLabel}>Features</label>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {FEATURE_OPTIONS.map((f) => {
                    const active = features.includes(f.value);
                    return (
                      <button
                        key={f.value}
                        type="button"
                        onClick={() => toggleFeature(f.value)}
                        style={{
                          padding: "6px 12px",
                          border: active ? "2px solid #000000" : "1px solid #d1d5db",
                          background: active ? "#000000" : "#ffffff",
                          color: active ? "#ffffff" : "#111827",
                          fontSize: "0.78rem",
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

              {property.status === "draft" || property.status === "pending_approval" ? (
                <button type="submit" disabled={savingDetails} className={styles.actionBtnPrimary}>
                  <Save size={14} />
                  <span>{savingDetails ? "Saving..." : "Save Changes"}</span>
                </button>
              ) : (
                <p style={{ margin: 0, fontSize: "0.84rem", color: "#6b7280" }}>
                  Property details are locked once approved or sold. You can still manage photos
                  {property.status === "active" ? " and update the price above." : "."}
                </p>
              )}
            </form>
          </div>

          {/* Developer Agent Authorizations */}
          {isDeveloper && (
            <div className={styles.sectionCard}>
              <div className={styles.sectionHeader}>
                <div>
                  <h2 className={styles.sectionTitle}>Authorized Agents for This Property</h2>
                  <p className={styles.sectionSubtitle}>
                    Allow approved real estate agents to market this specific listing or revoke access.
                  </p>
                </div>
                <Users size={20} color="#6b7280" />
              </div>

              <form
                onSubmit={handleAuthorizeAgent}
                style={{ display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap" }}
              >
                <select
                  className={styles.formSelect}
                  style={{ flex: "1 1 280px" }}
                  value={selectedAgentId}
                  onChange={(e) => setSelectedAgentId(e.target.value)}
                >
                  <option value="">Choose an approved agent...</option>
                  {approvedAgents.map((a: any) => (
                    <option key={a.id || a.user_id} value={a.id || a.user_id}>
                      {a.full_name || a.email} {a.agency_name ? `(${a.agency_name})` : ""}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={!selectedAgentId}
                  className={styles.actionBtnPrimary}
                >
                  Allow Agent
                </button>
              </form>

              {authorizedAgents.length === 0 ? (
                <div className={styles.emptyBlock}>No external agents authorized for this property.</div>
              ) : (
                <div className={styles.tableResponsive}>
                  <table className={styles.dataTable}>
                    <thead>
                      <tr>
                        <th className={styles.tableTh}>Agent Name</th>
                        <th className={styles.tableTh}>Email</th>
                        <th className={styles.tableTh}>Status</th>
                        <th className={styles.tableTh}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {authorizedAgents.map((a: any) => (
                        <tr key={a.agent_id || a.id} className={styles.tableRow}>
                          <td className={styles.tableTd}>
                            <strong>{a.agent_name || a.full_name || "Agent"}</strong>
                          </td>
                          <td className={styles.tableTd}>{a.agent_email || a.email || "—"}</td>
                          <td className={styles.tableTd}>
                            <span
                              className={`${styles.badge} ${
                                a.status === "revoked" ? styles.badgeRejected : styles.badgeActive
                              }`}
                            >
                              {a.status || "active"}
                            </span>
                          </td>
                          <td className={styles.tableTd}>
                            {a.status !== "revoked" && (
                              <button
                                type="button"
                                className={styles.actionBtnDanger}
                                onClick={() => handleRevokeAgent(a.agent_id || a.id)}
                              >
                                Remove Access
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Property History */}
          <div className={styles.sectionCard}>
            <div className={styles.sectionHeader}>
              <div>
                <h2 className={styles.sectionTitle}>Listing Activity & Price History</h2>
                <p className={styles.sectionSubtitle}>
                  Chronological record of updates and price adjustments on this property.
                </p>
              </div>
              <Clock size={20} color="#6b7280" />
            </div>

            {history.length === 0 ? (
              <div className={styles.emptyBlock}>No activity recorded yet.</div>
            ) : (
              <>
                <div className={styles.tableResponsive}>
                  <table className={styles.dataTable}>
                    <thead>
                      <tr>
                        <th className={styles.tableTh}>Change</th>
                        <th className={styles.tableTh}>Previous Price</th>
                        <th className={styles.tableTh}>New Price</th>
                        <th className={styles.tableTh}>Notes</th>
                        <th className={styles.tableTh}>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {historyPagination.pagedItems.map((h) => (
                        <tr key={h.id} className={styles.tableRow}>
                          <td className={styles.tableTd}>
                            <strong>{(h.change_type || "update").replace(/_/g, " ")}</strong>
                          </td>
                          <td className={styles.tableTd}>
                            {h.old_price != null ? `${Number(h.old_price).toLocaleString()} ETB` : "—"}
                          </td>
                          <td className={styles.tableTd}>
                            {h.new_price != null ? `${Number(h.new_price).toLocaleString()} ETB` : "—"}
                          </td>
                          <td className={styles.tableTd}>{h.notes || "—"}</td>
                          <td className={styles.tableTd}>
                            {new Date(h.created_at).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Pagination
                  currentPage={historyPagination.page}
                  totalItems={historyPagination.totalItems}
                  pageSize={historyPagination.pageSize}
                  onPageChange={historyPagination.setPage}
                  itemName="history entries"
                />
              </>
            )}
          </div>
        </div>
      )}
    </DashboardSubpageShell>
  );
}
