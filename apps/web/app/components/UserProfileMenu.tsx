"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, LogOut, User } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import styles from "./userProfileMenu.module.css";

interface UserProfileMenuProps {
  variant?: "dashboard" | "navbar";
  showStatusPill?: boolean;
}

function getInitials(name?: string | null) {
  if (!name) return "";
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function UserProfileMenu({
  variant = "dashboard",
  showStatusPill = false,
}: UserProfileMenuProps) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  if (!user) return null;

  const initials = getInitials(user.fullName);
  const roleLabel = (user.role || "buyer").replace(/_/g, " ");
  const isNav = variant === "navbar";

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    setOpen(false);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div ref={wrapperRef} className={styles.menuWrapper}>
      <button
        type="button"
        className={isNav ? styles.navTrigger : styles.dashTrigger}
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Open profile menu"
        title="Profile & Logout"
      >
        <div className={isNav ? styles.navAvatar : styles.dashAvatar}>
          {initials || <User size={14} />}
        </div>

        {isNav ? (
          <span className={styles.navName}>{user.fullName || "My Account"}</span>
        ) : (
          <div className={styles.userTextWrap}>
            <span className={styles.dashName}>{user.fullName || "My Account"}</span>
            <div className={styles.userMetaRow}>
              <span>{roleLabel}</span>
              {showStatusPill && user.status && user.status !== "approved" && (
                <span
                  className={`${styles.statusBadge} ${
                    user.status === "rejected" ? styles.statusRejected : styles.statusPending
                  }`}
                >
                  {user.status}
                </span>
              )}
            </div>
          </div>
        )}

        <ChevronDown
          size={14}
          className={`${styles.chevron} ${open ? styles.chevronOpen : ""}`}
        />
      </button>

      {open && (
        <div className={styles.popover} role="menu" aria-label="Account menu">
          <div className={styles.popoverHeader}>
            <div className={styles.popoverFullName}>{user.fullName || "My Account"}</div>
            {user.email && <div className={styles.popoverEmail}>{user.email}</div>}
          </div>

          <Link
            href="/profile"
            role="menuitem"
            className={styles.menuItemLink}
            onClick={() => setOpen(false)}
          >
            <User size={15} />
            <span>Profile</span>
          </Link>

          <button
            type="button"
            role="menuitem"
            className={`${styles.menuItemBtn} ${styles.menuItemDanger}`}
            onClick={handleLogout}
            disabled={loggingOut}
          >
            <LogOut size={15} />
            <span>{loggingOut ? "Logging out..." : "Logout"}</span>
          </button>
        </div>
      )}
    </div>
  );
}

export default UserProfileMenu;
