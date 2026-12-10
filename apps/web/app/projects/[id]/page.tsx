"use client";

import React, { useState, useEffect, use } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  MapPin,
  Building2,
  ShieldCheck,
  Calendar,
  Layers,
  Send,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Sparkles,
  Compass,
  Check,
} from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import {
  adminApi,
  developerApi,
  publicProjectApi,
  referralApi,
  Project,
  Property,
} from "../../../lib/api";
import { Navbar } from "../../components/Navbar";
import styles from "./project-detail.module.css";

interface ProjectDetailPageProps {
  params: Promise<{ id: string }>;
}

export default function ProjectDetailPage({ params }: ProjectDetailPageProps) {
  const resolvedParams = use(params);
  const projectId = resolvedParams.id;
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();

  const [project, setProject] = useState<Project | null>(null);
  const [projectUnits, setProjectUnits] = useState<Property[]>([]);
  const [selectedUnitId, setSelectedUnitId] = useState<string>("");
  const [loading, setLoading] = useState(true);

  // Consultation Inquiry Form State
  const [inquiryName, setInquiryName] = useState(user?.fullName || "");
  const [inquiryEmail, setInquiryEmail] = useState(user?.email || "");
  const [inquiryPhone, setInquiryPhone] = useState("");
  const [inquiryNotes, setInquiryNotes] = useState("");
  const [submittingInquiry, setSubmittingInquiry] = useState(false);
  const [inquiryFeedback, setInquiryFeedback] = useState<{
    ok: boolean;
    msg: string;
  } | null>(null);

  useEffect(() => {
    setLoading(true);
    const fetchProject = async () => {
      try {
        const pubRes = await publicProjectApi.getById(projectId);
        if (pubRes.ok && pubRes.data?.project) {
          setProject(pubRes.data.project);
          const units = pubRes.data.properties || [];
          setProjectUnits(units);
          if (units[0]?.id) setSelectedUnitId(units[0].id);
          return;
        }

        let p: Project | null = null;
        if (user?.role === "developer") {
          const res = await developerApi.getProjectById(projectId);
          p = res.data?.project || (res.data as any)?.data || null;
        } else if (user?.role === "admin") {
          const res = await adminApi.getProjectById(projectId);
          p = res.data?.project || (res.data as any)?.data || null;
        }
        if (p) {
          setProject(p);
        }
      } catch (err) {
        console.error("Failed to load project details:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchProject();
  }, [projectId, user]);

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      router.push(`/login?redirect=/projects/${projectId}`);
      return;
    }
    if (user?.role !== "buyer") {
      setInquiryFeedback({
        ok: false,
        msg: "Please sign in with a buyer account to submit a property inquiry.",
      });
      return;
    }
    if (!selectedUnitId) {
      setInquiryFeedback({
        ok: false,
        msg: "No active listings are currently published in this project yet.",
      });
      return;
    }

    setSubmittingInquiry(true);
    setInquiryFeedback(null);

    try {
      const res = await referralApi.createReferral({
        propertyId: selectedUnitId,
        message: `Project Consultation Request for [${project?.name || projectId}] from ${inquiryName.trim()} (${inquiryEmail.trim()}${inquiryPhone ? `, ${inquiryPhone.trim()}` : ""}): ${inquiryNotes.trim()}`,
      });
      if (!res.ok) {
        throw new Error(res.message || "Failed to send consultation request.");
      }

      setInquiryFeedback({
        ok: true,
        msg: "Your consultation inquiry has been sent to the advisor.",
      });
      setInquiryNotes("");
    } catch (err: any) {
      setInquiryFeedback({
        ok: false,
        msg: err.message || "Failed to send consultation request. Please try again.",
      });
    } finally {
      setSubmittingInquiry(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.pageWrapper}>
        <div style={{ padding: "64px", textAlign: "center" }}>
          <p style={{ fontWeight: 800 }}>Loading Project Details...</p>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className={styles.pageWrapper}>
        <Navbar />
        <div style={{ padding: "96px 24px", textAlign: "center", maxWidth: 520, margin: "0 auto" }}>
          <Building2 size={48} color="#9ca3af" style={{ marginBottom: 16 }} />
          <h2 style={{ fontSize: "1.4rem", fontWeight: 800, marginBottom: 8 }}>Development Not Found</h2>
          <p style={{ color: "#6b7280", marginBottom: 24 }}>
            This development project is either unavailable or inactive.
          </p>
          <Link href="/projects" className={styles.backBtn}>
            <ArrowLeft size={16} />
            <span>Return to Developments</span>
          </Link>
        </div>
      </div>
    );
  }

  const p = project;

  return (
    <div className={styles.pageWrapper}>
      {/* Top Common Navbar */}
      <Navbar />

      {/* Breadcrumb Bar */}
      <div className={styles.breadcrumbBar}>
        <div className={styles.breadcrumbLinks}>
          <Link href="/" className={styles.breadcrumbLink}>
            Home
          </Link>
          <span>/</span>
          <Link href="/projects" className={styles.breadcrumbLink}>
            Developments
          </Link>
          <span>/</span>
          <span className={styles.breadcrumbCurrent}>{p.name}</span>
        </div>

        <Link href="/projects" className={styles.backBtn}>
          <ArrowLeft size={16} />
          <span>All Developments</span>
        </Link>
      </div>

      {/* Main Layout */}
      <main className={styles.mainLayout}>
        {/* Left Column: Visual Banner & Narrative */}
        <div className={styles.leftCol}>
          <div className={styles.heroCard}>
            <div className={styles.heroBanner}>
              {(p as any).image_url || (p as any).cover_image ? (
                <img
                  src={(p as any).image_url || (p as any).cover_image}
                  alt={p.name}
                  className={styles.heroImg}
                  style={{ width: "100%", height: 340, objectFit: "cover" }}
                />
              ) : (
                <div
                  style={{
                    width: "100%",
                    height: 280,
                    backgroundColor: "#f8fafc",
                    borderBottom: "1px solid #e5e7eb",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 12,
                    color: "#94a3b8",
                  }}
                >
                  <Building2 size={48} color="#cbd5e1" />
                  <span style={{ fontSize: "0.95rem", fontWeight: 600 }}>Development Project Overview</span>
                </div>
              )}

              <div className={styles.heroBadges}>
                <span
                  className={styles.badgePill}
                  style={{
                    backgroundColor: p.status === "active" ? "#059669" : "#4b5563",
                  }}
                >
                  {p.status === "active" ? "Active Development" : "Pre-Launch"}
                </span>
                <span className={styles.badgePill} style={{ backgroundColor: "#000000" }}>
                  <ShieldCheck size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: 4 }} />
                  Verified Developer
                </span>
              </div>
            </div>

            <div className={styles.heroContent}>
              <h1 className={styles.projectTitle}>{p.name}</h1>
              <div className={styles.locationRow}>
                <MapPin size={18} color="#000000" />
                <span>{p.location}</span>
              </div>

              <div className={styles.featuresGrid}>
                <div className={styles.featureBox}>
                  <ShieldCheck size={20} className={styles.featureIcon} />
                  <div>
                    <h4 className={styles.featureTitle}>Verified Title & Deeds</h4>
                    <p className={styles.featureDesc}>
                      Deed registration and construction permits authenticated and audited.
                    </p>
                  </div>
                </div>

                <div className={styles.featureBox}>
                  <Building2 size={20} className={styles.featureIcon} />
                  <div>
                    <h4 className={styles.featureTitle}>Reinforced Construction</h4>
                    <p className={styles.featureDesc}>
                      Engineered concrete structure with modern acoustic insulation and premium finishes.
                    </p>
                  </div>
                </div>

                <div className={styles.featureBox}>
                  <Compass size={20} className={styles.featureIcon} />
                  <div>
                    <h4 className={styles.featureTitle}>Natural Light & Views</h4>
                    <p className={styles.featureDesc}>
                      Spacious balconies and double-glazed windows designed for natural ventilation.
                    </p>
                  </div>
                </div>

                <div className={styles.featureBox}>
                  <Sparkles size={20} className={styles.featureIcon} />
                  <div>
                    <h4 className={styles.featureTitle}>Backup Power & Utilities</h4>
                    <p className={styles.featureDesc}>
                      Dedicated backup generators and reserve water storage for uninterrupted service.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className={styles.narrativeCard}>
            <h3 className={styles.sectionHeading}>Development Overview & Master Plan</h3>
            <p className={styles.narrativeText}>
              {p.description ||
                "This residential development features verified title clearance, reinforced concrete construction, and private security access."}
            </p>
            <p className={styles.narrativeText}>
              {p.company_name ? `Built by ${p.company_name}. ` : ""}
              {p.company_description ||
                "All individual residences within this development comply with Sola Properties' quality standards and transparent purchase terms."}
            </p>
          </div>

          <div className={styles.narrativeCard} style={{ marginTop: 24 }}>
            <h3 className={styles.sectionHeading}>
              Available Units ({projectUnits.length})
            </h3>
            {projectUnits.length === 0 ? (
              <p className={styles.narrativeText}>
                No active properties are currently listed under this development yet.
              </p>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 16, marginTop: 12 }}>
                {projectUnits.map((unit) => (
                  <Link
                    key={unit.id}
                    href={`/properties/${unit.id}`}
                    style={{
                      display: "block",
                      border: "1px solid #e5e7eb",
                      padding: 14,
                      textDecoration: "none",
                      color: "inherit",
                      backgroundColor: "#ffffff",
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: "0.95rem", marginBottom: 4 }}>
                      {unit.title}
                    </div>
                    <div style={{ fontSize: "0.8rem", color: "#6b7280", marginBottom: 8 }}>
                      {unit.location_name || p.location}
                    </div>
                    <div style={{ fontWeight: 800, fontSize: "0.95rem" }}>
                      {Number(unit.price).toLocaleString()} ETB
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Inquiry & Units Dock */}
        <aside className={styles.sidebarCol}>
          {/* Browse Units In Development Box */}
          <div className={styles.browseUnitsCard}>
            <h3 className={styles.browseUnitsTitle}>Residences in this Development</h3>
            <p className={styles.browseUnitsDesc}>
              Explore verified penthouses, luxury apartments, and villas available for acquisition in {p.name}.
            </p>
            <Link
              href={`/properties?search=${encodeURIComponent(p.name)}`}
              className={styles.browseUnitsBtn}
            >
              <span>Explore Available Units</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          {/* Consultation Request Form */}
          <div className={styles.inquiryCard}>
            <span className={styles.inquiryPre}>Direct Inquiry</span>
            <h3 className={styles.inquiryTitle}>Developer Consultation</h3>
            <p className={styles.inquiryDesc}>
              Request floor plans, project layout drawings, or an on-site private visit with the developer team.
            </p>

            {inquiryFeedback && (
              <div
                className={`${styles.feedbackAlert} ${
                  inquiryFeedback.ok ? styles.feedbackSuccess : styles.feedbackError
                }`}
              >
                {inquiryFeedback.ok ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
                <span>{inquiryFeedback.msg}</span>
              </div>
            )}

            <form onSubmit={handleInquirySubmit} className={styles.inquiryForm}>
              {projectUnits.length > 0 && (
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Select Unit</label>
                  <select
                    className={styles.formInput}
                    value={selectedUnitId}
                    onChange={(e) => setSelectedUnitId(e.target.value)}
                    disabled={submittingInquiry}
                  >
                    {projectUnits.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.title} ({Number(u.price).toLocaleString()} ETB)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Full Legal Name</label>
                <input
                  type="text"
                  autoComplete="name"
                  required
                  placeholder="e.g. Dawit Tadesse"
                  className={styles.formInput}
                  value={inquiryName}
                  onChange={(e) => setInquiryName(e.target.value)}
                  disabled={submittingInquiry}
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Direct Email</label>
                <input
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="dawit@example.com"
                  className={styles.formInput}
                  value={inquiryEmail}
                  onChange={(e) => setInquiryEmail(e.target.value)}
                  disabled={submittingInquiry}
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Phone Number</label>
                <input
                  type="tel"
                  autoComplete="tel"
                  placeholder="+251 91 123 4567"
                  className={styles.formInput}
                  value={inquiryPhone}
                  onChange={(e) => setInquiryPhone(e.target.value)}
                  disabled={submittingInquiry}
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Inquiry Specifications</label>
                <textarea
                  placeholder="Inquire about available floors, unit typologies, commercial suites, or private tour dates..."
                  className={styles.formTextarea}
                  value={inquiryNotes}
                  onChange={(e) => setInquiryNotes(e.target.value)}
                  disabled={submittingInquiry}
                />
              </div>

              <button
                type="submit"
                className={styles.submitBtn}
                disabled={submittingInquiry}
              >
                <span>{submittingInquiry ? "Sending..." : "Submit Consultation Request"}</span>
                <Send size={16} />
              </button>
            </form>
          </div>
        </aside>
      </main>
    </div>
  );
}
