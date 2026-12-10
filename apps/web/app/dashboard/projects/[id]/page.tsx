"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CheckCircle2, AlertCircle, Building2, Save, ExternalLink } from "lucide-react";
import { developerApi, Project, Property } from "../../../../lib/api";
import { DashboardSubpageShell } from "../../components/DashboardSubpageShell";
import { Pagination } from "../../../components/Pagination";
import styles from "../../components/workstations.module.css";

export default function DeveloperProjectWorkspacePage() {
  const params = useParams<{ id: string }>();
  const projectId = params?.id;

  const [project, setProject] = useState<Project | null>(null);
  const [units, setUnits] = useState<Property[]>([]);
  const [unitsPage, setUnitsPage] = useState(1);
  const [unitsTotal, setUnitsTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [unitsLoading, setUnitsLoading] = useState(false);

  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const loadProject = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    const res = await developerApi.getProjectById(projectId);
    const proj = res.data?.project || res.data?.data;
    if (res.ok && proj) {
      setProject(proj);
      setName(proj.name || "");
      setLocation(proj.location || "");
      setDescription(proj.description || "");
    } else {
      setFeedback({ ok: false, msg: res.message || "Could not load project." });
    }
    setLoading(false);
  }, [projectId]);

  const loadUnits = useCallback(async () => {
    if (!projectId) return;
    setUnitsLoading(true);
    const res = await developerApi.getProjectProperties(projectId, {
      page: unitsPage,
      limit: 10,
      status: statusFilter || undefined,
    });
    if (res.ok && res.data?.result) {
      setUnits(res.data.result.items || []);
      setUnitsTotal(res.data.result.total || 0);
    } else {
      setUnits([]);
      setUnitsTotal(0);
    }
    setUnitsLoading(false);
  }, [projectId, unitsPage, statusFilter]);

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  useEffect(() => {
    loadUnits();
  }, [loadUnits]);

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId || !name.trim() || !location.trim()) return;
    setSaving(true);
    setFeedback(null);
    const res = await developerApi.updateProject(projectId, {
      name: name.trim(),
      location: location.trim(),
      description: description.trim() || null,
    });
    setSaving(false);
    if (res.ok) {
      setFeedback({ ok: true, msg: "Project details updated." });
      loadProject();
    } else {
      setFeedback({ ok: false, msg: res.message || "Could not save project." });
    }
  };

  const handleToggleStatus = async () => {
    if (!projectId || !project) return;
    const nextStatus = project.status === "active" ? "inactive" : "active";
    setToggling(true);
    setFeedback(null);
    const res = await developerApi.updateProjectStatus(projectId, { status: nextStatus });
    setToggling(false);
    if (res.ok) {
      setProject({ ...project, status: nextStatus });
      setFeedback({ ok: true, msg: `Project set to ${nextStatus}.` });
    } else {
      setFeedback({ ok: false, msg: res.message || "Could not change project status." });
    }
  };

  return (
    <DashboardSubpageShell
      title={project ? project.name : "Project Workspace"}
      subtitle="Edit project information and manage units linked to this development."
      allowedRoles={["developer"]}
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
          <div className={styles.emptyBlock}>Loading project details...</div>
        </div>
      ) : !project ? (
        <div className={styles.sectionCard}>
          <div className={styles.emptyBlock}>Project not found or access denied.</div>
        </div>
      ) : (
        <div className={styles.workstationWrapper}>
          {/* Status Header */}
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
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span
                  className={`${styles.badge} ${
                    project.status === "active" ? styles.badgeActive : styles.badgeDraft
                  }`}
                >
                  {project.status}
                </span>
                <span style={{ fontSize: "0.86rem", color: "#4b5563" }}>
                  Location: <strong>{project.location}</strong>
                </span>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                {project.status === "active" && (
                  <Link href={`/projects/${project.id}`} className={styles.actionBtnSecondary}>
                    <ExternalLink size={14} />
                    <span>View Public Page</span>
                  </Link>
                )}
                <button
                  type="button"
                  disabled={toggling}
                  onClick={handleToggleStatus}
                  className={
                    project.status === "active" ? styles.actionBtnSecondary : styles.actionBtnPrimary
                  }
                >
                  {toggling
                    ? "Updating..."
                    : project.status === "active"
                    ? "Set Inactive"
                    : "Set Active"}
                </button>
              </div>
            </div>
          </div>

          {/* Edit Project Details */}
          <div className={styles.sectionCard}>
            <div className={styles.sectionHeader}>
              <div>
                <h2 className={styles.sectionTitle}>Project Details</h2>
                <p className={styles.sectionSubtitle}>
                  Keep your development name, area, and overview clear for buyers.
                </p>
              </div>
              <Building2 size={20} color="#6b7280" />
            </div>

            <form onSubmit={handleSaveProject}>
              <div className={styles.formGrid}>
                <div className={styles.formField}>
                  <label className={styles.formLabel}>Project Name</label>
                  <input
                    type="text"
                    required
                    maxLength={150}
                    className={styles.formInput}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className={styles.formField}>
                  <label className={styles.formLabel}>Location</label>
                  <input
                    type="text"
                    required
                    maxLength={200}
                    className={styles.formInput}
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  />
                </div>
              </div>

              <div className={styles.formField}>
                <label className={styles.formLabel}>Description</label>
                <textarea
                  rows={4}
                  maxLength={5000}
                  className={styles.formTextarea}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <button type="submit" disabled={saving} className={styles.actionBtnPrimary}>
                <Save size={14} />
                <span>{saving ? "Saving..." : "Save Project Changes"}</span>
              </button>
            </form>
          </div>

          {/* Scoped Units Table */}
          <div className={styles.sectionCard}>
            <div className={styles.sectionHeader}>
              <div>
                <h2 className={styles.sectionTitle}>Units in This Project ({unitsTotal})</h2>
                <p className={styles.sectionSubtitle}>
                  All listings assigned to this development project.
                </p>
              </div>
              <select
                className={styles.formSelect}
                style={{ width: "auto", minWidth: 170 }}
                value={statusFilter}
                onChange={(e) => {
                  setUnitsPage(1);
                  setStatusFilter(e.target.value);
                }}
              >
                <option value="">All Unit Statuses</option>
                <option value="active">Active</option>
                <option value="pending_approval">Pending Review</option>
                <option value="draft">Draft</option>
                <option value="inactive">Paused</option>
                <option value="sold">Sold</option>
              </select>
            </div>

            {unitsLoading ? (
              <div className={styles.emptyBlock}>Loading project units...</div>
            ) : units.length === 0 ? (
              <div className={styles.emptyBlock}>
                No properties match this filter. You can attach units when creating or editing a property.
              </div>
            ) : (
              <>
                <div className={styles.tableResponsive}>
                  <table className={styles.dataTable}>
                    <thead>
                      <tr>
                        <th className={styles.tableTh}>Property</th>
                        <th className={styles.tableTh}>Price</th>
                        <th className={styles.tableTh}>Specs</th>
                        <th className={styles.tableTh}>Status</th>
                        <th className={styles.tableTh}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {units.map((u) => (
                        <tr key={u.id} className={styles.tableRow}>
                          <td className={styles.tableTd}>
                            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                              {u.primary_image_url ? (
                                <img
                                  src={u.primary_image_url}
                                  alt={u.title}
                                  style={{ width: 48, height: 36, objectFit: "cover", border: "1px solid #e5e7eb" }}
                                />
                              ) : null}
                              <div>
                                <strong>{u.title}</strong>
                                <div style={{ fontSize: "0.72rem", color: "#6b7280" }}>
                                  {u.location_name || "Addis Ababa"}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className={styles.tableTd}>
                            <strong>{Number(u.price).toLocaleString()} ETB</strong>
                          </td>
                          <td className={styles.tableTd}>
                            {u.size_sqm ? `${u.size_sqm} m²` : "—"} &bull;{" "}
                            {u.bedrooms != null ? `${u.bedrooms} Bed` : "—"}
                          </td>
                          <td className={styles.tableTd}>
                            <span
                              className={`${styles.badge} ${
                                u.status === "active"
                                  ? styles.badgeActive
                                  : u.status === "pending_approval"
                                  ? styles.badgePending
                                  : u.status === "sold"
                                  ? styles.badgeCompleted
                                  : styles.badgeDraft
                              }`}
                            >
                              {u.status.replace(/_/g, " ")}
                            </span>
                          </td>
                          <td className={styles.tableTd}>
                            <Link
                              href={`/dashboard/properties/${u.id}`}
                              className={styles.actionBtnPrimary}
                              style={{ padding: "5px 10px", fontSize: "0.72rem" }}
                            >
                              Manage Unit
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Pagination
                  currentPage={unitsPage}
                  totalItems={unitsTotal}
                  pageSize={10}
                  onPageChange={setUnitsPage}
                  itemName="project units"
                />
              </>
            )}
          </div>
        </div>
      )}
    </DashboardSubpageShell>
  );
}
