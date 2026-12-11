"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  CheckCircle2,
  AlertCircle,
  FileText,
  Upload,
  ShieldAlert,
  Save,
  X,
  ExternalLink,
} from "lucide-react";
import { useAuth } from "../../../../context/AuthContext";
import {
  transactionApi,
  disputeApi,
  Transaction,
  TransactionDocument,
  Dispute,
} from "../../../../lib/api";
import { DashboardSubpageShell } from "../../components/DashboardSubpageShell";
import { DisputeDecisionModal } from "../../components/DisputeDecisionModal";
import styles from "../../components/workstations.module.css";

export default function TransactionClosingRoomPage() {
  const params = useParams<{ id: string }>();
  const transactionId = params?.id;
  const { user } = useAuth();
  const role = user?.role;
  const isSeller = role === "agent" || role === "developer";
  const isFinance = role === "finance_admin";
  const isStaff = role === "admin" || role === "finance_admin";

  const [tx, setTx] = useState<Transaction | null>(null);
  const [docs, setDocs] = useState<TransactionDocument[]>([]);
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Edit Form (Seller when submitted/rejected)
  const [saleAmount, setSaleAmount] = useState("");
  const [closingDate, setClosingDate] = useState("");
  const [notes, setNotes] = useState("");
  const [savingTx, setSavingTx] = useState(false);

  // Upload Docs
  const [docFiles, setDocFiles] = useState<FileList | null>(null);
  const [uploadingDocs, setUploadingDocs] = useState(false);

  // Finance Reject Modal
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [decidingTx, setDecidingTx] = useState(false);

  // Open Dispute
  const [disputeReason, setDisputeReason] = useState("");
  const [openingDispute, setOpeningDispute] = useState(false);
  const [activeDispute, setActiveDispute] = useState<Dispute | null>(null);

  const loadAll = useCallback(async () => {
    if (!transactionId) return;
    setLoading(true);
    try {
      const [txRes, docRes, dispRes] = await Promise.all([
        transactionApi.getDetails(transactionId),
        transactionApi.getDocuments(transactionId),
        disputeApi.listTransactionDisputes(transactionId),
      ]);

      const txObj = txRes.data?.transaction || txRes.data?.data || null;
      if (txRes.ok && txObj) {
        setTx(txObj);
        setSaleAmount(txObj.sale_amount != null ? String(txObj.sale_amount) : "");
        setClosingDate(
          txObj.closing_date ? new Date(txObj.closing_date).toISOString().slice(0, 10) : ""
        );
        setNotes(txObj.notes || "");
      } else {
        setFeedback({ ok: false, msg: txRes.message || "Could not load deal details." });
      }

      if (docRes.ok && docRes.data) {
        setDocs(docRes.data.documents || docRes.data.data || []);
      }
      if (dispRes.ok && dispRes.data) {
        setDisputes(dispRes.data.items || dispRes.data.disputes || dispRes.data.data || []);
      }
    } finally {
      setLoading(false);
    }
  }, [transactionId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSaveTx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transactionId) return;
    const numericAmount = Number(saleAmount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setFeedback({ ok: false, msg: "Sale amount must be greater than zero." });
      return;
    }
    setSavingTx(true);
    setFeedback(null);
    const res = await transactionApi.update(transactionId, {
      sale_amount: numericAmount,
      closing_date: closingDate,
      notes: notes.trim() || undefined,
    });
    setSavingTx(false);
    if (res.ok) {
      setFeedback({ ok: true, msg: "Sale details updated and ready for review." });
      loadAll();
    } else {
      setFeedback({ ok: false, msg: res.message || "Could not update sale details." });
    }
  };

  const handleUploadDocs = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transactionId || !docFiles || docFiles.length === 0) return;
    const fd = new FormData();
    Array.from(docFiles).forEach((f) => fd.append("documents", f));
    setUploadingDocs(true);
    setFeedback(null);
    const res = await transactionApi.uploadDocuments(transactionId, fd);
    setUploadingDocs(false);
    if (res.ok) {
      setDocFiles(null);
      setFeedback({ ok: true, msg: "Closing documents uploaded." });
      loadAll();
    } else {
      setFeedback({ ok: false, msg: res.message || "Could not upload closing documents." });
    }
  };

  const handleVerifyTx = async () => {
    if (!transactionId) return;
    setDecidingTx(true);
    const res = await transactionApi.decide(transactionId, { decision: "verified" });
    setDecidingTx(false);
    if (res.ok) {
      setFeedback({ ok: true, msg: "Deal verified and commission record generated." });
      loadAll();
    } else {
      setFeedback({ ok: false, msg: res.message || "Could not verify deal." });
    }
  };

  const handleRejectTx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transactionId || rejectReason.trim().length < 5) {
      setFeedback({ ok: false, msg: "Please enter a clear rejection reason (at least 5 characters)." });
      return;
    }
    setDecidingTx(true);
    const res = await transactionApi.decide(transactionId, {
      decision: "rejected",
      reason: rejectReason.trim(),
    });
    setDecidingTx(false);
    if (res.ok) {
      setRejectModalOpen(false);
      setRejectReason("");
      setFeedback({ ok: true, msg: "Deal marked rejected with feedback." });
      loadAll();
    } else {
      setFeedback({ ok: false, msg: res.message || "Could not reject deal." });
    }
  };

  const handleOpenDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transactionId || !disputeReason.trim()) return;
    setOpeningDispute(true);
    const res = await disputeApi.openTransactionDispute(transactionId, {
      reason: disputeReason.trim(),
    });
    setOpeningDispute(false);
    if (res.ok) {
      setDisputeReason("");
      setFeedback({ ok: true, msg: "Dispute opened for finance review." });
      loadAll();
    } else {
      setFeedback({ ok: false, msg: res.message || "Could not open dispute." });
    }
  };

  return (
    <DashboardSubpageShell
      title={tx ? `Closing Room: ${tx.property_title || "Property Sale"}` : "Closing Room"}
      subtitle="Closing figures, supporting documents, finance verification, and disputes."
      allowedRoles={["buyer", "agent", "developer", "admin", "finance_admin"]}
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
          <div className={styles.emptyBlock}>Loading sale details...</div>
        </div>
      ) : !tx ? (
        <div className={styles.sectionCard}>
          <div className={styles.emptyBlock}>Sale record not found or not accessible.</div>
        </div>
      ) : (
        <div className={styles.workstationWrapper}>
          {/* Summary Bar */}
          <div className={styles.sectionCard}>
            <div className={styles.kpiGrid}>
              <div className={styles.kpiCard}>
                <span className={styles.kpiLabel}>Final Sale Price</span>
                <span className={styles.kpiValue}>
                  {Number(tx.sale_amount).toLocaleString()} ETB
                </span>
                <span className={styles.kpiSubtext}>
                  Closing: {new Date(tx.closing_date).toLocaleDateString()}
                </span>
              </div>
              <div className={styles.kpiCard}>
                <span className={styles.kpiLabel}>Verification Status</span>
                <div style={{ marginTop: 6 }}>
                  <span
                    className={`${styles.badge} ${
                      tx.status === "verified"
                        ? styles.badgeActive
                        : tx.status === "rejected"
                        ? styles.badgeRejected
                        : styles.badgePending
                    }`}
                  >
                    {tx.status}
                  </span>
                </div>
                <span className={styles.kpiSubtext}>
                  {tx.status === "verified"
                    ? "Approved & locked"
                    : tx.status === "rejected"
                    ? "Returned for updates"
                    : "Waiting for Finance check"}
                </span>
              </div>
              <div className={styles.kpiCard}>
                <span className={styles.kpiLabel}>Parties</span>
                <span style={{ fontSize: "0.95rem", fontWeight: 700, color: "#111827" }}>
                  Buyer: {tx.buyer_name || "Buyer"}
                </span>
                <span style={{ fontSize: "0.85rem", color: "#4b5563", marginTop: 4 }}>
                  Seller: {tx.seller_name || "Seller"}
                </span>
              </div>
            </div>

            {tx.rejection_reason && (
              <div
                style={{
                  marginTop: 16,
                  padding: "12px 14px",
                  background: "#fef2f2",
                  border: "1px solid #fecaca",
                  color: "#991b1b",
                  fontSize: "0.85rem",
                }}
              >
                <strong>Finance Rejection Reason:</strong> {tx.rejection_reason}
              </div>
            )}

            <div
              style={{
                marginTop: 16,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 10,
              }}
            >
              <Link href={`/properties/${tx.property_id}`} className={styles.actionBtnSecondary}>
                <ExternalLink size={14} />
                <span>View Property Listing</span>
              </Link>

              {isFinance && tx.status === "submitted" && (
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    type="button"
                    disabled={decidingTx}
                    onClick={handleVerifyTx}
                    className={styles.actionBtnPrimary}
                  >
                    {decidingTx ? "Processing..." : "Verify & Settle Sale"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRejectReason("");
                      setRejectModalOpen(true);
                    }}
                    className={styles.actionBtnDanger}
                  >
                    Reject Closing
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Seller Edit Form */}
          {isSeller && (tx.status === "submitted" || tx.status === "rejected") && (
            <div className={styles.sectionCard}>
              <div className={styles.sectionHeader}>
                <div>
                  <h2 className={styles.sectionTitle}>Update Sale Details</h2>
                  <p className={styles.sectionSubtitle}>
                    Correct the final ETB amount, closing date, or notes while awaiting finance review.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSaveTx}>
                <div className={styles.formGrid}>
                  <div className={styles.formField}>
                    <label className={styles.formLabel}>Final Sale Price (ETB)</label>
                    <input
                      type="number"
                      min={1}
                      required
                      className={styles.formInput}
                      value={saleAmount}
                      onChange={(e) => setSaleAmount(e.target.value)}
                    />
                  </div>
                  <div className={styles.formField}>
                    <label className={styles.formLabel}>Closing Date</label>
                    <input
                      type="date"
                      required
                      className={styles.formInput}
                      value={closingDate}
                      onChange={(e) => setClosingDate(e.target.value)}
                    />
                  </div>
                </div>
                <div className={styles.formField}>
                  <label className={styles.formLabel}>Closing Notes / Reference</label>
                  <textarea
                    rows={3}
                    className={styles.formTextarea}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
                <button type="submit" disabled={savingTx} className={styles.actionBtnPrimary}>
                  <Save size={14} />
                  <span>{savingTx ? "Saving..." : "Save Changes"}</span>
                </button>
              </form>
            </div>
          )}

          {/* Closing Documents */}
          <div className={styles.sectionCard}>
            <div className={styles.sectionHeader}>
              <div>
                <h2 className={styles.sectionTitle}>Closing Documents ({docs.length})</h2>
                <p className={styles.sectionSubtitle}>
                  Signed contracts, payment receipts, and closing paperwork.
                </p>
              </div>
              <FileText size={20} color="#6b7280" />
            </div>

            {isSeller && tx.status !== "verified" && (
              <form
                onSubmit={handleUploadDocs}
                style={{
                  display: "flex",
                  gap: 12,
                  alignItems: "center",
                  flexWrap: "wrap",
                  padding: 14,
                  background: "#f9fafb",
                  border: "1px dashed #d1d5db",
                  marginBottom: 16,
                }}
              >
                <input
                  type="file"
                  multiple
                  accept=".pdf,image/jpeg,image/png,image/webp"
                  onChange={(e) => setDocFiles(e.target.files)}
                />
                <button
                  type="submit"
                  disabled={uploadingDocs || !docFiles || docFiles.length === 0}
                  className={styles.actionBtnPrimary}
                >
                  <Upload size={14} />
                  <span>{uploadingDocs ? "Uploading..." : "Upload Documents"}</span>
                </button>
              </form>
            )}

            {docs.length === 0 ? (
              <div className={styles.emptyBlock}>No closing documents attached yet.</div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {docs.map((doc) => {
                  const href = doc.url || doc.file_url || "#";
                  return (
                    <div
                      key={doc.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "12px 16px",
                        border: "1px solid #e5e7eb",
                      }}
                    >
                      <div>
                        <strong>{doc.file_name || doc.document_type || "Closing Document"}</strong>
                        <div style={{ fontSize: "0.75rem", color: "#6b7280" }}>
                          Uploaded {new Date(doc.created_at).toLocaleString()}
                        </div>
                      </div>
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.actionBtnSecondary}
                        style={{ padding: "5px 12px", fontSize: "0.75rem" }}
                      >
                        Open File
                      </a>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Transaction Disputes */}
          <div className={styles.sectionCard}>
            <div className={styles.sectionHeader}>
              <div>
                <h2 className={styles.sectionTitle}>Sale Disputes ({disputes.length})</h2>
                <p className={styles.sectionSubtitle}>
                  Raise or review questions about sale price, terms, or documents.
                </p>
              </div>
              <ShieldAlert size={20} color="#6b7280" />
            </div>

            {disputes.length === 0 ? (
              <div className={styles.emptyBlock} style={{ marginBottom: 16 }}>
                No disputes raised on this sale.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
                {disputes.map((d) => (
                  <div key={d.id} style={{ padding: 14, border: "1px solid #e5e7eb" }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 10,
                      }}
                    >
                      <strong>{d.reason}</strong>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span
                          className={`${styles.badge} ${
                            d.status === "resolved"
                              ? styles.badgeResolved
                              : d.status === "rejected"
                              ? styles.badgeRejected
                              : styles.badgePending
                          }`}
                        >
                          {d.status}
                        </span>
                        {isStaff && d.status === "open" && (
                          <button
                            type="button"
                            className={styles.actionBtnPrimary}
                            style={{ padding: "4px 10px", fontSize: "0.72rem" }}
                            onClick={() => setActiveDispute(d)}
                          >
                            Decide
                          </button>
                        )}
                      </div>
                    </div>
                    {d.resolution_note && (
                      <div style={{ fontSize: "0.82rem", color: "#374151", marginTop: 6 }}>
                        <strong>Resolution:</strong> {d.resolution_note}
                      </div>
                    )}
                    <div style={{ fontSize: "0.72rem", color: "#6b7280", marginTop: 4 }}>
                      Opened {new Date(d.created_at).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={handleOpenDispute}
              style={{ padding: 16, background: "#f9fafb", border: "1px solid #e5e7eb" }}
            >
              <h4 style={{ fontSize: "0.9rem", fontWeight: 800, margin: "0 0 10px" }}>
                Open a Sale Dispute
              </h4>
              <div className={styles.formField}>
                <textarea
                  rows={2}
                  required
                  placeholder="Explain the mismatch or concern with this closing..."
                  className={styles.formTextarea}
                  value={disputeReason}
                  onChange={(e) => setDisputeReason(e.target.value)}
                />
              </div>
              <button type="submit" disabled={openingDispute} className={styles.actionBtnDanger}>
                {openingDispute ? "Submitting..." : "Submit Dispute"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Finance Reject Closing Modal */}
      {rejectModalOpen && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalBox}>
            <button
              type="button"
              className={styles.modalCloseBtn}
              onClick={() => setRejectModalOpen(false)}
            >
              <X size={20} />
            </button>
            <h3 className={styles.modalTitle}>Reject Closing Submission</h3>
            <p className={styles.modalDesc}>
              Tell the seller why this sale cannot be verified yet so they can fix and resubmit it.
            </p>
            <form onSubmit={handleRejectTx}>
              <div className={styles.formField}>
                <label className={styles.formLabel}>Reason</label>
                <textarea
                  rows={3}
                  required
                  minLength={5}
                  className={styles.formTextarea}
                  placeholder="e.g. Uploaded bank receipt is unclear or closing date does not match contract."
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                />
              </div>
              <button
                type="submit"
                disabled={decidingTx}
                className={styles.actionBtnDanger}
                style={{ width: "100%", justifyContent: "center", padding: "10px 16px" }}
              >
                {decidingTx ? "Submitting..." : "Confirm Rejection"}
              </button>
            </form>
          </div>
        </div>
      )}

      <DisputeDecisionModal
        dispute={activeDispute}
        onClose={() => setActiveDispute(null)}
        onDecided={() => {
          setActiveDispute(null);
          setFeedback({ ok: true, msg: "Dispute decision recorded." });
          loadAll();
        }}
        onError={(msg) => setFeedback({ ok: false, msg })}
      />
    </DashboardSubpageShell>
  );
}
