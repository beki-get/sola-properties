"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  AlertCircle,
  Download,
  DollarSign,
  Plus,
  X,
  ShieldAlert,
  BarChart3,
} from "lucide-react";
import {
  transactionApi,
  commissionApi,
  disputeApi,
  reportApi,
  Transaction,
  CommissionAgreement,
  Commission,
  Dispute,
  FinanceAdminReport,
} from "../../../lib/api";
import { Pagination, usePagination } from "../../components/Pagination";
import { DisputeDecisionModal } from "./DisputeDecisionModal";
import styles from "./workstations.module.css";

interface FinanceAdminWorkstationProps {
  activeTab:
    | "finance-transactions"
    | "finance-commissions"
    | "finance-disputes"
    | "finance-reports";
}

export function FinanceAdminWorkstation({ activeTab }: FinanceAdminWorkstationProps) {
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Transactions
  const [txs, setTxs] = useState<Transaction[]>([]);
  const [txStatusFilter, setTxStatusFilter] = useState("");
  const [txLoading, setTxLoading] = useState(false);
  const [rejectTxModal, setRejectTxModal] = useState<Transaction | null>(null);
  const [rejectTxReason, setRejectTxReason] = useState("");
  const [rejectTxSubmitting, setRejectTxSubmitting] = useState(false);

  // Commissions & Agreements
  const [agreements, setAgreements] = useState<CommissionAgreement[]>([]);
  const [defaultAgreement, setDefaultAgreement] = useState<CommissionAgreement | null>(null);
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [commStatusFilter, setCommStatusFilter] = useState("");
  const [commLoading, setCommLoading] = useState(false);
  const [createAgreementModal, setCreateAgreementModal] = useState(false);
  const [agreementForm, setAgreementForm] = useState({
    sellerId: "",
    ratePct: 3,
    platformSharePct: 20,
  });

  // Disputes
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [disputeStatusFilter, setDisputeStatusFilter] = useState("");
  const [disputeTypeFilter, setDisputeTypeFilter] = useState<"" | "transaction" | "commission">("");
  const [disputesLoading, setDisputesLoading] = useState(false);
  const [activeDispute, setActiveDispute] = useState<Dispute | null>(null);

  // Reports
  const [report, setReport] = useState<FinanceAdminReport | null>(null);
  const [reportLoading, setReportLoading] = useState(false);

  const txPagination = usePagination(txs, 10);
  const agreementPagination = usePagination(agreements, 8);
  const commissionPagination = usePagination(commissions, 10);
  const disputePagination = usePagination(disputes, 10);

  const loadTab = useCallback(async () => {
    if (activeTab === "finance-transactions") {
      setTxLoading(true);
      const res = await transactionApi.list({
        limit: 50,
        status: txStatusFilter || undefined,
      });
      if (res.ok && res.data) {
        setTxs(res.data.items || res.data.transactions || res.data.data || []);
      }
      setTxLoading(false);
    } else if (activeTab === "finance-commissions") {
      setCommLoading(true);
      const [agrRes, comRes] = await Promise.all([
        commissionApi.getAgreements(),
        commissionApi.listCommissions({
          limit: 50,
          status: commStatusFilter || undefined,
        }),
      ]);
      if (agrRes.ok && agrRes.data) {
        setDefaultAgreement(agrRes.data.defaultAgreement || null);
        setAgreements(agrRes.data.agreements || agrRes.data.data || []);
      }
      if (comRes.ok && comRes.data) {
        setCommissions(comRes.data.data || comRes.data.items || comRes.data.commissions || []);
      }
      setCommLoading(false);
    } else if (activeTab === "finance-disputes") {
      setDisputesLoading(true);
      const res = await disputeApi.listAll({
        limit: 50,
        status: disputeStatusFilter || undefined,
        entityType: disputeTypeFilter || undefined,
      });
      if (res.ok && res.data) {
        setDisputes(res.data.items || []);
      }
      setDisputesLoading(false);
    } else if (activeTab === "finance-reports") {
      setReportLoading(true);
      const res = await reportApi.getFinanceAdminReport();
      if (res.ok && res.data) {
        setReport(res.data.report || res.data.data || null);
      }
      setReportLoading(false);
    }
  }, [activeTab, txStatusFilter, commStatusFilter, disputeStatusFilter, disputeTypeFilter]);

  useEffect(() => {
    setFeedback(null);
  }, [activeTab]);

  useEffect(() => {
    loadTab();
  }, [loadTab]);

  const handleVerifyTx = async (txId: string) => {
    const res = await transactionApi.decide(txId, { decision: "verified" });
    if (res.ok) {
      setFeedback({ ok: true, msg: "Sale verified and commission schedule generated." });
      loadTab();
    } else {
      setFeedback({ ok: false, msg: res.message || "Could not verify sale." });
    }
  };

  const handleRejectTx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTxModal || rejectTxReason.trim().length < 5) {
      setFeedback({ ok: false, msg: "Please enter a clear reason (at least 5 characters)." });
      return;
    }
    setRejectTxSubmitting(true);
    const res = await transactionApi.decide(rejectTxModal.id, {
      decision: "rejected",
      reason: rejectTxReason.trim(),
    });
    setRejectTxSubmitting(false);
    if (res.ok) {
      setRejectTxModal(null);
      setRejectTxReason("");
      setFeedback({ ok: true, msg: "Sale marked rejected with notes." });
      loadTab();
    } else {
      setFeedback({ ok: false, msg: res.message || "Could not reject sale." });
    }
  };

  const handleCreateAgreement = async (e: React.FormEvent) => {
    e.preventDefault();
    const ratePct = Number(agreementForm.ratePct);
    const sharePct = Number(agreementForm.platformSharePct);
    if (!Number.isFinite(ratePct) || ratePct <= 0 || ratePct > 100) {
      setFeedback({ ok: false, msg: "Commission rate (%) must be between 0.1 and 100." });
      return;
    }
    if (!Number.isFinite(sharePct) || sharePct < 0 || sharePct > 100) {
      setFeedback({ ok: false, msg: "Platform share (%) must be between 0 and 100." });
      return;
    }
    const res = await commissionApi.createAgreement({
      sellerId: agreementForm.sellerId.trim() || undefined,
      commissionRatePct: ratePct,
      platformSharePct: sharePct,
    });
    if (res.ok) {
      setCreateAgreementModal(false);
      setAgreementForm({ sellerId: "", ratePct: 3, platformSharePct: 20 });
      setFeedback({ ok: true, msg: "Commission rule saved." });
      loadTab();
    } else {
      setFeedback({ ok: false, msg: res.message || "Could not create commission rule." });
    }
  };

  const allAgreementRows =
    defaultAgreement && !agreements.some((a) => a.id === defaultAgreement.id)
      ? [defaultAgreement, ...agreements]
      : agreements;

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
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {feedback.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span>{feedback.msg}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            style={{ background: "none", border: "none", cursor: "pointer", color: "inherit" }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* 1. PENDING & VERIFIED CLOSINGS */}
      {activeTab === "finance-transactions" && (
        <div className={styles.sectionCard}>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>Deal Closings & Verification</h2>
              <p className={styles.sectionSubtitle}>
                Check submitted sales, inspect uploaded receipts, and verify or return closings.
              </p>
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <select
                className={styles.formSelect}
                style={{ width: "auto" }}
                value={txStatusFilter}
                onChange={(e) => setTxStatusFilter(e.target.value)}
              >
                <option value="">All Statuses</option>
                <option value="submitted">Waiting Check (Submitted)</option>
                <option value="verified">Verified</option>
                <option value="rejected">Rejected</option>
              </select>
              <button
                type="button"
                className={styles.actionBtnSecondary}
                onClick={() => transactionApi.export()}
              >
                <Download size={14} />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          {txLoading ? (
            <div className={styles.emptyBlock}>Loading closed sales...</div>
          ) : txs.length === 0 ? (
            <div className={styles.emptyBlock}>No sales match this filter.</div>
          ) : (
            <>
              <div className={styles.tableResponsive}>
                <table className={styles.dataTable}>
                  <thead>
                    <tr>
                      <th className={styles.tableTh}>Property</th>
                      <th className={styles.tableTh}>Sale Price</th>
                      <th className={styles.tableTh}>Closing Date</th>
                      <th className={styles.tableTh}>Status</th>
                      <th className={styles.tableTh}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {txPagination.pagedItems.map((t) => (
                      <tr key={t.id} className={styles.tableRow}>
                        <td className={styles.tableTd}>
                          <Link
                            href={`/dashboard/transactions/${t.id}`}
                            style={{ fontWeight: 700, color: "#000000", textDecoration: "underline" }}
                          >
                            {t.property_title || t.property_id.slice(0, 8)}
                          </Link>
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
                                  className={styles.actionBtnPrimary}
                                  style={{ padding: "4px 8px", fontSize: "0.72rem" }}
                                  onClick={() => handleVerifyTx(t.id)}
                                >
                                  Verify & Settle
                                </button>
                                <button
                                  type="button"
                                  className={styles.actionBtnDanger}
                                  onClick={() => {
                                    setRejectTxReason("");
                                    setRejectTxModal(t);
                                  }}
                                >
                                  Reject
                                </button>
                              </>
                            )}
                            <Link
                              href={`/dashboard/transactions/${t.id}`}
                              className={styles.actionBtnSecondary}
                              style={{ padding: "4px 8px", fontSize: "0.72rem" }}
                            >
                              Closing Room
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                currentPage={txPagination.page}
                totalItems={txPagination.totalItems}
                pageSize={txPagination.pageSize}
                onPageChange={txPagination.setPage}
                itemName="sales"
              />
            </>
          )}
        </div>
      )}

      {/* 2. COMMISSIONS & AGREEMENTS */}
      {activeTab === "finance-commissions" && (
        <div className={styles.sectionCard}>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>Commissions, Rules & Payouts</h2>
              <p className={styles.sectionSubtitle}>
                Set commission percentages, approve statements, and record seller payouts in ETB.
              </p>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                className={styles.actionBtnPrimary}
                onClick={() => setCreateAgreementModal(true)}
              >
                <Plus size={14} />
                <span>New Rate Rule</span>
              </button>
              <button
                type="button"
                className={styles.actionBtnSecondary}
                onClick={() => commissionApi.exportCommissions()}
              >
                <Download size={14} />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          <h3 style={{ fontSize: "1rem", fontWeight: 800, margin: "0 0 10px" }}>
            Commission Rate Rules ({allAgreementRows.length})
          </h3>
          {allAgreementRows.length === 0 ? (
            <div className={styles.emptyBlock} style={{ marginBottom: 24 }}>
              No commission rate rules saved yet.
            </div>
          ) : (
            <div style={{ marginBottom: 28 }}>
              <div className={styles.tableResponsive}>
                <table className={styles.dataTable}>
                  <thead>
                    <tr>
                      <th className={styles.tableTh}>Applies To</th>
                      <th className={styles.tableTh}>Commission Rate</th>
                      <th className={styles.tableTh}>Platform Share</th>
                      <th className={styles.tableTh}>Effective Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {agreementPagination.pagedItems.map((a) => (
                      <tr key={a.id} className={styles.tableRow}>
                        <td className={styles.tableTd}>
                          {a.seller_name ? (
                            <strong>{a.seller_name}</strong>
                          ) : (
                            <span className={`${styles.badge} ${styles.badgeActive}`}>
                              Default Platform Rule
                            </span>
                          )}
                        </td>
                        <td className={styles.tableTd}>
                          <strong>{Number(a.commission_rate_pct).toFixed(2)}%</strong>
                        </td>
                        <td className={styles.tableTd}>
                          {Number(a.platform_share_pct).toFixed(1)}%
                        </td>
                        <td className={styles.tableTd}>
                          {new Date(a.effective_from || a.created_at).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                currentPage={agreementPagination.page}
                totalItems={agreementPagination.totalItems}
                pageSize={agreementPagination.pageSize}
                onPageChange={agreementPagination.setPage}
                itemName="rules"
              />
            </div>
          )}

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 12,
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <h3 style={{ fontSize: "1rem", fontWeight: 800, margin: 0 }}>
              Commission Statements ({commissions.length})
            </h3>
            <select
              className={styles.formSelect}
              style={{ width: "auto" }}
              value={commStatusFilter}
              onChange={(e) => setCommStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending Approval</option>
              <option value="approved">Approved</option>
              <option value="paid">Paid</option>
            </select>
          </div>

          {commLoading ? (
            <div className={styles.emptyBlock}>Loading commissions...</div>
          ) : commissions.length === 0 ? (
            <div className={styles.emptyBlock}>
              <DollarSign size={32} color="#9ca3af" />
              <h4 className={styles.emptyBlockTitle}>No Commissions Match</h4>
            </div>
          ) : (
            <>
              <div className={styles.tableResponsive}>
                <table className={styles.dataTable}>
                  <thead>
                    <tr>
                      <th className={styles.tableTh}>Reference</th>
                      <th className={styles.tableTh}>Sale Price</th>
                      <th className={styles.tableTh}>Total Commission</th>
                      <th className={styles.tableTh}>Outstanding</th>
                      <th className={styles.tableTh}>Status</th>
                      <th className={styles.tableTh}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {commissionPagination.pagedItems.map((c: any) => {
                      const saleAmt = Number(c.saleAmount ?? c.sale_amount ?? 0);
                      const totalComm = Number(c.totalCommission ?? c.total_commission ?? 0);
                      const outstanding = Number(
                        c.outstanding ?? c.amountOwed ?? c.platformAmount ?? 0
                      );
                      return (
                        <tr key={c.id} className={styles.tableRow}>
                          <td className={styles.tableTd}>
                            <Link
                              href={`/dashboard/commissions/${c.id}`}
                              style={{ fontWeight: 700, color: "#000000", textDecoration: "underline" }}
                            >
                              {c.propertyTitle || c.property_title || c.id.slice(0, 8)}
                            </Link>
                          </td>
                          <td className={styles.tableTd}>{saleAmt.toLocaleString()} ETB</td>
                          <td className={styles.tableTd}>
                            <strong>{totalComm.toLocaleString()} ETB</strong>
                          </td>
                          <td className={styles.tableTd}>{outstanding.toLocaleString()} ETB</td>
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
                                  className={styles.actionBtnPrimary}
                                  style={{ padding: "4px 8px", fontSize: "0.72rem" }}
                                  onClick={async () => {
                                    const res = await commissionApi.approveCommission(c.id);
                                    if (res.ok) {
                                      setFeedback({ ok: true, msg: "Commission approved." });
                                      loadTab();
                                    } else {
                                      setFeedback({
                                        ok: false,
                                        msg: res.message || "Could not approve commission.",
                                      });
                                    }
                                  }}
                                >
                                  Approve
                                </button>
                              )}
                              <Link
                                href={`/dashboard/commissions/${c.id}`}
                                className={styles.actionBtnSecondary}
                                style={{ padding: "4px 8px", fontSize: "0.72rem" }}
                              >
                                Statement & Payouts
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <Pagination
                currentPage={commissionPagination.page}
                totalItems={commissionPagination.totalItems}
                pageSize={commissionPagination.pageSize}
                onPageChange={commissionPagination.setPage}
                itemName="commissions"
              />
            </>
          )}
        </div>
      )}

      {/* 3. FINANCIAL DISPUTES */}
      {activeTab === "finance-disputes" && (
        <div className={styles.sectionCard}>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>Transaction & Commission Disputes</h2>
              <p className={styles.sectionSubtitle}>
                Review financial claims raised by buyers, agents, or developers.
              </p>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <select
                className={styles.formSelect}
                style={{ width: "auto" }}
                value={disputeTypeFilter}
                onChange={(e) => setDisputeTypeFilter(e.target.value as any)}
              >
                <option value="">All Types</option>
                <option value="transaction">Sales / Transactions</option>
                <option value="commission">Commissions</option>
              </select>
              <select
                className={styles.formSelect}
                style={{ width: "auto" }}
                value={disputeStatusFilter}
                onChange={(e) => setDisputeStatusFilter(e.target.value)}
              >
                <option value="">All Statuses</option>
                <option value="open">Open</option>
                <option value="resolved">Resolved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>

          {disputesLoading ? (
            <div className={styles.emptyBlock}>Loading disputes...</div>
          ) : disputes.length === 0 ? (
            <div className={styles.emptyBlock}>
              <ShieldAlert size={32} color="#9ca3af" />
              <h4 className={styles.emptyBlockTitle}>No Disputes Found</h4>
            </div>
          ) : (
            <>
              <div className={styles.tableResponsive}>
                <table className={styles.dataTable}>
                  <thead>
                    <tr>
                      <th className={styles.tableTh}>Type</th>
                      <th className={styles.tableTh}>Property / Ref</th>
                      <th className={styles.tableTh}>Reason</th>
                      <th className={styles.tableTh}>Status</th>
                      <th className={styles.tableTh}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {disputePagination.pagedItems.map((d) => {
                      const targetHref =
                        d.entity_type === "commission" || d.commission_id
                          ? `/dashboard/commissions/${d.commission_id || d.entity_id}`
                          : `/dashboard/transactions/${d.transaction_id || d.entity_id}`;
                      return (
                        <tr key={d.id} className={styles.tableRow}>
                          <td className={styles.tableTd}>
                            <strong style={{ textTransform: "capitalize" }}>
                              {d.entity_type || (d.commission_id ? "commission" : "transaction")}
                            </strong>
                          </td>
                          <td className={styles.tableTd}>
                            <Link
                              href={targetHref}
                              style={{ fontWeight: 700, color: "#000000", textDecoration: "underline" }}
                            >
                              {d.property_title || d.reference_code || d.id.slice(0, 8)}
                            </Link>
                          </td>
                          <td className={styles.tableTd}>{d.reason}</td>
                          <td className={styles.tableTd}>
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
                          </td>
                          <td className={styles.tableTd}>
                            <div style={{ display: "flex", gap: 6 }}>
                              {d.status === "open" && (
                                <button
                                  type="button"
                                  className={styles.actionBtnPrimary}
                                  style={{ padding: "4px 8px", fontSize: "0.72rem" }}
                                  onClick={() => setActiveDispute(d)}
                                >
                                  Decide
                                </button>
                              )}
                              <Link
                                href={targetHref}
                                className={styles.actionBtnSecondary}
                                style={{ padding: "4px 8px", fontSize: "0.72rem" }}
                              >
                                Open Record
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <Pagination
                currentPage={disputePagination.page}
                totalItems={disputePagination.totalItems}
                pageSize={disputePagination.pageSize}
                onPageChange={disputePagination.setPage}
                itemName="disputes"
              />
            </>
          )}
        </div>
      )}

      {/* 4. FINANCE REPORTS */}
      {activeTab === "finance-reports" && (
        <div className={styles.sectionCard}>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>Finance Summary Report</h2>
              <p className={styles.sectionSubtitle}>
                Verified closing values, fee totals, payouts, and open disputes in ETB.
              </p>
            </div>
            <BarChart3 size={20} color="#6b7280" />
          </div>

          {reportLoading ? (
            <div className={styles.emptyBlock}>Calculating totals...</div>
          ) : (
            <div className={styles.kpiGrid}>
              <div className={styles.kpiCard}>
                <span className={styles.kpiLabel}>Verified Sales Volume</span>
                <span className={styles.kpiValue}>
                  {Number(report?.sales?.totalSalesValue ?? 0).toLocaleString()} ETB
                </span>
                <span className={styles.kpiSubtext}>
                  {report?.sales?.totalSalesCount ?? 0} verified closings
                </span>
              </div>
              <div className={styles.kpiCard}>
                <span className={styles.kpiLabel}>Total Commissions</span>
                <span className={styles.kpiValue}>
                  {Number(report?.commissions?.totalCommission ?? 0).toLocaleString()} ETB
                </span>
                <span className={styles.kpiSubtext}>
                  Platform share: {Number(report?.commissions?.platformAmount ?? 0).toLocaleString()} ETB
                </span>
              </div>
              <div className={styles.kpiCard}>
                <span className={styles.kpiLabel}>Paid Out / Settled</span>
                <span className={styles.kpiValue}>
                  {Number(report?.commissions?.amountPaid ?? 0).toLocaleString()} ETB
                </span>
                <span className={styles.kpiSubtext}>Confirmed commission payments</span>
              </div>
              <div className={styles.kpiCard}>
                <span className={styles.kpiLabel}>Outstanding Balance</span>
                <span className={styles.kpiValue}>
                  {Number(report?.commissions?.outstandingAmount ?? 0).toLocaleString()} ETB
                </span>
                <span className={styles.kpiSubtext}>
                  Open disputes: {report?.openDisputes ?? 0}
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* REJECT CLOSING MODAL */}
      {rejectTxModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalBox}>
            <button
              type="button"
              className={styles.modalCloseBtn}
              onClick={() => setRejectTxModal(null)}
            >
              <X size={20} />
            </button>
            <h3 className={styles.modalTitle}>Reject Closing Submission</h3>
            <p className={styles.modalDesc}>
              Property: <strong>{rejectTxModal.property_title || rejectTxModal.id.slice(0, 8)}</strong>
            </p>
            <form onSubmit={handleRejectTx}>
              <div className={styles.formField}>
                <label className={styles.formLabel}>Reason for Rejection</label>
                <textarea
                  rows={3}
                  required
                  minLength={5}
                  className={styles.formTextarea}
                  placeholder="Explain what needs correction before verifying..."
                  value={rejectTxReason}
                  onChange={(e) => setRejectTxReason(e.target.value)}
                />
              </div>
              <button
                type="submit"
                disabled={rejectTxSubmitting}
                className={styles.actionBtnDanger}
                style={{ width: "100%", justifyContent: "center", padding: "10px 16px" }}
              >
                {rejectTxSubmitting ? "Submitting..." : "Confirm Rejection"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* CREATE AGREEMENT MODAL */}
      {createAgreementModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalBox}>
            <button
              type="button"
              className={styles.modalCloseBtn}
              onClick={() => setCreateAgreementModal(false)}
            >
              <X size={20} />
            </button>
            <h3 className={styles.modalTitle}>New Commission Rate Rule</h3>
            <p className={styles.modalDesc}>
              Leave Seller User ID empty to update the default platform rule.
            </p>
            <form onSubmit={handleCreateAgreement}>
              <div className={styles.formField}>
                <label className={styles.formLabel}>Seller User ID (Optional)</label>
                <input
                  type="text"
                  placeholder="Paste seller UUID or leave blank for default rule"
                  className={styles.formInput}
                  value={agreementForm.sellerId}
                  onChange={(e) =>
                    setAgreementForm({ ...agreementForm, sellerId: e.target.value })
                  }
                />
              </div>
              <div className={styles.formGrid}>
                <div className={styles.formField}>
                  <label className={styles.formLabel}>Commission Rate (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={0.1}
                    max={100}
                    required
                    className={styles.formInput}
                    value={agreementForm.ratePct}
                    onChange={(e) =>
                      setAgreementForm({ ...agreementForm, ratePct: Number(e.target.value) })
                    }
                  />
                </div>
                <div className={styles.formField}>
                  <label className={styles.formLabel}>Platform Share (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    max={100}
                    required
                    className={styles.formInput}
                    value={agreementForm.platformSharePct}
                    onChange={(e) =>
                      setAgreementForm({
                        ...agreementForm,
                        platformSharePct: Number(e.target.value),
                      })
                    }
                  />
                </div>
              </div>
              <button
                type="submit"
                className={styles.actionBtnPrimary}
                style={{ width: "100%", justifyContent: "center" }}
              >
                Save Rate Rule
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
          loadTab();
        }}
        onError={(msg) => setFeedback({ ok: false, msg })}
      />
    </div>
  );
}
