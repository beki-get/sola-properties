"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import { Dispute, disputeApi } from "../../../lib/api";
import styles from "./workstations.module.css";

interface DisputeDecisionModalProps {
  dispute: Dispute | null;
  onClose: () => void;
  onDecided: (decision: "resolved" | "rejected", note: string) => void;
  onError: (msg: string) => void;
}

export function DisputeDecisionModal({
  dispute,
  onClose,
  onDecided,
  onError,
}: DisputeDecisionModalProps) {
  const [decision, setDecision] = useState<"resolved" | "rejected">("resolved");
  const [resolutionNote, setResolutionNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!dispute) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolutionNote.trim()) {
      onError("Please provide a resolution note.");
      return;
    }
    setSubmitting(true);
    const res = await disputeApi.decide(dispute.id, {
      decision,
      resolution_note: resolutionNote.trim(),
    });
    setSubmitting(false);
    if (res.ok) {
      const savedNote = resolutionNote.trim();
      setResolutionNote("");
      onDecided(decision, savedNote);
    } else {
      onError(res.message || "Could not record dispute decision.");
    }
  };

  return (
    <div className={styles.modalOverlay}>
      <div className={styles.modalBox}>
        <button type="button" className={styles.modalCloseBtn} onClick={onClose}>
          <X size={20} />
        </button>
        <h3 className={styles.modalTitle}>Decide Financial Dispute</h3>
        <p className={styles.modalDesc}>
          Reason raised: <strong>{dispute.reason}</strong>
        </p>

        <form onSubmit={handleSubmit}>
          <div className={styles.formField}>
            <label className={styles.formLabel}>Outcome</label>
            <select
              className={styles.formSelect}
              value={decision}
              onChange={(e) => setDecision(e.target.value as any)}
            >
              <option value="resolved">Resolved (Accept Adjustment / Fix)</option>
              <option value="rejected">Rejected (Dismiss Claim)</option>
            </select>
          </div>
          <div className={styles.formField}>
            <label className={styles.formLabel}>Decision Explanation</label>
            <textarea
              rows={3}
              required
              className={styles.formTextarea}
              placeholder="Explain the review finding for the buyer and seller..."
              value={resolutionNote}
              onChange={(e) => setResolutionNote(e.target.value)}
            />
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button
              type="button"
              className={styles.actionBtnSecondary}
              style={{ flex: 1, justifyContent: "center" }}
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={styles.actionBtnPrimary}
              style={{ flex: 1, justifyContent: "center" }}
            >
              {submitting ? "Saving..." : "Submit Decision"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
