"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { UserProfileMenu } from "./UserProfileMenu";
import { BrandLogo } from "./BrandLogo";
import styles from "./navbar.module.css";

export function Navbar() {
  const pathname = usePathname();
  const { isAuthenticated, user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <header className={styles.header}>
      <Link href="/" className={styles.brandLink}>
        <BrandLogo size={34} />
        <span>Sola Properties</span>
      </Link>

      <nav className={styles.navLinks}>
        <Link
          href="/properties"
          className={`${styles.navItem} ${pathname === "/properties" ? styles.navItemActive : ""}`}
        >
          Properties
        </Link>
        <Link
          href="/projects"
          className={`${styles.navItem} ${pathname.startsWith("/projects") ? styles.navItemActive : ""}`}
        >
          Developments
        </Link>
        <Link
          href="/properties/compare"
          className={`${styles.navItem} ${pathname === "/properties/compare" ? styles.navItemActive : ""}`}
        >
          Compare
        </Link>
      </nav>

      <div className={styles.headerRight}>
        {isAuthenticated && user ? (
          <>
            <Link href="/dashboard" className={styles.dashboardBtn}>
              Dashboard
            </Link>

            <UserProfileMenu variant="navbar" />
          </>
        ) : (
          <>
            <Link href="/login" className={styles.signInLink}>
              Sign In
            </Link>
            <Link href="/register" className={styles.registerBtn}>
              Register
            </Link>
          </>
        )}

        <button
          type="button"
          className={styles.mobileMenuBtn}
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {mobileOpen && (
        <nav className={styles.mobileDrawer} aria-label="Mobile Navigation">
          <Link
            href="/properties"
            className={`${styles.mobileNavLink} ${pathname === "/properties" ? styles.mobileNavLinkActive : ""}`}
            onClick={() => setMobileOpen(false)}
          >
            Properties
          </Link>
          <Link
            href="/projects"
            className={`${styles.mobileNavLink} ${pathname.startsWith("/projects") ? styles.mobileNavLinkActive : ""}`}
            onClick={() => setMobileOpen(false)}
          >
            Developments
          </Link>
          <Link
            href="/properties/compare"
            className={`${styles.mobileNavLink} ${pathname === "/properties/compare" ? styles.mobileNavLinkActive : ""}`}
            onClick={() => setMobileOpen(false)}
          >
            Compare
          </Link>

          <div className={styles.mobileDrawerFooter}>
            {isAuthenticated && user ? (
              <Link
                href="/dashboard"
                className={styles.mobilePrimaryLink}
                onClick={() => setMobileOpen(false)}
              >
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className={styles.mobileSecondaryLink}
                  onClick={() => setMobileOpen(false)}
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className={styles.mobilePrimaryLink}
                  onClick={() => setMobileOpen(false)}
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}

export default Navbar;
