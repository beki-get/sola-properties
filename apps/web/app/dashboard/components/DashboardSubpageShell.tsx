"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { ProtectedRoute, useAuth } from "../../../context/AuthContext";
import { NotificationDrawer } from "./NotificationDrawer";
import dashStyles from "../dashboard.module.css";

interface DashboardSubpageShellProps {
  title: string;
  subtitle?: string;
  backHref?: string;
  backLabel?: string;
  allowedRoles?: Array<"buyer" | "agent" | "developer" | "admin" | "finance_admin">;
  children: React.ReactNode;
}

function ShellInner({
  title,
  subtitle,
  backHref = "/dashboard",
  backLabel = "Back to Dashboard",
  allowedRoles,
  children,
}: DashboardSubpageShellProps) {
  const { user, isLoading } = useAuth();

  const initials = (user?.fullName || "U")
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const isRoleBlocked =
    !isLoading &&
    Boolean(allowedRoles && user && !allowedRoles.includes(user.role));

  return (
    <div className={dashStyles.dashWrapper}>
      <header className={dashStyles.dashHeader}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Link href="/" className={dashStyles.brandLink}>
            <div className={dashStyles.brandIcon}>
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#ffffff"
                strokeWidth="2.5"
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2" />
                <path d="M12 20v2" />
                <path d="m4.93 4.93 1.41 1.41" />
                <path d="m17.66 17.66 1.41 1.41" />
                <path d="M2 12h2" />
                <path d="M20 12h2" />
                <path d="m6.34 17.66-1.41 1.41" />
                <path d="m19.07 4.93-1.41 1.41" />
              </svg>
            </div>
            <span>Sola Properties</span>
          </Link>

          <Link
            href={backHref}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "6px 12px",
              border: "1px solid #d1d5db",
              background: "#ffffff",
              color: "#111827",
              fontSize: "0.78rem",
              fontWeight: 700,
              textDecoration: "none",
            }}
          >
            <ArrowLeft size={14} />
            <span>{backLabel}</span>
          </Link>
        </div>

        <div className={dashStyles.userNavRight}>
          <NotificationDrawer />
          <Link href="/profile" className={dashStyles.userInfoBadge}>
            <div className={dashStyles.userAvatar}>{initials}</div>
            <div className={dashStyles.userTextWrap}>
              <span className={dashStyles.userName}>{user?.fullName || "Account"}</span>
              <span className={dashStyles.userRoleStatus}>
                <ShieldCheck size={11} />
                <span style={{ textTransform: "capitalize" }}>
                  {(user?.role || "").replace(/_/g, " ")}
                </span>
              </span>
            </div>
          </Link>
        </div>
      </header>

      <main style={{ maxWidth: 1200, width: "100%", margin: "0 auto", padding: "32px 24px 64px" }}>
        <div style={{ marginBottom: 24 }}>
          <h1
            style={{
              fontSize: "1.8rem",
              fontWeight: 900,
              letterSpacing: "-0.02em",
              color: "#000000",
              margin: 0,
            }}
          >
            {title}
          </h1>
          {subtitle && (
            <p style={{ fontSize: "0.9rem", color: "#6b7280", margin: "6px 0 0" }}>
              {subtitle}
            </p>
          )}
        </div>

        {isRoleBlocked ? (
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e5e7eb",
              padding: 32,
              textAlign: "center",
            }}
          >
            <h2 style={{ fontSize: "1.15rem", fontWeight: 800, margin: "0 0 8px" }}>
              Page Not Available for Your Account
            </h2>
            <p style={{ fontSize: "0.88rem", color: "#6b7280", marginBottom: 20 }}>
              Your account role does not have access to this workspace page.
            </p>
            <Link
              href={backHref}
              style={{
                display: "inline-block",
                padding: "10px 20px",
                background: "#000000",
                color: "#ffffff",
                fontWeight: 700,
                textDecoration: "none",
                fontSize: "0.82rem",
                textTransform: "uppercase",
              }}
            >
              Return to Dashboard
            </Link>
          </div>
        ) : (
          children
        )}
      </main>
    </div>
  );
}

export function DashboardSubpageShell(props: DashboardSubpageShellProps) {
  return (
    <ProtectedRoute>
      <ShellInner {...props} />
    </ProtectedRoute>
  );
}
