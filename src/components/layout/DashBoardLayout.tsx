import { displayName, nameInitials } from "../../helpers/names";
import { useMemo, useState, type ReactNode } from "react";
import "./style.css";
import TopBar from "./TopBar";
import SideBar from "./SideBar";
import Footer from "./Footer";
import type { NavSection } from "./types";
import { useAuth } from "../../context/useAuth";
import { usePermissions } from "../../hooks/usePermissions";
import { isStaffRole } from "../../api/types/auth";
import { roleLabel } from "../../helpers/institution";
import { ADMIN_NAV } from "../../config/AdminNavConfig";
import { STUDENT_NAV } from "../../config/SttudentNavConfig";
import { SUPERVISOR_NAV } from "../../config/SuperviorNavConfig";

// ─── Dashboard Layout ─────────────────────────────────────────────────────────
type DashBoardLayoutProps = {
  children?: ReactNode;
  pageTitle?: string;
  breadcrumb?: string[];
};

export default function DashBoardLayout({
  children,
  pageTitle,
  breadcrumb,
}: DashBoardLayoutProps) {
  const { user } = useAuth();

  // Auto-select nav based on role — no layout needs to pass it manually
  const baseNav: NavSection[] =
    isStaffRole(user)
      ? (ADMIN_NAV as NavSection[])
      : user?.role === "school_supervisor"
        ? (SUPERVISOR_NAV as NavSection[])
        : (STUDENT_NAV as NavSection[]);

  // Coordinators share the admin nav, minus the entries whose screens they
  // cannot use at all. Sections left empty by the filter drop out too.
  const perms = usePermissions();
  const isAdmin = perms.canEdit;
  const nav: NavSection[] = useMemo(() => {
    return baseNav
      .map((section) => ({
        ...section,
        items: section.items
          .filter((item) => isAdmin || !item.adminOnly)
          .filter((item) => !item.requires || perms[item.requires])
          .map((item) =>
            item.children
              ? {
                  ...item,
                  children: item.children.filter(
                    (c) => isAdmin || !c.adminOnly,
                  ),
                }
              : item,
          )
          .filter((item) => !item.children || item.children.length > 0),
      }))
      .filter((section) => section.items.length > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseNav, isAdmin, perms.manageFeatures, perms.manageAdmins, perms.manageCoordinators]);

  // Sidebar collapsed state — persisted in localStorage
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem("sidebar_collapsed") === "true";
    } catch {
      return false;
    }
  });

  // Mobile drawer open state
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("sidebar_collapsed", String(next));
      } catch {
        /* localStorage unavailable */
      }
      return next;
    });
  };

  const toggleMobile = () => setMobileOpen((o) => !o);
  const closeMobile = () => setMobileOpen(false);

  const userName = displayName(user, "User");
  const userInitials = nameInitials(user);
  const userRole =
    user?.role === "admin" ? "Administrator" : roleLabel(user?.role || "student");

  return (
    <div className={`dash-shell${collapsed ? " dash-shell--collapsed" : ""}`}>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div className="dash-mobile-backdrop" onClick={closeMobile} />
      )}

      {/* Fixed Sidebar */}
      <SideBar
        nav={nav}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCollapseToggle={toggleCollapse}
        onMobileClose={closeMobile}
      />

      {/* Scrollable main column */}
      <div className="dash-main">
        {/* Fixed Topbar */}
        <TopBar
          pageTitle={pageTitle}
          breadcrumb={breadcrumb}
          userName={userName}
          userInitials={userInitials}
          userRole={userRole}
          collapsed={collapsed}
          onMobileMenuToggle={toggleMobile}
        />
        {/* Page content */}
        <main className="dash-content">{children}</main>
        {/* Footer */}
        <Footer />
      </div>
    </div>
  );
}
