"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  Calendar,
  Flag,
  Clock,
  Shield,
  Send,
  X,
} from "lucide-react";
import { useAuth } from "../../../../context/AuthContext";
import {
  referralApi,
  visitApi,
  adminManagementApi,
  Referral,
  ReferralMessage,
  ReferralFollowUp,
  PropertyVisit,
  ReferralIssue,
  AdminUser,
} from "../../../../lib/api";
import { DashboardSubpageShell } from "../../components/DashboardSubpageShell";
import styles from "../../components/workstations.module.css";

const ISSUE_CATEGORIES = [
  { value: "communication", label: "Communication Issue" },
  { value: "property_information", label: "Wrong Property Information" },
  { value: "visit_or_scheduling", label: "Visit or Scheduling Problem" },
  { value: "seller_behavior", label: "Seller / Agent Conduct" },
  { value: "buyer_behavior", label: "Buyer Conduct" },
  { value: "payment", label: "Payment Concern" },
  { value: "fraud_or_suspicious_activity", label: "Suspicious Activity" },
  { value: "other", label: "Other" },
];

export default function ReferralOperationsRoomPage() {
  const params = useParams<{ id: string }>();
  const referralId = params?.id;
  const { user } = useAuth();
  const role = user?.role;
  const isSeller = role === "agent" || role === "developer";
  const isAdmin = role === "admin";
  const isBuyer = role === "buyer";

  const [referral, setReferral] = useState<Referral | null>(null);
  const [messages, setMessages] = useState<ReferralMessage[]>([]);
  const [followUps, setFollowUps] = useState<ReferralFollowUp[]>([]);
  const [visits, setVisits] = useState<PropertyVisit[]>([]);
  const [issues, setIssues] = useState<ReferralIssue[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [sellerCandidates, setSellerCandidates] = useState<AdminUser[]>([]);

  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Forms
  const [msgText, setMsgText] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);

  const [followUpText, setFollowUpText] = useState("");
  const [followUpDueAt, setFollowUpDueAt] = useState("");

  // Buyer Request Visit
  const [reqVisitDate, setReqVisitDate] = useState("");
  const [reqVisitLocation, setReqVisitLocation] = useState("");
  const [reqVisitNotes, setReqVisitNotes] = useState("");

  // Schedule / Edit Visit Modal
  const [editVisit, setEditVisit] = useState<PropertyVisit | null>(null);
  const [visitScheduledAt, setVisitScheduledAt] = useState("");
  const [visitLocation, setVisitLocation] = useState("");
  const [visitNotes, setVisitNotes] = useState("");

  // Record Visit Outcome Modal
  const [outcomeVisit, setOutcomeVisit] = useState<PropertyVisit | null>(null);
  const [outcomeChoice, setOutcomeChoice] = useState<
    "interested" | "not_interested" | "requested_another_visit"
  >("interested");
  const [outcomeNote, setOutcomeNote] = useState("");

  // Reason Modal (Reject / Close Lost)
  const [reasonModal, setReasonModal] = useState<{
    mode: "decision" | "status";
    label: string;
  } | null>(null);
  const [reasonText, setReasonText] = useState("");

  // Report Issue Form
  const [issueCategory, setIssueCategory] = useState("communication");
  const [issueSubject, setIssueSubject] = useState("");
  const [issueDescription, setIssueDescription] = useState("");
  const [reportingIssue, setReportingIssue] = useState(false);

  // Admin Reassign Form
  const [newAssigneeId, setNewAssigneeId] = useState("");
  const [reassignReason, setReassignReason] = useState("");

  const loadAll = useCallback(async () => {
    if (!referralId || !role) return;
    setLoading(true);
    try {
      let found: Referral | null = null;
      if (role === "admin") {
        const res = await referralApi.getAdminReferralDetails(referralId);
        found = res.data?.referral || res.data?.data || null;
      } else if (role === "buyer") {
        const res = await referralApi.getBuyerReferrals();
        const list = res.data?.referrals || res.data?.items || res.data?.data || [];
        found = list.find((r) => r.id === referralId) || null;
      } else if (role === "agent" || role === "developer") {
        const res = await referralApi.getMyReferrals();
        const list = res.data?.referrals || res.data?.items || res.data?.data || [];
        found = list.find((r) => r.id === referralId) || null;
      }

      setReferral(found);

      if (!found) {
        setLoading(false);
        return;
      }

      if (role === "admin") {
        const [histRes, issRes, agentRes, devRes] = await Promise.all([
          referralApi.getReferralHistory(referralId),
          referralApi.getAdminIssues({ limit: 50 }),
          adminManagementApi.getUsers({ role: "agent", status: "approved", limit: 50 }),
          adminManagementApi.getUsers({ role: "developer", status: "approved", limit: 50 }),
        ]);
        if (histRes.ok && histRes.data) {
          setHistory(histRes.data.history || histRes.data.data || []);
        }
        if (issRes.ok && issRes.data) {
          const list = issRes.data.items || issRes.data.issues || issRes.data.data || [];
          setIssues(list.filter((i) => i.referral_id === referralId));
        }
        const agents = agentRes.data?.items || agentRes.data?.users || agentRes.data?.data || [];
        const devs = devRes.data?.items || devRes.data?.users || devRes.data?.data || [];
        setSellerCandidates([...agents, ...devs]);
      } else {
        const [msgRes, issRes, visitsRes, fuRes] = await Promise.all([
          referralApi.getMessages(referralId),
          referralApi.getMyIssues(),
          role === "buyer" ? visitApi.getBuyerVisits() : visitApi.getSellerVisits(referralId),
          isSeller ? referralApi.getFollowUps(referralId) : Promise.resolve(null),
        ]);

        if (msgRes.ok && msgRes.data) {
          setMessages(msgRes.data.messages || msgRes.data.data || []);
        }
        if (issRes.ok && issRes.data) {
          const list = issRes.data.items || issRes.data.issues || issRes.data.data || [];
          setIssues(list.filter((i) => i.referral_id === referralId));
        }
        if (visitsRes.ok && visitsRes.data) {
          const vData = visitsRes.data as any;
          const vList: PropertyVisit[] =
            vData?.data?.visits ||
            vData?.visits ||
            vData?.data?.items ||
            vData?.items ||
            (Array.isArray(vData?.data) ? vData.data : []);
          setVisits(vList.filter((v) => v.referral_id === referralId));
        }
        if (fuRes && fuRes.ok && fuRes.data) {
          setFollowUps(fuRes.data.followUps || fuRes.data.data || []);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [referralId, role, isSeller]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!referralId || !msgText.trim()) return;
    setSendingMsg(true);
    const res = await referralApi.sendMessage(referralId, { body: msgText.trim() });
    setSendingMsg(false);
    if (res.ok) {
      setMsgText("");
      loadAll();
    } else {
      setFeedback({ ok: false, msg: res.message || "Could not send message." });
    }
  };

  const handleAddFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!referralId || !followUpText.trim()) return;
    const res = await referralApi.createFollowUp(referralId, {
      body: followUpText.trim(),
      dueAt: followUpDueAt ? new Date(followUpDueAt).toISOString() : null,
    });
    if (res.ok) {
      setFollowUpText("");
      setFollowUpDueAt("");
      setFeedback({ ok: true, msg: "Private follow-up note saved." });
      loadAll();
    } else {
      setFeedback({ ok: false, msg: res.message || "Could not add follow-up." });
    }
  };

  const handleRequestVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!referralId || !reqVisitDate) return;
    const res = await visitApi.createBuyerVisitRequest({
      referralId,
      requestedAt: new Date(reqVisitDate).toISOString(),
      location: reqVisitLocation.trim() || undefined,
      notes: reqVisitNotes.trim() || undefined,
    });
    if (res.ok) {
      setReqVisitDate("");
      setReqVisitLocation("");
      setReqVisitNotes("");
      setFeedback({ ok: true, msg: "Visit request sent to seller." });
      loadAll();
    } else {
      setFeedback({ ok: false, msg: res.message || "Could not request visit." });
    }
  };

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editVisit || !visitScheduledAt) return;
    const iso = new Date(visitScheduledAt).toISOString();
    const res =
      editVisit.status === "requested"
        ? await visitApi.scheduleVisit(editVisit.id, {
            scheduledAt: iso,
            location: visitLocation.trim() || undefined,
            notes: visitNotes.trim() || undefined,
          })
        : await visitApi.updateVisit(editVisit.id, {
            scheduledAt: iso,
            location: visitLocation.trim() || undefined,
            notes: visitNotes.trim() || undefined,
          });
    if (res.ok) {
      setEditVisit(null);
      setFeedback({ ok: true, msg: "Visit schedule updated." });
      loadAll();
    } else {
      setFeedback({ ok: false, msg: res.message || "Could not update visit." });
    }
  };

  const handleCancelVisit = async (visitId: string) => {
    const res = await visitApi.cancelVisit(visitId);
    if (res.ok) {
      setFeedback({ ok: true, msg: "Visit cancelled." });
      loadAll();
    } else {
      setFeedback({ ok: false, msg: res.message || "Could not cancel visit." });
    }
  };

  const handleRecordOutcome = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!outcomeVisit) return;
    const res = await visitApi.recordOutcome(outcomeVisit.id, {
      outcome: outcomeChoice,
      outcomeNote: outcomeNote.trim() || undefined,
    });
    if (res.ok) {
      setOutcomeVisit(null);
      setOutcomeNote("");
      setFeedback({ ok: true, msg: "Visit result saved." });
      loadAll();
    } else {
      setFeedback({ ok: false, msg: res.message || "Could not record visit outcome." });
    }
  };

  const handleReportIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!referralId || !issueSubject.trim() || !issueDescription.trim()) return;
    setReportingIssue(true);
    const res = await referralApi.reportIssue({
      referralId,
      category: issueCategory,
      subject: issueSubject.trim(),
      description: issueDescription.trim(),
    });
    setReportingIssue(false);
    if (res.ok) {
      setIssueSubject("");
      setIssueDescription("");
      setFeedback({ ok: true, msg: "Issue reported to Sola compliance team." });
      loadAll();
    } else {
      setFeedback({ ok: false, msg: res.message || "Could not submit issue." });
    }
  };

  const handleReassign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!referralId || !newAssigneeId) return;
    const res = await referralApi.reassignReferral(referralId, {
      newAssigneeId,
      reason: reassignReason.trim() || undefined,
    });
    if (res.ok) {
      setNewAssigneeId("");
      setReassignReason("");
      setFeedback({ ok: true, msg: "Inquiry reassigned successfully." });
      loadAll();
    } else {
      setFeedback({ ok: false, msg: res.message || "Could not reassign inquiry." });
    }
  };

  return (
    <DashboardSubpageShell
      title={referral ? `Inquiry: ${referral.property?.title || referral.property_title || "Property"}` : "Inquiry Details"}
      subtitle="Messages, property visits, stage updates, and support tools in one room."
      allowedRoles={["buyer", "agent", "developer", "admin"]}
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
          <div className={styles.emptyBlock}>Loading inquiry room...</div>
        </div>
      ) : !referral ? (
        <div className={styles.sectionCard}>
          <div className={styles.emptyBlock}>Inquiry not found or not accessible.</div>
        </div>
      ) : (
        <div className={styles.workstationWrapper}>
          {/* Summary & Seller Stage Controls */}
          <div className={styles.sectionCard} style={{ padding: 24 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 16,
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <span
                    className={`${styles.badge} ${
                      referral.status === "closed_won"
                        ? styles.badgeCompleted
                        : referral.status === "rejected" || referral.status === "closed_lost"
                        ? styles.badgeRejected
                        : styles.badgeInProgress
                    }`}
                  >
                    {referral.status.replace(/_/g, " ")}
                  </span>
                  <span style={{ fontSize: "0.82rem", color: "#6b7280" }}>
                    Created {new Date(referral.created_at).toLocaleDateString()}
                  </span>
                </div>
                <div style={{ marginTop: 8, fontSize: "0.9rem", color: "#374151" }}>
                  Buyer: <strong>{referral.buyer_name || referral.buyer_email || "Buyer"}</strong> &bull;
                  Assigned Seller: <strong>{referral.seller_name || "Assigned Advisor"}</strong>
                </div>
                <div style={{ marginTop: 6 }}>
                  <Link
                    href={`/properties/${referral.property_id}`}
                    style={{ fontSize: "0.82rem", fontWeight: 700, color: "#000000" }}
                  >
                    View Property Listing &rarr;
                  </Link>
                </div>
              </div>

              {isSeller && (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {referral.status === "assigned" ? (
                    <>
                      <button
                        type="button"
                        className={styles.actionBtnPrimary}
                        onClick={async () => {
                          const res = await referralApi.respondReferral(referral.id, {
                            decision: "accepted",
                          });
                          if (res.ok) {
                            setFeedback({ ok: true, msg: "Inquiry accepted." });
                            loadAll();
                          } else {
                            setFeedback({ ok: false, msg: res.message || "Could not accept inquiry." });
                          }
                        }}
                      >
                        Accept Inquiry
                      </button>
                      <button
                        type="button"
                        className={styles.actionBtnDanger}
                        onClick={() => {
                          setReasonText("");
                          setReasonModal({ mode: "decision", label: "Decline Inquiry" });
                        }}
                      >
                        Decline
                      </button>
                    </>
                  ) : (
                    <select
                      className={styles.formSelect}
                      style={{ width: "auto" }}
                      value={referral.status}
                      onChange={async (e) => {
                        const val = e.target.value as any;
                        if (val === "closed_lost") {
                          setReasonText("");
                          setReasonModal({ mode: "status", label: "Close Inquiry as Lost" });
                          return;
                        }
                        if (val === "accepted" || val === "assigned") return;
                        const res = await referralApi.updateStatus(referral.id, { status: val });
                        if (res.ok) {
                          setFeedback({ ok: true, msg: "Inquiry stage updated." });
                          loadAll();
                        } else {
                          setFeedback({ ok: false, msg: res.message || "Could not update stage." });
                        }
                      }}
                    >
                      <option value="accepted">Accepted</option>
                      <option value="in_progress">In Progress</option>
                      <option value="agreement">Contract Pending</option>
                      <option value="closed_won">Deal Closed</option>
                      <option value="closed_lost">Lost / Inactive</option>
                    </select>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Direct Messages (Buyer & Seller) */}
          {!isAdmin && (
            <div className={styles.sectionCard}>
              <div className={styles.sectionHeader}>
                <div>
                  <h2 className={styles.sectionTitle}>Conversation Thread</h2>
                  <p className={styles.sectionSubtitle}>
                    Direct messages between buyer and assigned advisor.
                  </p>
                </div>
                <MessageSquare size={20} color="#6b7280" />
              </div>

              <div className={styles.chatBox}>
                {messages.length === 0 ? (
                  <div style={{ textAlign: "center", color: "#9ca3af", padding: 16 }}>
                    No messages yet. Say hello below.
                  </div>
                ) : (
                  messages.map((m) => {
                    const mine = m.sender_id === user?.id || m.sender_role === role;
                    return (
                      <div
                        key={m.id}
                        className={`${styles.chatMessage} ${
                          mine ? styles.chatMessageUser : styles.chatMessageOther
                        }`}
                      >
                        <div style={{ fontWeight: 800, fontSize: "0.72rem", marginBottom: 2 }}>
                          {m.sender_name || m.sender_role}
                        </div>
                        <div>{m.body || m.message}</div>
                        <div className={styles.chatMeta}>
                          {new Date(m.created_at).toLocaleString()}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form onSubmit={handleSendMessage} className={styles.chatInputRow}>
                <input
                  type="text"
                  required
                  placeholder="Write a message..."
                  className={styles.formInput}
                  value={msgText}
                  onChange={(e) => setMsgText(e.target.value)}
                />
                <button type="submit" disabled={sendingMsg} className={styles.actionBtnPrimary}>
                  <Send size={14} />
                  <span>{sendingMsg ? "Sending..." : "Send"}</span>
                </button>
              </form>
            </div>
          )}

          {/* Visits & Tours */}
          {!isAdmin && (
            <div className={styles.sectionCard}>
              <div className={styles.sectionHeader}>
                <div>
                  <h2 className={styles.sectionTitle}>Property Visits & Tours</h2>
                  <p className={styles.sectionSubtitle}>
                    Schedule property visits, track confirmations, and log outcomes.
                  </p>
                </div>
                <Calendar size={20} color="#6b7280" />
              </div>

              {isBuyer && (
                <form
                  onSubmit={handleRequestVisit}
                  style={{
                    marginBottom: 20,
                    padding: 16,
                    background: "#f9fafb",
                    border: "1px solid #e5e7eb",
                  }}
                >
                  <h4 style={{ fontSize: "0.9rem", fontWeight: 800, margin: "0 0 12px" }}>
                    Request a New Visit
                  </h4>
                  <div className={styles.formGrid}>
                    <div className={styles.formField}>
                      <label className={styles.formLabel}>Preferred Date & Time</label>
                      <input
                        type="datetime-local"
                        required
                        className={styles.formInput}
                        value={reqVisitDate}
                        onChange={(e) => setReqVisitDate(e.target.value)}
                      />
                    </div>
                    <div className={styles.formField}>
                      <label className={styles.formLabel}>Meeting Spot (Optional)</label>
                      <input
                        type="text"
                        placeholder="e.g. Building main gate"
                        className={styles.formInput}
                        value={reqVisitLocation}
                        onChange={(e) => setReqVisitLocation(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className={styles.formField}>
                    <label className={styles.formLabel}>Notes (Optional)</label>
                    <input
                      type="text"
                      placeholder="Any questions before visiting..."
                      className={styles.formInput}
                      value={reqVisitNotes}
                      onChange={(e) => setReqVisitNotes(e.target.value)}
                    />
                  </div>
                  <button type="submit" className={styles.actionBtnPrimary}>
                    Request Visit
                  </button>
                </form>
              )}

              {visits.length === 0 ? (
                <div className={styles.emptyBlock}>No visits recorded for this inquiry yet.</div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {visits.map((v) => (
                    <div
                      key={v.id}
                      style={{
                        border: "1px solid #e5e7eb",
                        padding: 16,
                        background: "#ffffff",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: 10,
                        }}
                      >
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <span
                              className={`${styles.badge} ${
                                v.status === "completed"
                                  ? styles.badgeCompleted
                                  : v.status === "scheduled"
                                  ? styles.badgeScheduled
                                  : v.status === "cancelled"
                                  ? styles.badgeRejected
                                  : styles.badgePending
                              }`}
                            >
                              {v.status}
                            </span>
                            <strong style={{ fontSize: "0.9rem" }}>
                              {v.scheduled_at
                                ? `Scheduled: ${new Date(v.scheduled_at).toLocaleString()}`
                                : `Requested: ${new Date(v.requested_at).toLocaleString()}`}
                            </strong>
                          </div>
                          <div style={{ fontSize: "0.82rem", color: "#6b7280", marginTop: 4 }}>
                            Location: {v.location || "On-site"}
                            {v.notes ? ` • Notes: ${v.notes}` : ""}
                          </div>
                          {v.outcome && (
                            <div style={{ fontSize: "0.82rem", color: "#111827", marginTop: 4 }}>
                              Outcome: <strong>{v.outcome.replace(/_/g, " ")}</strong>
                              {v.outcome_note || v.outcome_notes
                                ? ` — ${v.outcome_note || v.outcome_notes}`
                                : ""}
                            </div>
                          )}
                        </div>

                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          {isSeller && (v.status === "requested" || v.status === "scheduled") && (
                            <button
                              type="button"
                              className={styles.actionBtnSecondary}
                              style={{ padding: "5px 10px", fontSize: "0.74rem" }}
                              onClick={() => {
                                const dt = v.scheduled_at || v.requested_at;
                                setEditVisit(v);
                                setVisitScheduledAt(
                                  dt ? new Date(dt).toISOString().slice(0, 16) : ""
                                );
                                setVisitLocation(v.location || "");
                                setVisitNotes(v.notes || "");
                              }}
                            >
                              {v.status === "requested" ? "Confirm Date" : "Reschedule"}
                            </button>
                          )}
                          {isSeller && v.status === "scheduled" && (
                            <button
                              type="button"
                              className={styles.actionBtnPrimary}
                              style={{ padding: "5px 10px", fontSize: "0.74rem" }}
                              onClick={() => {
                                setOutcomeVisit(v);
                                setOutcomeNote("");
                              }}
                            >
                              Record Result
                            </button>
                          )}
                          {(v.status === "requested" || v.status === "scheduled") && (
                            <button
                              type="button"
                              className={styles.actionBtnDanger}
                              style={{ padding: "5px 10px", fontSize: "0.74rem" }}
                              onClick={() => handleCancelVisit(v.id)}
                            >
                              Cancel Visit
                            </button>
                          )}
                        </div>
                      </div>

                      {Array.isArray(v.outcome_history) && v.outcome_history.length > 0 && (
                        <div
                          style={{
                            marginTop: 10,
                            paddingTop: 10,
                            borderTop: "1px solid #f3f4f6",
                            fontSize: "0.78rem",
                            color: "#4b5563",
                          }}
                        >
                          <strong>Outcome History:</strong>
                          <ul style={{ margin: "4px 0 0 18px", padding: 0 }}>
                            {v.outcome_history.map((entry, idx) => (
                              <li key={idx}>
                                <strong>{(entry.outcome || "").replace(/_/g, " ")}</strong>
                                {(entry.outcomeNote || entry.outcome_note || entry.notes) &&
                                  `: ${entry.outcomeNote || entry.outcome_note || entry.notes}`}{" "}
                                ({new Date(entry.recordedAt || entry.recorded_at || v.updated_at).toLocaleString()})
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Private Seller Follow-Ups */}
          {isSeller && (
            <div className={styles.sectionCard}>
              <div className={styles.sectionHeader}>
                <div>
                  <h2 className={styles.sectionTitle}>Private Follow-Up Notes</h2>
                  <p className={styles.sectionSubtitle}>
                    Keep private reminders and follow-up dates (buyers do not see these notes).
                  </p>
                </div>
                <Clock size={20} color="#6b7280" />
              </div>

              {followUps.length === 0 ? (
                <div style={{ color: "#9ca3af", fontSize: "0.85rem", marginBottom: 16 }}>
                  No private notes yet.
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
                  {followUps.map((fu) => (
                    <div
                      key={fu.id}
                      style={{
                        padding: 12,
                        border: "1px solid #e5e7eb",
                        background: "#fafbfc",
                        fontSize: "0.84rem",
                      }}
                    >
                      <div>{fu.body || fu.notes}</div>
                      <div style={{ fontSize: "0.72rem", color: "#6b7280", marginTop: 4 }}>
                        Added {new Date(fu.created_at).toLocaleString()}
                        {fu.due_at &&
                          ` • Follow-up Due: ${new Date(fu.due_at).toLocaleString()}`}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handleAddFollowUp} className={styles.formGrid}>
                <div className={styles.formField}>
                  <label className={styles.formLabel}>Note</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Call buyer to confirm mortgage pre-approval"
                    className={styles.formInput}
                    value={followUpText}
                    onChange={(e) => setFollowUpText(e.target.value)}
                  />
                </div>
                <div className={styles.formField}>
                  <label className={styles.formLabel}>Reminder Date (Optional)</label>
                  <div style={{ display: "flex", gap: 8 }}>
                    <input
                      type="datetime-local"
                      className={styles.formInput}
                      value={followUpDueAt}
                      onChange={(e) => setFollowUpDueAt(e.target.value)}
                    />
                    <button type="submit" className={styles.actionBtnPrimary}>
                      Save
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}

          {/* Reported Issues */}
          <div className={styles.sectionCard}>
            <div className={styles.sectionHeader}>
              <div>
                <h2 className={styles.sectionTitle}>Reported Issues ({issues.length})</h2>
                <p className={styles.sectionSubtitle}>
                  Flag any problem with communication, visits, or listing details for review.
                </p>
              </div>
              <Flag size={20} color="#6b7280" />
            </div>

            {issues.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
                {issues.map((iss) => (
                  <div key={iss.id} style={{ padding: 14, border: "1px solid #e5e7eb" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong>{iss.subject || iss.issue_type || "Reported Issue"}</strong>
                      <span className={`${styles.badge} ${styles.badgePending}`}>
                        {iss.status.replace(/_/g, " ")}
                      </span>
                    </div>
                    <p style={{ fontSize: "0.84rem", color: "#374151", margin: "6px 0" }}>
                      {iss.description}
                    </p>
                    {(iss.resolution_note || iss.resolution) && (
                      <div style={{ fontSize: "0.78rem", color: "#065f46", fontWeight: 600 }}>
                        Resolution: {iss.resolution_note || iss.resolution}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {(isBuyer || isSeller) && (
              <form
                onSubmit={handleReportIssue}
                style={{ padding: 16, background: "#f9fafb", border: "1px solid #e5e7eb" }}
              >
                <h4 style={{ fontSize: "0.9rem", fontWeight: 800, margin: "0 0 12px" }}>
                  Report a Problem
                </h4>
                <div className={styles.formGrid}>
                  <div className={styles.formField}>
                    <label className={styles.formLabel}>Issue Type</label>
                    <select
                      className={styles.formSelect}
                      value={issueCategory}
                      onChange={(e) => setIssueCategory(e.target.value)}
                    >
                      {ISSUE_CATEGORIES.map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className={styles.formField}>
                    <label className={styles.formLabel}>Short Title</label>
                    <input
                      type="text"
                      required
                      maxLength={200}
                      placeholder="Brief summary of the issue"
                      className={styles.formInput}
                      value={issueSubject}
                      onChange={(e) => setIssueSubject(e.target.value)}
                    />
                  </div>
                </div>
                <div className={styles.formField}>
                  <label className={styles.formLabel}>Details</label>
                  <textarea
                    rows={3}
                    required
                    className={styles.formTextarea}
                    placeholder="Describe what happened so our team can help..."
                    value={issueDescription}
                    onChange={(e) => setIssueDescription(e.target.value)}
                  />
                </div>
                <button type="submit" disabled={reportingIssue} className={styles.actionBtnDanger}>
                  {reportingIssue ? "Submitting..." : "Submit Issue Report"}
                </button>
              </form>
            )}
          </div>

          {/* Admin Controls & Audit Trail */}
          {isAdmin && (
            <div className={styles.sectionCard}>
              <div className={styles.sectionHeader}>
                <div>
                  <h2 className={styles.sectionTitle}>Admin Inquiry Controls & History</h2>
                  <p className={styles.sectionSubtitle}>
                    Reassign this inquiry to another approved advisor and review the event trail.
                  </p>
                </div>
                <Shield size={20} color="#6b7280" />
              </div>

              <form onSubmit={handleReassign} style={{ marginBottom: 24 }}>
                <div className={styles.formGrid}>
                  <div className={styles.formField}>
                    <label className={styles.formLabel}>Assign to New Advisor</label>
                    <select
                      required
                      className={styles.formSelect}
                      value={newAssigneeId}
                      onChange={(e) => setNewAssigneeId(e.target.value)}
                    >
                      <option value="">Choose approved agent or developer...</option>
                      {sellerCandidates.map((cand) => (
                        <option key={cand.id} value={cand.id}>
                          {cand.fullName} ({cand.role}) - {cand.email}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className={styles.formField}>
                    <label className={styles.formLabel}>Reason for Reassignment (Optional)</label>
                    <input
                      type="text"
                      placeholder="e.g. Original advisor unavailable"
                      className={styles.formInput}
                      value={reassignReason}
                      onChange={(e) => setReassignReason(e.target.value)}
                    />
                  </div>
                </div>
                <button type="submit" className={styles.actionBtnPrimary}>
                  Reassign Inquiry
                </button>
              </form>

              <h4 style={{ fontSize: "0.95rem", fontWeight: 800, margin: "0 0 10px" }}>
                Full Inquiry History
              </h4>
              {history.length === 0 ? (
                <div className={styles.emptyBlock}>No history events recorded.</div>
              ) : (
                <div className={styles.tableResponsive}>
                  <table className={styles.dataTable}>
                    <thead>
                      <tr>
                        <th className={styles.tableTh}>Event</th>
                        <th className={styles.tableTh}>Actor</th>
                        <th className={styles.tableTh}>Details</th>
                        <th className={styles.tableTh}>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {history.map((h: any, idx: number) => (
                        <tr key={h.id || idx} className={styles.tableRow}>
                          <td className={styles.tableTd}>
                            <strong>{(h.event_type || h.type || "event").replace(/_/g, " ")}</strong>
                          </td>
                          <td className={styles.tableTd}>{h.actor_name || h.actor_id || "System"}</td>
                          <td className={styles.tableTd}>{h.reason || h.notes || "—"}</td>
                          <td className={styles.tableTd}>
                            {new Date(h.created_at).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Schedule / Update Visit Modal */}
      {editVisit && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalBox}>
            <button
              type="button"
              className={styles.modalCloseBtn}
              onClick={() => setEditVisit(null)}
            >
              <X size={20} />
            </button>
            <h3 className={styles.modalTitle}>
              {editVisit.status === "requested" ? "Schedule Property Visit" : "Update Visit Time"}
            </h3>
            <form onSubmit={handleSaveSchedule}>
              <div className={styles.formField}>
                <label className={styles.formLabel}>Confirmed Date & Time</label>
                <input
                  type="datetime-local"
                  required
                  className={styles.formInput}
                  value={visitScheduledAt}
                  onChange={(e) => setVisitScheduledAt(e.target.value)}
                />
              </div>
              <div className={styles.formField}>
                <label className={styles.formLabel}>Meeting Location</label>
                <input
                  type="text"
                  className={styles.formInput}
                  value={visitLocation}
                  onChange={(e) => setVisitLocation(e.target.value)}
                />
              </div>
              <div className={styles.formField}>
                <label className={styles.formLabel}>Notes</label>
                <textarea
                  rows={2}
                  className={styles.formTextarea}
                  value={visitNotes}
                  onChange={(e) => setVisitNotes(e.target.value)}
                />
              </div>
              <button type="submit" className={styles.actionBtnPrimary} style={{ width: "100%", justifyContent: "center" }}>
                Save Visit Time
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Record Outcome Modal */}
      {outcomeVisit && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalBox}>
            <button
              type="button"
              className={styles.modalCloseBtn}
              onClick={() => setOutcomeVisit(null)}
            >
              <X size={20} />
            </button>
            <h3 className={styles.modalTitle}>Record Visit Result</h3>
            <form onSubmit={handleRecordOutcome}>
              <div className={styles.formField}>
                <label className={styles.formLabel}>Result</label>
                <select
                  className={styles.formSelect}
                  value={outcomeChoice}
                  onChange={(e) => setOutcomeChoice(e.target.value as any)}
                >
                  <option value="interested">Interested</option>
                  <option value="requested_another_visit">Requested Another Visit</option>
                  <option value="not_interested">Not Interested</option>
                </select>
              </div>
              <div className={styles.formField}>
                <label className={styles.formLabel}>Feedback Notes</label>
                <textarea
                  rows={3}
                  className={styles.formTextarea}
                  value={outcomeNote}
                  onChange={(e) => setOutcomeNote(e.target.value)}
                />
              </div>
              <button type="submit" className={styles.actionBtnPrimary} style={{ width: "100%", justifyContent: "center" }}>
                Save Result
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Decline / Closed-Lost Reason Modal */}
      {reasonModal && referral && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalBox}>
            <button
              type="button"
              className={styles.modalCloseBtn}
              onClick={() => setReasonModal(null)}
            >
              <X size={20} />
            </button>
            <h3 className={styles.modalTitle}>{reasonModal.label}</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (reasonText.trim().length < 3) {
                  setFeedback({ ok: false, msg: "Please provide a brief reason." });
                  return;
                }
                const res =
                  reasonModal.mode === "decision"
                    ? await referralApi.respondReferral(referral.id, {
                        decision: "rejected",
                        reason: reasonText.trim(),
                      })
                    : await referralApi.updateStatus(referral.id, {
                        status: "closed_lost",
                        reason: reasonText.trim(),
                      });
                if (res.ok) {
                  setReasonModal(null);
                  setFeedback({ ok: true, msg: "Inquiry updated." });
                  loadAll();
                } else {
                  setFeedback({ ok: false, msg: res.message || "Could not update inquiry." });
                }
              }}
            >
              <div className={styles.formField}>
                <label className={styles.formLabel}>Reason</label>
                <textarea
                  rows={3}
                  required
                  className={styles.formTextarea}
                  value={reasonText}
                  onChange={(e) => setReasonText(e.target.value)}
                />
              </div>
              <button type="submit" className={styles.actionBtnDanger} style={{ width: "100%", justifyContent: "center", padding: "10px 16px" }}>
                Confirm
              </button>
            </form>
          </div>
        </div>
      )}
    </DashboardSubpageShell>
  );
}
