"use client";

import React, { useState, useEffect } from "react";
import {
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Users,
  Building,
  DollarSign,
  FileText,
  TrendingUp,
  Download,
  Plus,
  X,
  Search,
  Filter,
} from "lucide-react";
import {
  Property,
  Referral,
  ReferralIssue,
  Transaction,
  CommissionAgreement,
  Commission,
  Dispute,
  AdminUser,
  AuditLog,
  AdminReport,
  FinanceAdminReport,
  PropertyCategory,
  PropertyLocation,
  adminManagementApi,
  referralApi,
  transactionApi,
  disputeApi,
  commissionApi,
  reportApi,
  propertyApi,
} from "../../../lib/api";
import { useToast } from "../../../context/ToastContext";
import { Pagination, usePagination } from "../../components/Pagination";
import styles from "./workstations.module.css";

interface AdminWorkstationProps {
  role: "admin" | "finance_admin";
  activeTab:
    | "admin-properties"
    | "admin-referrals"
    | "admin-transactions"
    | "admin-commissions"
    | "admin-users"
    | "admin-taxonomy"
    | "admin-audit"
    | "admin-reports";
}

export function AdminWorkstation({ role, activeTab }: AdminWorkstationProps) {
  const { showToast } = useToast();
  // 1. Pending Properties
  const [pendingProps, setPendingProps] = useState<Property[]>([]);
  const [pendingPropsLoading, setPendingPropsLoading] = useState(false);

  // 2. Master Referrals & Issues
  const [adminReferrals, setAdminReferrals] = useState<Referral[]>([]);
  const [adminIssues, setAdminIssues] = useState<ReferralIssue[]>([]);
  const [refLoading, setRefLoading] = useState(false);

  // 3. Transactions & Disputes
  const [adminTxs, setAdminTxs] = useState<Transaction[]>([]);
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [txLoading, setTxLoading] = useState(false);

  // 4. Commissions & Agreements
  const [agreements, setAgreements] = useState<CommissionAgreement[]>([]);
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [commLoading, setCommLoading] = useState(false);
  const [createAgreementModal, setCreateAgreementModal] = useState(false);
  const [newAgreement, setNewAgreement] = useState({
    sellerId: "",
    rate: 3,
    terms: "Standard institutional broker commission schedule.",
  });

  // 5. User Management
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [userLoading, setUserLoading] = useState(false);
  const [userSearch, setUserSearch] = useState("");
  const [userFilterRole, setUserFilterRole] = useState("");
  const [userFilterStatus, setUserFilterStatus] = useState("");
  const [createUserModal, setCreateUserModal] = useState(false);
  const [newUser, setNewUser] = useState({
    fullName: "",
    email: "",
    password: "",
    role: "admin" as "admin" | "finance_admin",
  });

  // 6. Taxonomy (Categories & Locations)
  const [categories, setCategories] = useState<PropertyCategory[]>([]);
  const [locations, setLocations] = useState<PropertyLocation[]>([]);
  const [newCatName, setNewCatName] = useState("");
  const [newCatDesc, setNewCatDesc] = useState("");
  const [newLocName, setNewLocName] = useState("");
  const [newLocSubCity, setNewLocSubCity] = useState("");

  // 7. Audit Logs
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);

  // Moderation & Dispute Modals
  const [rejectModal, setRejectModal] = useState<{
    kind: "property" | "tx";
    id: string;
    title: string;
  } | null>(null);
  const [rejectReasonText, setRejectReasonText] = useState("");
  const [rejectSubmitting, setRejectSubmitting] = useState(false);
  const [resolveIssueModal, setResolveIssueModal] = useState<{
    id: string;
    label: string;
  } | null>(null);
  const [resolveIssueStatus, setResolveIssueStatus] = useState<
    "under_review" | "resolved" | "dismissed"
  >("resolved");
  const [resolveIssueNote, setResolveIssueNote] = useState("");
  const [resolveIssueSubmitting, setResolveIssueSubmitting] = useState(false);

  // 8. Executive Reports
  const [report, setReport] = useState<AdminReport | FinanceAdminReport | null>(null);
  const [reportLoading, setReportLoading] = useState(false);

  // General Feedback
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Auto-dismiss feedback banner after 4 seconds
  useEffect(() => {
    if (feedback) {
      const timer = setTimeout(() => {
        setFeedback(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [feedback]);

  // Pagination for all workstation tables
  const pendingPropsPagination = usePagination(pendingProps, 10);
  const adminReferralsPagination = usePagination(adminReferrals, 10);
  const adminIssuesPagination = usePagination(adminIssues, 10);
  const adminTxsPagination = usePagination(adminTxs, 10);
  const agreementsPagination = usePagination(agreements, 10);
  const commissionsPagination = usePagination(commissions, 10);
  const usersPagination = usePagination(users, 10);
  const auditLogsPagination = usePagination(auditLogs, 15);

  // Tab Data Loader
  useEffect(() => {
    setFeedback(null);
    if (activeTab === "admin-properties") {
      setPendingPropsLoading(true);
      adminManagementApi
        .getPendingProperties()
        .then((res) => {
          if (res.ok && res.data) {
            setPendingProps(res.data.items || res.data.properties || res.data.data || []);
          }
        })
        .finally(() => setPendingPropsLoading(false));
    } else if (activeTab === "admin-referrals") {
      setRefLoading(true);
      Promise.all([
        referralApi.getAdminReferrals().catch(() => ({ ok: false, data: null })),
        referralApi.getAdminIssues().catch(() => ({ ok: false, data: null })),
      ])
        .then(([refRes, issueRes]) => {
          if (refRes?.ok && refRes?.data) {
            setAdminReferrals(
              refRes.data.items || refRes.data.referrals || refRes.data.data || []
            );
          }
          if (issueRes?.ok && issueRes?.data) {
            setAdminIssues(
              issueRes.data.items || issueRes.data.issues || issueRes.data.data || []
            );
          }
        })
        .finally(() => setRefLoading(false));
    } else if (activeTab === "admin-transactions") {
      setTxLoading(true);
      transactionApi
        .list()
        .then((txRes) => {
          if (txRes.ok && txRes.data) {
            setAdminTxs(txRes.data.items || txRes.data.transactions || txRes.data.data || []);
          }
        })
        .finally(() => setTxLoading(false));
    } else if (activeTab === "admin-commissions") {
      setCommLoading(true);
      Promise.all([
        commissionApi.getAgreements(),
        commissionApi.listCommissions(),
      ])
        .then(([agrRes, comRes]) => {
          if (agrRes.ok && agrRes.data) {
            const list = agrRes.data.agreements || agrRes.data.data || [];
            const def = agrRes.data.defaultAgreement;
            setAgreements(
              def && !list.some((item: any) => item.id === def.id) ? [def, ...list] : list
            );
          }
          if (comRes.ok && comRes.data) {
            setCommissions(
              comRes.data.data || comRes.data.items || comRes.data.commissions || []
            );
          }
        })
        .finally(() => setCommLoading(false));
    } else if (activeTab === "admin-users") {
      setUserLoading(true);
      adminManagementApi
        .getUsers({
          q: userSearch.trim() || undefined,
          role: userFilterRole || undefined,
          status: userFilterStatus || undefined,
        })
        .then((res) => {
          if (res.ok && res.data) {
            setUsers(res.data.items || res.data.users || res.data.data || []);
          }
        })
        .catch(() => {})
        .finally(() => setUserLoading(false));
    } else if (activeTab === "admin-taxonomy") {
      Promise.all([propertyApi.getCategories(true), propertyApi.getLocations(true)]).then(
        ([cRes, lRes]) => {
          if (cRes.ok && cRes.data) {
            setCategories(cRes.data.categories || cRes.data.data || []);
          }
          if (lRes.ok && lRes.data) {
            setLocations(lRes.data.locations || lRes.data.data || []);
          }
        }
      );
    } else if (activeTab === "admin-audit") {
      setAuditLoading(true);
      adminManagementApi
        .getAuditLogs()
        .then((res) => {
          if (res.ok && res.data) {
            setAuditLogs(res.data.items || res.data.logs || res.data.data || []);
          }
        })
        .finally(() => setAuditLoading(false));
    } else if (activeTab === "admin-reports") {
      setReportLoading(true);
      const call =
        role === "finance_admin"
          ? reportApi.getFinanceAdminReport()
          : reportApi.getAdminReport();
      call
        .then((res) => {
          if (res.ok && res.data) {
            setReport(res.data.report || res.data.data || null);
          }
        })
        .finally(() => setReportLoading(false));
    }
  }, [activeTab, role, userSearch, userFilterRole, userFilterStatus]);

  // Decide Property
  const handleDecideProperty = async (
    propId: string,
    decision: "approved" | "rejected",
    rejectionReason?: string
  ) => {
    try {
      const res = await adminManagementApi.decideProperty(propId, {
        decision,
        rejection_reason: decision === "rejected" ? rejectionReason?.trim() : undefined,
      });
      if (res.ok) {
        setPendingProps((prev) => prev.filter((p) => p.id !== propId));
        setFeedback({ ok: true, msg: `Property listing ${decision} successfully.` });
        return true;
      } else {
        setFeedback({ ok: false, msg: res.message || "Action failed." });
        return false;
      }
    } catch (err: any) {
      setFeedback({ ok: false, msg: err.message || "Network error." });
      return false;
    }
  };

  // Decide Transaction
  const handleDecideTx = async (
    txId: string,
    decision: "verified" | "rejected",
    reason?: string
  ) => {
    try {
      const res = await transactionApi.decide(txId, {
        decision,
        reason: decision === "rejected" ? reason?.trim() : undefined,
      });
      if (res.ok) {
        setAdminTxs((prev) =>
          prev.map((t) => (t.id === txId ? { ...t, status: decision } : t))
        );
        setFeedback({ ok: true, msg: `Transaction closing ${decision}.` });
        return true;
      } else {
        setFeedback({ ok: false, msg: res.message || "Action failed." });
        return false;
      }
    } catch (err: any) {
      setFeedback({ ok: false, msg: err.message || "Network error." });
      return false;
    }
  };

  // User Status Toggle
  const handleUpdateUserStatus = async (
    userId: string,
    status: "approved" | "suspended" | "deactivated"
  ) => {
    try {
      const action =
        status === "approved"
          ? "reactivate"
          : status === "suspended"
          ? "suspend"
          : "deactivate";
      const reason =
        status === "suspended"
          ? "Suspended by administrator"
          : status === "deactivated"
          ? "Deactivated by administrator"
          : undefined;

      const res = await adminManagementApi.updateUserStatus(userId, {
        action,
        reason,
      });
      if (res.ok) {
        setUsers((prev) =>
          prev.map((u) => (u.id === userId ? { ...u, status } : u))
        );
        showToast(`User account updated to ${status}.`, "success");
        setFeedback({ ok: true, msg: `User account updated to ${status}.` });
      } else {
        const errorMsg = res.message || "Failed to update user status.";
        showToast(errorMsg, "error");
        setFeedback({
          ok: false,
          msg: errorMsg,
        });
      }
    } catch (err: any) {
      const errorMsg = err?.message || "Failed to update user status.";
      showToast(errorMsg, "error");
      setFeedback({
        ok: false,
        msg: errorMsg,
      });
    }
  };

  // Create Staff Admin User
  const handleCreateStaffUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const password = newUser.password.trim();
    if (password.length < 8) {
      showToast("Initial password must be at least 8 characters.", "error");
      return;
    }
    try {
      const res = await adminManagementApi.createAdminUser({
        fullName: newUser.fullName.trim(),
        email: newUser.email.trim(),
        password,
        role: newUser.role,
      });
      if (res.ok) {
        setCreateUserModal(false);
        setNewUser({ fullName: "", email: "", password: "", role: "admin" });
        showToast("New administrative staff account provisioned!", "success");
        const refresh = await adminManagementApi.getUsers().catch(() => null);
        if (refresh?.ok && refresh.data) {
          setUsers(refresh.data.users || refresh.data.data || []);
        }
      } else {
        showToast(res.message || "Failed to create user account.", "error");
      }
    } catch (err: any) {
      showToast(err.message || "Network error provisioning staff account.", "error");
    }
  };

  // Taxonomy Create
  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      const res = await adminManagementApi.createCategory({
        name: newCatName.trim(),
        description: newCatDesc.trim() || undefined,
      });
      if (res.ok) {
        setNewCatName("");
        setNewCatDesc("");
        setFeedback({ ok: true, msg: "Category created!" });
        const cRes = await propertyApi.getCategories();
        if (cRes.ok && cRes.data) {
          setCategories(cRes.data.categories || cRes.data.data || []);
        }
      }
    } catch {
      // ignore
    }
  };

  const handleCreateLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLocName.trim()) return;
    try {
      const res = await adminManagementApi.createLocation({
        name: newLocName.trim(),
        sub_city: newLocSubCity.trim() || undefined,
      });
      if (res.ok) {
        setNewLocName("");
        setNewLocSubCity("");
        setFeedback({ ok: true, msg: "Location created!" });
        const lRes = await propertyApi.getLocations(true);
        if (lRes.ok && lRes.data) {
          setLocations(lRes.data.locations || lRes.data.data || []);
        }
      } else {
        setFeedback({ ok: false, msg: res.message || "Failed to create location." });
      }
    } catch (err: any) {
      setFeedback({ ok: false, msg: err.message || "Failed to create location." });
    }
  };

  // Commission Agreement Create
  const handleCreateAgreement = async (e: React.FormEvent) => {
    e.preventDefault();
    const ratePct = Number(newAgreement.rate);
    if (!Number.isFinite(ratePct) || ratePct <= 0 || ratePct > 100) {
      setFeedback({ ok: false, msg: "Commission percentage must be between 0.1 and 100." });
      return;
    }
    try {
      const res = await commissionApi.createAgreement({
        sellerId: newAgreement.sellerId?.trim() || undefined,
        commissionRatePct: ratePct,
        platformSharePct: 20,
      });
      if (res.ok) {
        setCreateAgreementModal(false);
        setFeedback({ ok: true, msg: "Commission agreement recorded!" });
        const agrRes = await commissionApi.getAgreements();
        if (agrRes.ok && agrRes.data) {
          const list = agrRes.data.agreements || agrRes.data.data || [];
          const def = agrRes.data.defaultAgreement;
          setAgreements(
            def && !list.some((item: any) => item.id === def.id) ? [def, ...list] : list
          );
        }
      } else {
        setFeedback({ ok: false, msg: res.message || "Failed to create commission agreement." });
      }
    } catch (err: any) {
      setFeedback({ ok: false, msg: err.message || "Failed to create commission agreement." });
    }
  };

  return (
    <div className={styles.workstationWrapper}>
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
            justifyContent: "space-between",
            gap: 8,
            marginBottom: 20,
            borderRadius: 4,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {feedback.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span>{feedback.msg}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              color: "inherit",
              opacity: 0.75,
              padding: "2px 6px",
              display: "inline-flex",
              alignItems: "center",
            }}
            title="Dismiss notification"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* 1. REVIEW PENDING PROPERTIES TAB */}
      {activeTab === "admin-properties" && (
        <div className={styles.sectionCard}>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>Pending Listings Compliance Review</h2>
              <p className={styles.sectionSubtitle}>
                Audit developer and agent submissions for title document accuracy and image fidelity.
              </p>
            </div>
            <button
              type="button"
              onClick={() => adminManagementApi.exportAdminProperties()}
              className={styles.actionBtnSecondary}
            >
              <Download size={14} />
              <span>Export Properties CSV</span>
            </button>
          </div>

          {pendingPropsLoading ? (
            <div className={styles.emptyBlock}>Loading review queue...</div>
          ) : pendingProps.length === 0 ? (
            <div className={styles.emptyBlock}>
              <ShieldCheck size={36} color="#10b981" />
              <h4 className={styles.emptyBlockTitle}>Review Queue Clear</h4>
              <p className={styles.emptyBlockDesc}>
                All property submissions have been audited and approved for public catalog display.
              </p>
            </div>
          ) : (
            <>
              <div className={styles.tableResponsive}>
                <table className={styles.dataTable}>
                  <thead>
                    <tr>
                      <th className={styles.tableTh}>Title / Reference</th>
                      <th className={styles.tableTh}>Price</th>
                      <th className={styles.tableTh}>District</th>
                      <th className={styles.tableTh}>Submitted</th>
                      <th className={styles.tableTh}>Compliance Audit Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingPropsPagination.pagedItems.map((p) => (
                      <tr key={p.id} className={styles.tableRow}>
                        <td className={styles.tableTd}>
                          <strong>{p.title}</strong>
                          <div style={{ fontSize: "0.72rem", color: "#8c95a6" }}>
                            ID: {p.id.slice(0, 8)} &bull; {p.size_sqm ? `${p.size_sqm} m²` : ""}
                          </div>
                        </td>
                        <td className={styles.tableTd}>
                          <strong>{Number(p.price).toLocaleString()} ETB</strong>
                        </td>
                        <td className={styles.tableTd}>
                          {p.location_name || p.address || "Addis Ababa"}
                        </td>
                        <td className={styles.tableTd}>
                          {new Date(p.created_at).toLocaleDateString()}
                        </td>
                        <td className={styles.tableTd}>
                          <div style={{ display: "flex", gap: 6 }}>
                            <button
                              type="button"
                              onClick={() => handleDecideProperty(p.id, "approved")}
                              className={styles.actionBtnPrimary}
                              style={{ padding: "4px 8px", fontSize: "0.7rem" }}
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRejectReasonText("");
                                setRejectModal({
                                  kind: "property",
                                  id: p.id,
                                  title: p.title || p.id.slice(0, 8),
                                });
                              }}
                              className={styles.actionBtnDanger}
                            >
                              Reject
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                currentPage={pendingPropsPagination.page}
                totalItems={pendingPropsPagination.totalItems}
                pageSize={pendingPropsPagination.pageSize}
                onPageChange={pendingPropsPagination.setPage}
                itemName="pending properties"
              />
            </>
          )}
        </div>
      )}

      {/* 2. MASTER REFERRALS & ISSUES TAB */}
      {activeTab === "admin-referrals" && (
        <div className={styles.sectionCard}>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>Master Platform Referrals & Dispute Log</h2>
              <p className={styles.sectionSubtitle}>
                Platform-wide buyer-agent routing oversight and reported lead dispute resolution.
              </p>
            </div>
          </div>

          <h3 style={{ fontSize: "1.05rem", fontWeight: 800, margin: "0 0 12px" }}>
            Active Platform Leads ({adminReferrals.length})
          </h3>
          {refLoading ? (
            <div className={styles.emptyBlock}>Loading master referrals...</div>
          ) : adminReferrals.length === 0 ? (
            <div className={styles.emptyBlock}>No referrals on platform currently.</div>
          ) : (
            <>
              <div className={styles.tableResponsive} style={{ marginBottom: 12 }}>
                <table className={styles.dataTable}>
                  <thead>
                    <tr>
                      <th className={styles.tableTh}>Buyer</th>
                      <th className={styles.tableTh}>Assigned Agent</th>
                      <th className={styles.tableTh}>Property</th>
                      <th className={styles.tableTh}>Stage</th>
                      <th className={styles.tableTh}>Initiated</th>
                    </tr>
                  </thead>
                  <tbody>
                    {adminReferralsPagination.pagedItems.map((r) => (
                      <tr key={r.id} className={styles.tableRow}>
                        <td className={styles.tableTd}>
                          <strong>{r.buyer_name || "Buyer"}</strong>
                          <div style={{ fontSize: "0.72rem", color: "#8c95a6" }}>{r.buyer_email}</div>
                        </td>
                        <td className={styles.tableTd}>{r.seller_name || "Assigned Broker"}</td>
                        <td className={styles.tableTd}>
                          <a
                            href={`/dashboard/referrals/${r.id}`}
                            style={{ fontWeight: 700, color: "#0b0b0b", textDecoration: "underline" }}
                          >
                            {r.property?.title || r.property_title || r.property_id.slice(0, 8)}
                          </a>
                        </td>
                        <td className={styles.tableTd}>
                          <span className={`${styles.badge} ${styles.badgePending}`}>
                            {r.status.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className={styles.tableTd}>
                          {new Date(r.created_at).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                currentPage={adminReferralsPagination.page}
                totalItems={adminReferralsPagination.totalItems}
                pageSize={adminReferralsPagination.pageSize}
                onPageChange={adminReferralsPagination.setPage}
                itemName="master referrals"
                style={{ marginBottom: 32 }}
              />
            </>
          )}

          <h3 style={{ fontSize: "1.05rem", fontWeight: 800, margin: "0 0 12px" }}>
            Reported Pipeline Issues ({adminIssues.length})
          </h3>
          {adminIssues.length === 0 ? (
            <div className={styles.emptyBlock}>No pipeline disputes or issues reported.</div>
          ) : (
            <>
              <div className={styles.tableResponsive}>
                <table className={styles.dataTable}>
                  <thead>
                    <tr>
                      <th className={styles.tableTh}>Issue Type</th>
                      <th className={styles.tableTh}>Description</th>
                      <th className={styles.tableTh}>Status</th>
                      <th className={styles.tableTh}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {adminIssuesPagination.pagedItems.map((iss) => (
                      <tr key={iss.id} className={styles.tableRow}>
                        <td className={styles.tableTd}>
                          <strong>{iss.issue_type || "Referral Conflict"}</strong>
                        </td>
                        <td className={styles.tableTd}>{iss.description}</td>
                        <td className={styles.tableTd}>
                          <span className={`${styles.badge} ${styles.badgeInvestigating}`}>
                            {iss.status}
                          </span>
                        </td>
                        <td className={styles.tableTd}>
                          {iss.status !== "resolved" && iss.status !== "dismissed" && (
                            <button
                              type="button"
                              onClick={() => {
                                setResolveIssueStatus("resolved");
                                setResolveIssueNote("");
                                setResolveIssueModal({
                                  id: iss.id,
                                  label: iss.subject || iss.issue_type || iss.property_title || iss.id.slice(0, 8),
                                });
                              }}
                              className={styles.actionBtnPrimary}
                              style={{ padding: "4px 8px", fontSize: "0.7rem" }}
                            >
                              Resolve Issue
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                currentPage={adminIssuesPagination.page}
                totalItems={adminIssuesPagination.totalItems}
                pageSize={adminIssuesPagination.pageSize}
                onPageChange={adminIssuesPagination.setPage}
                itemName="pipeline issues"
              />
            </>
          )}
        </div>
      )}

      {/* 3. SETTLEMENT APPROVALS & DISPUTES TAB */}
      {activeTab === "admin-transactions" && (
        <div className={styles.sectionCard}>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>Deal & Sale Approvals</h2>
              <p className={styles.sectionSubtitle}>
                Review completed sales to approve commission payouts.
              </p>
            </div>
          </div>

          {txLoading ? (
            <div className={styles.emptyBlock}>Loading sales...</div>
          ) : adminTxs.length === 0 ? (
            <div className={styles.emptyBlock}>No sales submitted for review yet.</div>
          ) : (
            <>
              <div className={styles.tableResponsive}>
                <table className={styles.dataTable}>
                  <thead>
                    <tr>
                      <th className={styles.tableTh}>Property Ref</th>
                      <th className={styles.tableTh}>Sale Value</th>
                      <th className={styles.tableTh}>Closing Date</th>
                      <th className={styles.tableTh}>Status</th>
                      <th className={styles.tableTh}>Verification Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {adminTxsPagination.pagedItems.map((t) => (
                      <tr key={t.id} className={styles.tableRow}>
                        <td className={styles.tableTd}>
                          <a
                            href={`/dashboard/transactions/${t.id}`}
                            style={{ fontWeight: 700, color: "#0b0b0b", textDecoration: "underline" }}
                          >
                            {t.property_title || t.property_id}
                          </a>
                        </td>
                        <td className={styles.tableTd}>
                          <strong>{Number(t.sale_amount).toLocaleString()} ETB</strong>
                        </td>
                        <td className={styles.tableTd}>
                          {new Date(t.closing_date).toLocaleDateString()}
                        </td>
                        <td className={styles.tableTd}>
                          <span
                            className={`${styles.badge} ${
                              t.status === "verified"
                                ? styles.badgeActive
                                : t.status === "rejected"
                                ? styles.badgeRejected
                                : styles.badgePending
                            }`}
                          >
                            {t.status}
                          </span>
                        </td>
                        <td className={styles.tableTd}>
                          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                            {t.status === "submitted" && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleDecideTx(t.id, "verified")}
                                  className={styles.actionBtnPrimary}
                                  style={{ padding: "4px 8px", fontSize: "0.7rem" }}
                                >
                                  Verify & Settle
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRejectReasonText("");
                                    setRejectModal({
                                      kind: "tx",
                                      id: t.id,
                                      title: t.property_title || t.id.slice(0, 8),
                                    });
                                  }}
                                  className={styles.actionBtnDanger}
                                >
                                  Reject
                                </button>
                              </>
                            )}
                            <a
                              href={`/dashboard/transactions/${t.id}`}
                              className={styles.actionBtnSecondary}
                              style={{ padding: "4px 8px", fontSize: "0.7rem", textDecoration: "none" }}
                            >
                              Inspect
                            </a>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                currentPage={adminTxsPagination.page}
                totalItems={adminTxsPagination.totalItems}
                pageSize={adminTxsPagination.pageSize}
                onPageChange={adminTxsPagination.setPage}
                itemName="transactions"
              />
            </>
          )}
        </div>
      )}

      {/* 4. COMMISSION MANAGEMENT TAB */}
      {activeTab === "admin-commissions" && (
        <div className={styles.sectionCard}>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>Commissions Management</h2>
              <p className={styles.sectionSubtitle}>
                View and manage commission agreements and agent payouts.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCreateAgreementModal(true)}
              className={styles.actionBtnPrimary}
            >
              <Plus size={14} />
              <span>New Commission Agreement</span>
            </button>
          </div>

          <h3 style={{ fontSize: "1.05rem", fontWeight: 800, margin: "0 0 12px" }}>
            Commission Schedules & Agreements ({agreements.length})
          </h3>
          {commLoading ? (
            <div className={styles.emptyBlock}>Loading commission schedules...</div>
          ) : agreements.length === 0 ? (
            <div className={styles.emptyBlock}>No commission agreements registered.</div>
          ) : (
            <>
              <div className={styles.tableResponsive} style={{ marginBottom: 12 }}>
                <table className={styles.dataTable}>
                  <thead>
                    <tr>
                      <th className={styles.tableTh}>Schedule ID</th>
                      <th className={styles.tableTh}>Seller / Partner</th>
                      <th className={styles.tableTh}>Commission Rate</th>
                      <th className={styles.tableTh}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {agreementsPagination.pagedItems.map((a) => (
                      <tr key={a.id} className={styles.tableRow}>
                        <td className={styles.tableTd}>
                          <strong>{a.id.slice(0, 8)}</strong>
                        </td>
                        <td className={styles.tableTd}>{a.seller_name || "Platform Standard"}</td>
                        <td className={styles.tableTd}>
                          <strong>{Number(a.commission_rate_pct).toFixed(2)}%</strong>
                        </td>
                        <td className={styles.tableTd}>
                          <span className={`${styles.badge} ${styles.badgeActive}`}>Active</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                currentPage={agreementsPagination.page}
                totalItems={agreementsPagination.totalItems}
                pageSize={agreementsPagination.pageSize}
                onPageChange={agreementsPagination.setPage}
                itemName="commission agreements"
                style={{ marginBottom: 32 }}
              />
            </>
          )}

          <h3 style={{ fontSize: "1.05rem", fontWeight: 800, margin: "0 0 12px" }}>
            All Commissions ({commissions.length})
          </h3>
          {commissions.length === 0 ? (
            <div className={styles.emptyBlock}>No commission records generated yet.</div>
          ) : (
            <>
              <div className={styles.tableResponsive}>
                <table className={styles.dataTable}>
                  <thead>
                    <tr>
                      <th className={styles.tableTh}>Ref</th>
                      <th className={styles.tableTh}>Base Amount</th>
                      <th className={styles.tableTh}>Net Payable</th>
                      <th className={styles.tableTh}>Status</th>
                      <th className={styles.tableTh}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {commissionsPagination.pagedItems.map((c: any) => (
                      <tr key={c.id} className={styles.tableRow}>
                        <td className={styles.tableTd}>
                          <a
                            href={`/dashboard/commissions/${c.id}`}
                            style={{ fontWeight: 700, color: "#0b0b0b", textDecoration: "underline" }}
                          >
                            {c.id.slice(0, 8)}
                          </a>
                        </td>
                        <td className={styles.tableTd}>
                          {Number(c.saleAmount ?? c.sale_amount ?? 0).toLocaleString()} ETB
                        </td>
                        <td className={styles.tableTd}>
                          <strong>
                            {Number(c.totalCommission ?? c.total_commission ?? 0).toLocaleString()} ETB
                          </strong>
                        </td>
                        <td className={styles.tableTd}>
                          <span
                            className={`${styles.badge} ${
                              c.status === "paid"
                                ? styles.badgeCompleted
                                : c.status === "approved"
                                ? styles.badgeActive
                                : styles.badgePending
                            }`}
                          >
                            {c.status}
                          </span>
                        </td>
                        <td className={styles.tableTd}>
                          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                            {c.status === "pending" && (
                              <button
                                type="button"
                                onClick={() =>
                                  commissionApi.approveCommission(c.id).then((res) => {
                                    if (!res.ok) {
                                      setFeedback({ ok: false, msg: res.message || "Could not approve commission." });
                                      return;
                                    }
                                    setCommissions((prev) =>
                                      prev.map((item) =>
                                        item.id === c.id ? { ...item, status: "approved" } : item
                                      )
                                    );
                                    setFeedback({ ok: true, msg: "Commission approved." });
                                  })
                                }
                                className={styles.actionBtnPrimary}
                                style={{ padding: "4px 8px", fontSize: "0.7rem" }}
                              >
                                Approve
                              </button>
                            )}
                            <a
                              href={`/dashboard/commissions/${c.id}`}
                              className={styles.actionBtnSecondary}
                              style={{ padding: "4px 8px", fontSize: "0.7rem", textDecoration: "none" }}
                            >
                              Statement
                            </a>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                currentPage={commissionsPagination.page}
                totalItems={commissionsPagination.totalItems}
                pageSize={commissionsPagination.pageSize}
                onPageChange={commissionsPagination.setPage}
                itemName="commissions"
              />
            </>
          )}

          {/* CREATE COMMISSION AGREEMENT MODAL */}
          {createAgreementModal && (
            <div className={styles.modalOverlay}>
              <div className={styles.modalBox}>
                <button
                  className={styles.modalCloseBtn}
                  onClick={() => setCreateAgreementModal(false)}
                >
                  <X size={20} />
                </button>
                <h3 className={styles.modalTitle}>Register Commission Schedule</h3>
                <p className={styles.modalDesc}>
                  Define broker split rates for developers and accredited agencies.
                </p>

                <form onSubmit={handleCreateAgreement}>
                  <div className={styles.formField}>
                    <label className={styles.formLabel}>Commission Rate (% e.g. 3 for 3%)</label>
                    <input
                      type="number"
                      step="0.1"
                      min={0.1}
                      max={100}
                      required
                      className={styles.formInput}
                      value={newAgreement.rate}
                      onChange={(e) =>
                        setNewAgreement({ ...newAgreement, rate: Number(e.target.value) })
                      }
                    />
                  </div>
                  <div className={styles.formField}>
                    <label className={styles.formLabel}>Agreement Terms & Scope</label>
                    <textarea
                      rows={3}
                      className={styles.formTextarea}
                      value={newAgreement.terms}
                      onChange={(e) =>
                        setNewAgreement({ ...newAgreement, terms: e.target.value })
                      }
                    />
                  </div>
                  <button
                    type="submit"
                    className={styles.actionBtnPrimary}
                    style={{ width: "100%", height: 44, justifyContent: "center" }}
                  >
                    Authorize Agreement
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5. USER MANAGEMENT TAB */}
      {activeTab === "admin-users" && (
        <div className={styles.sectionCard}>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>User Access & Accounts</h2>
              <p className={styles.sectionSubtitle}>
                Manage verified account privileges, staff assignments, and access suspensions.
              </p>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                onClick={() => setCreateUserModal(true)}
                className={styles.actionBtnPrimary}
              >
                <Plus size={14} />
                <span>Provision Staff Account</span>
              </button>
              <button
                type="button"
                onClick={() => adminManagementApi.exportUsers()}
                className={styles.actionBtnSecondary}
              >
                <Download size={14} />
                <span>Export Users CSV</span>
              </button>
            </div>
          </div>

          {/* User Filters & Search Toolbar */}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 18 }}>
            <input
              type="text"
              placeholder="Search users by name or email..."
              className={styles.filterSelect}
              style={{ flex: "1 1 240px", height: 38 }}
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
            />
            <select
              className={styles.filterSelect}
              style={{ width: "auto", minWidth: 140, height: 38 }}
              value={userFilterRole}
              onChange={(e) => setUserFilterRole(e.target.value)}
            >
              <option value="">All Roles</option>
              <option value="admin">Admin</option>
              <option value="finance_admin">Finance Admin</option>
              <option value="agent">Agent</option>
              <option value="developer">Developer</option>
              <option value="buyer">Buyer</option>
            </select>
            <select
              className={styles.filterSelect}
              style={{ width: "auto", minWidth: 140, height: 38 }}
              value={userFilterStatus}
              onChange={(e) => setUserFilterStatus(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="approved">Approved</option>
              <option value="pending">Pending</option>
              <option value="suspended">Suspended</option>
              <option value="deactivated">Deactivated</option>
            </select>
            {(userSearch || userFilterRole || userFilterStatus) && (
              <button
                type="button"
                className={styles.actionBtnSecondary}
                style={{ height: 38 }}
                onClick={() => {
                  setUserSearch("");
                  setUserFilterRole("");
                  setUserFilterStatus("");
                }}
              >
                Clear Filters
              </button>
            )}
          </div>

          {userLoading ? (
            <div className={styles.emptyBlock}>Loading platform users...</div>
          ) : users.length === 0 ? (
            <div className={styles.emptyBlock}>No user records returned.</div>
          ) : (
            <>
              <div className={styles.tableResponsive}>
                <table className={styles.dataTable}>
                  <thead>
                    <tr>
                      <th className={styles.tableTh}>Full Name / Email</th>
                      <th className={styles.tableTh}>Platform Role</th>
                      <th className={styles.tableTh}>Account Status</th>
                      <th className={styles.tableTh}>Created</th>
                      <th className={styles.tableTh}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usersPagination.pagedItems.map((u) => (
                      <tr key={u.id} className={styles.tableRow}>
                        <td className={styles.tableTd}>
                          <strong>{u.fullName}</strong>
                          <div style={{ fontSize: "0.72rem", color: "#8c95a6" }}>{u.email}</div>
                        </td>
                        <td className={styles.tableTd}>
                          <span style={{ textTransform: "uppercase", fontWeight: 750, fontSize: "0.75rem" }}>
                            {u.role.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className={styles.tableTd}>
                          <span
                            className={`${styles.badge} ${
                              u.status === "approved"
                                ? styles.badgeActive
                                : u.status === "suspended"
                                ? styles.badgeRejected
                                : styles.badgePending
                            }`}
                          >
                            {u.status}
                          </span>
                        </td>
                        <td className={styles.tableTd}>
                          {new Date(u.createdAt).toLocaleDateString()}
                        </td>
                        <td className={styles.tableTd}>
                          <div style={{ display: "flex", gap: 6 }}>
                            {u.status !== "approved" && (
                              <button
                                type="button"
                                onClick={() => handleUpdateUserStatus(u.id, "approved")}
                                className={styles.actionBtnPrimary}
                                style={{ padding: "4px 8px", fontSize: "0.7rem" }}
                              >
                                Approve
                              </button>
                            )}
                            {u.status !== "suspended" && (
                              <button
                                type="button"
                                onClick={() => handleUpdateUserStatus(u.id, "suspended")}
                                className={styles.actionBtnDanger}
                              >
                                Suspend
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                currentPage={usersPagination.page}
                totalItems={usersPagination.totalItems}
                pageSize={usersPagination.pageSize}
                onPageChange={usersPagination.setPage}
                itemName="users"
              />
            </>
          )}

          {/* CREATE STAFF MODAL */}
          {createUserModal && (
            <div className={styles.modalOverlay}>
              <div className={styles.modalBox}>
                <button
                  className={styles.modalCloseBtn}
                  onClick={() => setCreateUserModal(false)}
                >
                  <X size={20} />
                </button>
                <h3 className={styles.modalTitle}>Provision Institutional Staff</h3>
                <p className={styles.modalDesc}>
                  Create privileged administrative access for compliance or finance controllers.
                </p>

                <form onSubmit={handleCreateStaffUser}>
                  <div className={styles.formField}>
                    <label className={styles.formLabel}>Staff Full Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Yohannes Mengistu"
                      className={styles.formInput}
                      value={newUser.fullName}
                      onChange={(e) => setNewUser({ ...newUser, fullName: e.target.value })}
                    />
                  </div>

                  <div className={styles.formField}>
                    <label className={styles.formLabel}>Corporate Email</label>
                    <input
                      type="email"
                      required
                      placeholder="staff@solaproperties.com"
                      className={styles.formInput}
                      value={newUser.email}
                      onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                    />
                  </div>

                  <div className={styles.formField}>
                    <label className={styles.formLabel}>Initial Password</label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      placeholder="Minimum 8 characters"
                      className={styles.formInput}
                      value={newUser.password}
                      onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                    />
                  </div>

                  <div className={styles.formField}>
                    <label className={styles.formLabel}>Assigned Role</label>
                    <select
                      className={styles.formSelect}
                      value={newUser.role}
                      onChange={(e) =>
                        setNewUser({ ...newUser, role: e.target.value as any })
                      }
                    >
                      <option value="admin">Platform Administrator</option>
                      <option value="finance_admin">Finance Controller</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    className={styles.actionBtnPrimary}
                    style={{ width: "100%", height: 44, justifyContent: "center" }}
                  >
                    Provision Account
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 6. TAXONOMY MANAGEMENT TAB */}
      {activeTab === "admin-taxonomy" && (
        <div className={styles.sectionCard}>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>Property Categories & Locations</h2>
              <p className={styles.sectionSubtitle}>
                Manage property types, categories, and city locations.
              </p>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32 }}>
            {/* Categories */}
            <div>
              <h3 style={{ fontSize: "1.1rem", fontWeight: 800, margin: "0 0 12px" }}>
                Property Categories
              </h3>
              <form onSubmit={handleCreateCategory} style={{ display: "flex", gap: 8, marginBottom: 16 }}>
                <input
                  type="text"
                  required
                  placeholder="New Category (e.g. Commercial Office)"
                  className={styles.formInput}
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                />
                <button type="submit" className={styles.actionBtnPrimary}>
                  Add
                </button>
              </form>
              <div style={{ border: "1px solid #e5e7eb", maxHeight: 280, overflowY: "auto" }}>
                {categories.map((c) => (
                  <div
                    key={c.id}
                    style={{
                      padding: "10px 14px",
                      borderBottom: "1px solid #edf0f4",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span style={{ fontWeight: 700, fontSize: "0.85rem" }}>{c.name}</span>
                    <span className={`${styles.badge} ${styles.badgeActive}`}>Active</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Locations */}
            <div>
              <h3 style={{ fontSize: "1.1rem", fontWeight: 800, margin: "0 0 12px" }}>
                Districts / Locations
              </h3>
              <form onSubmit={handleCreateLocation} style={{ display: "flex", gap: 8, marginBottom: 16 }}>
                <input
                  type="text"
                  required
                  placeholder="District (e.g. Kazanchis)"
                  className={styles.formInput}
                  value={newLocName}
                  onChange={(e) => setNewLocName(e.target.value)}
                />
                <button type="submit" className={styles.actionBtnPrimary}>
                  Add
                </button>
              </form>
              <div style={{ border: "1px solid #e5e7eb", maxHeight: 280, overflowY: "auto" }}>
                {locations.map((l) => (
                  <div
                    key={l.id}
                    style={{
                      padding: "10px 14px",
                      borderBottom: "1px solid #edf0f4",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span style={{ fontWeight: 700, fontSize: "0.85rem" }}>
                      {l.name} ({l.city || "Addis Ababa"})
                    </span>
                    <span className={`${styles.badge} ${styles.badgeActive}`}>Active</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 7. AUDIT LOGS TAB */}
      {activeTab === "admin-audit" && (
        <div className={styles.sectionCard}>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>Immutable System Audit Trail</h2>
              <p className={styles.sectionSubtitle}>
                Compliance activity trail recording security, transactional, and status changes.
              </p>
            </div>
          </div>

          {auditLoading ? (
            <div className={styles.emptyBlock}>Loading audit trail...</div>
          ) : auditLogs.length === 0 ? (
            <div className={styles.emptyBlock}>No audit records captured yet.</div>
          ) : (
            <>
              <div className={styles.tableResponsive}>
                <table className={styles.dataTable}>
                  <thead>
                    <tr>
                      <th className={styles.tableTh}>Timestamp</th>
                      <th className={styles.tableTh}>Actor</th>
                      <th className={styles.tableTh}>Action</th>
                      <th className={styles.tableTh}>Entity / Ref</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogsPagination.pagedItems.map((log) => (
                      <tr key={log.id} className={styles.tableRow}>
                        <td className={styles.tableTd}>
                          {new Date(log.created_at).toLocaleString()}
                        </td>
                        <td className={styles.tableTd}>
                          <strong>{log.actor_name || log.actor_id?.slice(0, 8) || "System"}</strong>
                        </td>
                        <td className={styles.tableTd}>
                          <span style={{ fontFamily: "monospace", fontSize: "0.8rem" }}>
                            {log.action}
                          </span>
                        </td>
                        <td className={styles.tableTd}>
                          {log.entity_type}: {log.entity_id?.slice(0, 8)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                currentPage={auditLogsPagination.page}
                totalItems={auditLogsPagination.totalItems}
                pageSize={auditLogsPagination.pageSize}
                onPageChange={auditLogsPagination.setPage}
                itemName="audit records"
              />
            </>
          )}
        </div>
      )}

      {/* 8. EXECUTIVE PLATFORM REPORTS TAB */}
      {activeTab === "admin-reports" && (
        <div className={styles.sectionCard}>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>Platform Reports & Overview</h2>
              <p className={styles.sectionSubtitle}>
                Summary of platform sales, active listings, and user activity.
              </p>
            </div>
          </div>

          {reportLoading ? (
            <div className={styles.emptyBlock}>Loading platform reports...</div>
          ) : !report ? (
            <div className={styles.emptyBlock}>
              <TrendingUp size={36} color="#9ca3af" />
              <h4 className={styles.emptyBlockTitle}>No Reports Available Yet</h4>
              <p className={styles.emptyBlockDesc}>Platform reports will update as sales and activities occur.</p>
            </div>
          ) : (
            <div>
              <div className={styles.kpiGrid}>
                {role === "admin" ? (
                  <>
                    <div className={styles.kpiCard}>
                      <span className={styles.kpiLabel}>Total Users Registered</span>
                      <span className={styles.kpiValue}>
                        {(report as AdminReport)?.users?.total ?? (report as AdminReport)?.total_users ?? 0}
                      </span>
                      <span className={styles.kpiSubtext}>Buyers, agents, and developers</span>
                    </div>
                    <div className={styles.kpiCard}>
                      <span className={styles.kpiLabel}>Properties Catalog</span>
                      <span className={styles.kpiValue}>
                        {(report as AdminReport)?.properties?.total ?? (report as AdminReport)?.total_properties ?? 0}
                      </span>
                      <span className={styles.kpiSubtext}>
                        {(report as AdminReport)?.properties?.byStatus?.active ??
                          (report as AdminReport)?.properties?.byStatus?.approved ??
                          0}{" "}
                        approved active
                      </span>
                    </div>
                    <div className={styles.kpiCard}>
                      <span className={styles.kpiLabel}>Pending Review Queue</span>
                      <span className={styles.kpiValue}>
                        {(report as AdminReport)?.properties?.byStatus?.pending_approval ??
                          (report as AdminReport)?.properties?.byStatus?.pending ??
                          (report as AdminReport)?.pending_properties ??
                          0}
                      </span>
                      <span className={styles.kpiSubtext}>Listings awaiting audit</span>
                    </div>
                    <div className={styles.kpiCard}>
                      <span className={styles.kpiLabel}>Gross Sales Volume</span>
                      <span className={styles.kpiValue}>
                        {Number((report as AdminReport)?.sales?.totalSalesValue ?? (report as AdminReport)?.total_gmv ?? 0).toLocaleString()} ETB
                      </span>
                      <span className={styles.kpiSubtext}>
                        {(report as AdminReport)?.sales?.totalSalesCount ?? 0} verified transactions
                      </span>
                    </div>
                    <div className={styles.kpiCard}>
                      <span className={styles.kpiLabel}>Client Referrals</span>
                      <span className={styles.kpiValue}>
                        {(report as AdminReport)?.referrals?.total ?? 0}
                      </span>
                      <span className={styles.kpiSubtext}>Platform referral leads</span>
                    </div>
                    <div className={styles.kpiCard}>
                      <span className={styles.kpiLabel}>Total Platform Commission</span>
                      <span className={styles.kpiValue}>
                        {Number((report as AdminReport)?.commissions?.totalCommission ?? 0).toLocaleString()} ETB
                      </span>
                      <span className={styles.kpiSubtext}>
                        {Number((report as AdminReport)?.commissions?.outstandingAmount ?? 0).toLocaleString()} ETB outstanding
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className={styles.kpiCard}>
                      <span className={styles.kpiLabel}>Total Sales Volume</span>
                      <span className={styles.kpiValue}>
                        {Number((report as FinanceAdminReport)?.sales?.totalSalesValue ?? 0).toLocaleString()} ETB
                      </span>
                      <span className={styles.kpiSubtext}>
                        {(report as FinanceAdminReport)?.sales?.totalSalesCount ?? 0} closed deals
                      </span>
                    </div>
                    <div className={styles.kpiCard}>
                      <span className={styles.kpiLabel}>Total Commission</span>
                      <span className={styles.kpiValue}>
                        {Number((report as FinanceAdminReport)?.commissions?.totalCommission ?? (report as FinanceAdminReport)?.total_commissions_earned ?? 0).toLocaleString()} ETB
                      </span>
                      <span className={styles.kpiSubtext}>Cumulative volume fees</span>
                    </div>
                    <div className={styles.kpiCard}>
                      <span className={styles.kpiLabel}>Disbursed to Brokers</span>
                      <span className={styles.kpiValue}>
                        {Number((report as FinanceAdminReport)?.commissions?.amountPaid ?? (report as FinanceAdminReport)?.paid_commissions ?? 0).toLocaleString()} ETB
                      </span>
                      <span className={styles.kpiSubtext}>Paid commissions</span>
                    </div>
                    <div className={styles.kpiCard}>
                      <span className={styles.kpiLabel}>Outstanding Balance</span>
                      <span className={styles.kpiValue}>
                        {Number((report as FinanceAdminReport)?.commissions?.outstandingAmount ?? (report as FinanceAdminReport)?.pending_payouts ?? 0).toLocaleString()} ETB
                      </span>
                      <span className={styles.kpiSubtext}>Commissions awaiting release</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      )}
      {/* REJECTION REASON MODAL (PROPERTY / TRANSACTION) */}
      {rejectModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalBox}>
            <button
              type="button"
              className={styles.modalCloseBtn}
              onClick={() => setRejectModal(null)}
            >
              <X size={20} />
            </button>
            <h3 className={styles.modalTitle}>
              {rejectModal.kind === "property" ? "Reject Listing" : "Reject Closing"}
            </h3>
            <p className={styles.modalDesc}>
              Provide a clear reason for declining <strong>{rejectModal.title}</strong>.
            </p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (rejectReasonText.trim().length < 5) {
                  setFeedback({
                    ok: false,
                    msg: "Please provide a reason of at least 5 characters.",
                  });
                  return;
                }
                setRejectSubmitting(true);
                const ok =
                  rejectModal.kind === "property"
                    ? await handleDecideProperty(rejectModal.id, "rejected", rejectReasonText)
                    : await handleDecideTx(rejectModal.id, "rejected", rejectReasonText);
                setRejectSubmitting(false);
                if (ok) {
                  setRejectModal(null);
                  setRejectReasonText("");
                }
              }}
            >
              <div className={styles.formField}>
                <label className={styles.formLabel}>Reason</label>
                <textarea
                  rows={3}
                  required
                  minLength={5}
                  className={styles.formTextarea}
                  placeholder="Explain what needs to be fixed..."
                  value={rejectReasonText}
                  onChange={(e) => setRejectReasonText(e.target.value)}
                />
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setRejectModal(null)}
                  className={styles.actionBtnSecondary}
                  style={{ flex: 1, justifyContent: "center" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={rejectSubmitting}
                  className={styles.actionBtnDanger}
                  style={{ flex: 1, justifyContent: "center", padding: "10px 16px" }}
                >
                  {rejectSubmitting ? "Submitting..." : "Confirm Rejection"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RESOLVE REFERRAL ISSUE MODAL */}
      {resolveIssueModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalBox}>
            <button
              type="button"
              className={styles.modalCloseBtn}
              onClick={() => setResolveIssueModal(null)}
            >
              <X size={20} />
            </button>
            <h3 className={styles.modalTitle}>Update Reported Issue</h3>
            <p className={styles.modalDesc}>
              Issue: <strong>{resolveIssueModal.label}</strong>
            </p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!resolveIssueNote.trim()) {
                  setFeedback({ ok: false, msg: "Please enter a clear resolution note." });
                  return;
                }
                setResolveIssueSubmitting(true);
                const res = await referralApi.resolveIssue(resolveIssueModal.id, {
                  status: resolveIssueStatus,
                  resolution_note: resolveIssueNote.trim(),
                });
                setResolveIssueSubmitting(false);
                if (res.ok) {
                  setAdminIssues((prev) =>
                    prev.map((i) =>
                      i.id === resolveIssueModal.id
                        ? { ...i, status: resolveIssueStatus, resolution_note: resolveIssueNote.trim() }
                        : i
                    )
                  );
                  setFeedback({
                    ok: true,
                    msg: `Issue updated to ${resolveIssueStatus.replace(/_/g, " ")}.`,
                  });
                  setResolveIssueModal(null);
                } else {
                  setFeedback({ ok: false, msg: res.message || "Could not update issue." });
                }
              }}
            >
              <div className={styles.formField}>
                <label className={styles.formLabel}>New Status</label>
                <select
                  className={styles.formSelect}
                  value={resolveIssueStatus}
                  onChange={(e) => setResolveIssueStatus(e.target.value as any)}
                >
                  <option value="resolved">Resolved</option>
                  <option value="under_review">Under Review</option>
                  <option value="dismissed">Dismissed</option>
                </select>
              </div>
              <div className={styles.formField}>
                <label className={styles.formLabel}>Resolution Notes</label>
                <textarea
                  rows={3}
                  required
                  className={styles.formTextarea}
                  placeholder="Describe the decision made for both sides..."
                  value={resolveIssueNote}
                  onChange={(e) => setResolveIssueNote(e.target.value)}
                />
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setResolveIssueModal(null)}
                  className={styles.actionBtnSecondary}
                  style={{ flex: 1, justifyContent: "center" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={resolveIssueSubmitting}
                  className={styles.actionBtnPrimary}
                  style={{ flex: 1, justifyContent: "center" }}
                >
                  {resolveIssueSubmitting ? "Saving..." : "Save Decision"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
