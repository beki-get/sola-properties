"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  CheckCircle2,
  AlertCircle,
  DollarSign,
  Plus,
  CreditCard,
  ShieldAlert,
} from "lucide-react";
import { useAuth } from "../../../../context/AuthContext";
import { commissionApi, disputeApi, Commission, Dispute } from "../../../../lib/api";
import { DashboardSubpageShell } from "../../components/DashboardSubpageShell";
import { DisputeDecisionModal } from "../../components/DisputeDecisionModal";
import styles from "../../components/workstations.module.css";

export default function CommissionStatementPage() {
  const params = useParams<{ id: string }>();
  const commissionId = params?.id;
  const { user } = useAuth();
  const role = user?.role;
  const isStaff = role === "admin" || role === "finance_admin";
  const isSeller = role === "agent" || role === "developer";

  const [statement, setStatement] = useState<Commission | null>(null);
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Staff Approve / Adjust / Pay
  const [approving, setApproving] = useState(false);
  const [adjAmount, setAdjAmount] = useState("");
  const [adjReason, setAdjReason] = useState("");
  const [submittingAdj, setSubmittingAdj] = useState(false);

  const [payAmount, setPayAmount] = useState("");
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10));
  const [payRef, setPayRef] = useState("");
  const [submittingPay, setSubmittingPay] = useState(false);

  // Seller Open Dispute & Staff Decide Dispute
  const [disputeReason, setDisputeReason] = useState("");
  const [openingDispute, setOpeningDispute] = useState(false);
  const [activeDispute, setActiveDispute] = useState<Dispute | null>(null);

  const loadAll = useCallback(async () => {
    if (!commissionId) return;
    setLoading(true);
    try {
      const [stmtRes, dispRes] = await Promise.all([
        commissionApi.getStatement(commissionId),
        disputeApi.listCommissionDisputes(commissionId),
      ]);
      const data = stmtRes.data?.commission || stmtRes.data?.data || null;
      if (stmtRes.ok && data) {
        setStatement(data);
      } else {
        setFeedback({ ok: false, msg: stmtRes.message || "Could not load commission statement." });
      }
      if (dispRes.ok && dispRes.data) {
        setDisputes(dispRes.data.items || dispRes.data.disputes || dispRes.data.data || []);
      }
    } finally {
      setLoading(false);
    }
  }, [commissionId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleApprove = async () => {
    if (!commissionId) return;
    setApproving(true);
    const res = await commissionApi.approveCommission(commissionId);
    setApproving(false);
    if (res.ok) {
      setFeedback({ ok: true, msg: "Commission statement approved for payout." });
      loadAll();
    } else {
      setFeedback({ ok: false, msg: res.message || "Could not approve commission." });
    }
  };

  const handleAddAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commissionId || !adjAmount.trim() || !adjReason.trim()) return;
    setSubmittingAdj(true);
    setFeedback(null);
    const res = await commissionApi.createAdjustment(commissionId, {
      amount: adjAmount.trim(),
      reason: adjReason.trim(),
    });
    setSubmittingAdj(false);
    if (res.ok) {
      setAdjAmount("");
      setAdjReason("");
      setFeedback({ ok: true, msg: "Commission adjustment added." });
      loadAll();
    } else {
      setFeedback({ ok: false, msg: res.message || "Could not save adjustment." });
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commissionId || !payAmount.trim() || !payDate) return;
    setSubmittingPay(true);
    setFeedback(null);
    const res = await commissionApi.recordPayment(commissionId, {
      amount: payAmount.trim(),
      paidOn: payDate,
      reference: payRef.trim() || undefined,
    });
    setSubmittingPay(false);
    if (res.ok) {
      setPayAmount("");
      setPayRef("");
      setFeedback({ ok: true, msg: "Payout payment recorded." });
      loadAll();
    } else {
      setFeedback({ ok: false, msg: res.message || "Could not record payment." });
    }
  };

  const handleOpenDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commissionId || !disputeReason.trim()) return;
    setOpeningDispute(true);
    const res = await disputeApi.openCommissionDispute(commissionId, {
      reason: disputeReason.trim(),
    });
    setOpeningDispute(false);
    if (res.ok) {
      setDisputeReason("");
      setFeedback({ ok: true, msg: "Commission dispute submitted." });
      loadAll();
    } else {
      setFeedback({ ok: false, msg: res.message || "Could not open commission dispute." });
    }
  };

  const saleAmt = Number(statement?.sale_amount ?? statement?.saleAmount ?? 0);
  const totalComm = Number(statement?.total_commission ?? statement?.totalCommission ?? 0);
  const platformFee = Number(statement?.platform_amount ?? statement?.platformAmount ?? 0);
  const sellerShare = Number(statement?.seller_amount ?? statement?.sellerAmount ?? 0);
  const amountOwed = Number(
    statement?.amount_owed ?? statement?.amountOwed ?? platformFee
  );
  const paidTotal = Number(statement?.paid_total ?? statement?.paidTotal ?? 0);
  const outstanding = Number(statement?.outstanding ?? Math.max(0, amountOwed - paidTotal));
  const ratePct = statement?.commission_rate_pct ?? statement?.commissionRatePct;
  const platformPct = statement?.platform_share_pct ?? statement?.platformSharePct;
  const txId = statement?.transaction_id ?? statement?.transactionId;

  return (
    <DashboardSubpageShell
      title={`Commission Statement${statement?.property_title || statement?.propertyTitle ? `: ${statement?.property_title || statement?.propertyTitle}` : ""}`}
      subtitle="Fee breakdown, manual adjustments, payout receipts, and disputes."
      allowedRoles={["agent", "developer", "admin", "finance_admin"]}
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
          <div className={styles.emptyBlock}>Loading commission statement...</div>
        </div>
      ) : !statement ? (
        <div className={styles.sectionCard}>
          <div className={styles.emptyBlock}>Commission statement not found or unavailable.</div>
        </div>
      ) : (
        <div className={styles.workstationWrapper}>
          {/* Header & Financial Summary */}
          <div className={styles.sectionCard}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 12,
                marginBottom: 20,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span
                  className={`${styles.badge} ${
                    statement.status === "paid"
                      ? styles.badgeCompleted
                      : statement.status === "approved"
                      ? styles.badgeActive
                      : styles.badgePending
                  }`}
                >
                  {statement.status}
                </span>
                {ratePct != null && (
                  <span style={{ fontSize: "0.84rem", color: "#4b5563" }}>
                    Rate: <strong>{Number(ratePct).toFixed(2)}%</strong>
                    {platformPct != null ? ` • Platform Share: ${Number(platformPct).toFixed(1)}%` : ""}
                  </span>
                )}
              </div>

              <div style={{ display: "flex", gap: 8 }}>
                {txId && (
                  <Link href={`/dashboard/transactions/${txId}`} className={styles.actionBtnSecondary}>
                    Open Closing Room
                  </Link>
                )}
                {isStaff && statement.status === "pending" && (
                  <button
                    type="button"
                    disabled={approving}
                    onClick={handleApprove}
                    className={styles.actionBtnPrimary}
                  >
                    {approving ? "Approving..." : "Approve Statement"}
                  </button>
                )}
              </div>
            </div>

            <div className={styles.kpiGrid}>
              <div className={styles.kpiCard}>
                <span className={styles.kpiLabel}>Sale Price</span>
                <span className={styles.kpiValue}>{saleAmt.toLocaleString()} ETB</span>
                <span className={styles.kpiSubtext}>Verified closing value</span>
              </div>
              <div className={styles.kpiCard}>
                <span className={styles.kpiLabel}>Total Commission</span>
                <span className={styles.kpiValue}>{totalComm.toLocaleString()} ETB</span>
                <span className={styles.kpiSubtext}>
                  Seller Net: {sellerShare.toLocaleString()} ETB
                </span>
              </div>
              <div className={styles.kpiCard}>
                <span className={styles.kpiLabel}>Amount Owed (With Adjustments)</span>
                <span className={styles.kpiValue}>{amountOwed.toLocaleString()} ETB</span>
                <span className={styles.kpiSubtext}>Paid so far: {paidTotal.toLocaleString()} ETB</span>
              </div>
              <div className={styles.kpiCard}>
                <span className={styles.kpiLabel}>Remaining Balance</span>
                <span className={styles.kpiValue}>{outstanding.toLocaleString()} ETB</span>
                <span className={styles.kpiSubtext}>
                  {outstanding === 0 ? "Settled in full" : "Awaiting payment"}
                </span>
              </div>
            </div>
          </div>

          {/* Adjustments Section */}
          <div className={styles.sectionCard}>
            <div className={styles.sectionHeader}>
              <div>
                <h2 className={styles.sectionTitle}>
                  Adjustments ({statement.adjustments?.length || 0})
                </h2>
                <p className={styles.sectionSubtitle}>
                  Fee corrections or bonus adjustments applied to this commission statement.
                </p>
              </div>
              <DollarSign size={20} color="#6b7280" />
            </div>

            {!statement.adjustments || statement.adjustments.length === 0 ? (
              <div className={styles.emptyBlock} style={{ marginBottom: isStaff ? 16 : 0 }}>
                No adjustments applied.
              </div>
            ) : (
              <div className={styles.tableResponsive} style={{ marginBottom: isStaff ? 20 : 0 }}>
                <table className={styles.dataTable}>
                  <thead>
                    <tr>
                      <th className={styles.tableTh}>Amount (ETB)</th>
                      <th className={styles.tableTh}>Reason</th>
                      <th className={styles.tableTh}>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {statement.adjustments.map((adj) => (
                      <tr key={adj.id} className={styles.tableRow}>
                        <td className={styles.tableTd}>
                          <strong>{Number(adj.amount).toLocaleString()} ETB</strong>
                        </td>
                        <td className={styles.tableTd}>{adj.reason}</td>
                        <td className={styles.tableTd}>
                          {adj.createdAt ? new Date(adj.createdAt).toLocaleString() : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {isStaff && (
              <form
                onSubmit={handleAddAdjustment}
                style={{ padding: 16, background: "#f9fafb", border: "1px solid #e5e7eb" }}
              >
                <h4 style={{ fontSize: "0.9rem", fontWeight: 800, margin: "0 0 10px" }}>
                  Add Fee Adjustment
                </h4>
                <div className={styles.formGrid}>
                  <div className={styles.formField}>
                    <label className={styles.formLabel}>Amount (ETB, can be negative e.g. -500)</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 1500 or -500.00"
                      className={styles.formInput}
                      value={adjAmount}
                      onChange={(e) => setAdjAmount(e.target.value)}
                    />
                  </div>
                  <div className={styles.formField}>
                    <label className={styles.formLabel}>Reason</label>
                    <input
                      type="text"
                      required
                      placeholder="Explain reason for correction"
                      className={styles.formInput}
                      value={adjReason}
                      onChange={(e) => setAdjReason(e.target.value)}
                    />
                  </div>
                </div>
                <button type="submit" disabled={submittingAdj} className={styles.actionBtnSecondary}>
                  <Plus size={14} />
                  <span>{submittingAdj ? "Saving..." : "Record Adjustment"}</span>
                </button>
              </form>
            )}
          </div>

          {/* Payout Payments Section */}
          <div className={styles.sectionCard}>
            <div className={styles.sectionHeader}>
              <div>
                <h2 className={styles.sectionTitle}>
                  Payment Receipts ({statement.payments?.length || 0})
                </h2>
                <p className={styles.sectionSubtitle}>
                  Completed transfers recorded against this statement.
                </p>
              </div>
              <CreditCard size={20} color="#6b7280" />
            </div>

            {!statement.payments || statement.payments.length === 0 ? (
              <div className={styles.emptyBlock} style={{ marginBottom: isStaff ? 16 : 0 }}>
                No payments recorded yet.
              </div>
            ) : (
              <div className={styles.tableResponsive} style={{ marginBottom: isStaff ? 20 : 0 }}>
                <table className={styles.dataTable}>
                  <thead>
                    <tr>
                      <th className={styles.tableTh}>Paid Amount</th>
                      <th className={styles.tableTh}>Payment Date</th>
                      <th className={styles.tableTh}>Reference</th>
                    </tr>
                  </thead>
                  <tbody>
                    {statement.payments.map((p) => (
                      <tr key={p.id} className={styles.tableRow}>
                        <td className={styles.tableTd}>
                          <strong>{Number(p.amount).toLocaleString()} ETB</strong>
                        </td>
                        <td className={styles.tableTd}>
                          {p.paidOn || p.paid_on
                            ? new Date(p.paidOn || p.paid_on!).toLocaleDateString()
                            : "—"}
                        </td>
                        <td className={styles.tableTd}>{p.reference || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {isStaff && statement.status !== "pending" && outstanding > 0 && (
              <form
                onSubmit={handleRecordPayment}
                style={{ padding: 16, background: "#f9fafb", border: "1px solid #e5e7eb" }}
              >
                <h4 style={{ fontSize: "0.9rem", fontWeight: 800, margin: "0 0 10px" }}>
                  Record New Payment
                </h4>
                <div className={styles.formGrid} style={{ gridTemplateColumns: "1fr 1fr 1fr" }}>
                  <div className={styles.formField}>
                    <label className={styles.formLabel}>Amount (ETB)</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 50000"
                      className={styles.formInput}
                      value={payAmount}
                      onChange={(e) => setPayAmount(e.target.value)}
                    />
                  </div>
                  <div className={styles.formField}>
                    <label className={styles.formLabel}>Paid Date</label>
                    <input
                      type="date"
                      required
                      className={styles.formInput}
                      value={payDate}
                      onChange={(e) => setPayDate(e.target.value)}
                    />
                  </div>
                  <div className={styles.formField}>
                    <label className={styles.formLabel}>Bank / Transfer Ref</label>
                    <input
                      type="text"
                      placeholder="e.g. CBE-98234"
                      className={styles.formInput}
                      value={payRef}
                      onChange={(e) => setPayRef(e.target.value)}
                    />
                  </div>
                </div>
                <button type="submit" disabled={submittingPay} className={styles.actionBtnPrimary}>
                  {submittingPay ? "Recording..." : "Save Payment"}
                </button>
              </form>
            )}
          </div>

          {/* Commission Disputes */}
          <div className={styles.sectionCard}>
            <div className={styles.sectionHeader}>
              <div>
                <h2 className={styles.sectionTitle}>Commission Disputes ({disputes.length})</h2>
                <p className={styles.sectionSubtitle}>
                  Flag any rate or fee calculation discrepancy for finance review.
                </p>
              </div>
              <ShieldAlert size={20} color="#6b7280" />
            </div>

            {disputes.length === 0 ? (
              <div className={styles.emptyBlock} style={{ marginBottom: isSeller ? 16 : 0 }}>
                No commission disputes raised.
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
                  </div>
                ))}
              </div>
            )}

            {isSeller && (
              <form
                onSubmit={handleOpenDispute}
                style={{ padding: 16, background: "#f9fafb", border: "1px solid #e5e7eb" }}
              >
                <h4 style={{ fontSize: "0.9rem", fontWeight: 800, margin: "0 0 10px" }}>
                  Open Commission Dispute
                </h4>
                <div className={styles.formField}>
                  <textarea
                    rows={2}
                    required
                    placeholder="Describe the fee or payout question..."
                    className={styles.formTextarea}
                    value={disputeReason}
                    onChange={(e) => setDisputeReason(e.target.value)}
                  />
                </div>
                <button type="submit" disabled={openingDispute} className={styles.actionBtnDanger}>
                  {openingDispute ? "Submitting..." : "Submit Commission Dispute"}
                </button>
              </form>
            )}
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
