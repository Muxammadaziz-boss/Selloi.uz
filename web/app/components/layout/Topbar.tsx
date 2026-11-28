"use client";

import React, { useState, useEffect, useRef } from "react";
import { useLanguage } from "../../lib/i18n";
import {
  IconSearch,
  IconSun,
  IconMoon,
  IconRefresh,
  IconBuildingStore,
  IconPlus,
  IconChevronDown,
  IconLogout,
  IconCheck,
  IconSparkles,
  IconShieldLock,
  IconUser,
  IconMenu2,
} from "@tabler/icons-react";

export interface OrganizationItem {
  id: number;
  name: string;
  slug?: string;
  plan?: string;
  is_owner?: boolean;
}

export interface TopbarProps {
  breadcrumb: string;
  tabTitle: string;
  organizations: OrganizationItem[];
  activeOrgId: number;
  onSelectOrg: (orgId: number) => void;
  onOpenNewStoreModal: () => void;
  theme: "dark" | "light";
  onToggleTheme: () => void;
  loading: boolean;
  onRefresh: () => void;
  adminName?: string;
  adminRole?: string;
  adminAvatarUrl?: string;
  aiModel?: string;
  onLogout: () => void;
  onOpenProfile: () => void;
  isPlatformOwner?: boolean;
  isStrictPlatformOwner?: boolean;
  zone?: "store" | "platform";
  onOpenCommandPalette?: () => void;
  onToggleMobileNav?: () => void;
  onSwitchZone?: (zone: "store" | "platform") => void;
  onReturnToAdmin?: () => void;
}

export function Topbar({
  breadcrumb,
  tabTitle,
  organizations,
  activeOrgId,
  onSelectOrg,
  onOpenNewStoreModal,
  theme,
  onToggleTheme,
  loading,
  onRefresh,
  adminName = "Admin",
  adminRole = "admin",
  adminAvatarUrl,
  aiModel = "gemini-3.1-flash-lite",
  onLogout,
  onOpenProfile,
  isPlatformOwner = false,
  isStrictPlatformOwner = false,
  zone = "store",
  onOpenCommandPalette,
  onToggleMobileNav,
  onSwitchZone: _onSwitchZone,
  onReturnToAdmin,
}: TopbarProps) {
  const { language, setLanguage, t } = useLanguage();
  const [showOrgMenu, setShowOrgMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [avatarFailed, setAvatarFailed] = useState(false);
  const avatarImgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setAvatarFailed(false);
    const img = avatarImgRef.current;
    if (img && img.complete && img.naturalWidth === 0) {
      setAvatarFailed(true);
    }
  }, [adminAvatarUrl]);

  const currentOrg = organizations.find((o) => o.id === activeOrgId) || {
    id: activeOrgId,
    name: "Asosiy Do'kon",
    plan: "pro",
  };

  return (
    <header
      className="d-flex align-items-center justify-content-between px-3 py-2 border-bottom flex-shrink-0 topbar-container selloi-glass-bar"
      style={{
        height: "56px",
        borderColor: "var(--border-subtle)",
        position: "sticky",
        top: 0,
        zIndex: 1010,
      }}
    >
      {/* Left: Mobile Nav Toggle + Store Selector & Breadcrumb */}
      <div className="d-flex align-items-center gap-2 gap-sm-3 overflow-hidden">
        {/* Mobile Hamburger Drawer Trigger */}
        <button
          type="button"
          onClick={onToggleMobileNav}
          className="btn btn-ghost-secondary p-1 d-md-none d-flex align-items-center justify-content-center flex-shrink-0"
          style={{
            width: "36px",
            height: "36px",
            color: "var(--text-secondary)",
            border: "1px solid var(--border-subtle)",
            borderRadius: "var(--radius-sm)",
          }}
          aria-label="Menyuni ochish"
          title="Menyu"
        >
          <IconMenu2 size={18} />
        </button>

        {/* Admin Panel Identity Pill OR Tenant Store Dropdown */}
        {zone === "platform" ? (
          <div
            className="d-flex align-items-center gap-2 px-2.5 py-1.5 rounded-2 border"
            style={{
              backgroundColor: "var(--accent-subtle)",
              borderColor: "var(--accent-border)",
              color: "var(--text-primary)",
              fontSize: "0.8rem",
            }}
          >
            <IconShieldLock size={15} style={{ color: "var(--accent)" }} className="flex-shrink-0" />
            <span className="fw-semibold text-nowrap">
              {isStrictPlatformOwner ? "Sayt Egasi" : "Sayt Admini"}
            </span>
          </div>
        ) : (
        <div className="position-relative">
          <button
            type="button"
            onClick={() => setShowOrgMenu(!showOrgMenu)}
            className="d-flex align-items-center gap-1.5 gap-sm-2 px-2 py-1.5 rounded-2 border text-start transition-all"
            style={{
              backgroundColor: "var(--bg-surface-elevated)",
              borderColor: "var(--border-default)",
              color: "var(--text-primary)",
              fontSize: "0.82rem",
              cursor: "pointer",
              maxWidth: "200px",
            }}
          >
            <IconBuildingStore size={15} style={{ color: "var(--accent)" }} className="flex-shrink-0" />
            <span className="fw-medium text-truncate" style={{ maxWidth: "110px" }}>
              {currentOrg.name}
            </span>
            <span
              className="badge rounded-pill text-uppercase d-none d-sm-inline-flex"
              style={{
                fontSize: "0.62rem",
                padding: "2px 6px",
                backgroundColor: "var(--accent-subtle)",
                color: "var(--accent-text)",
              }}
            >
              {currentOrg.plan || "PRO"}
            </span>
            <IconChevronDown size={13} style={{ color: "var(--text-secondary)" }} className="flex-shrink-0" />
          </button>

          {/* Org Dropdown Menu */}
          {showOrgMenu && (
            <>
              <div
                className="position-fixed top-0 start-0 w-100 h-100"
                style={{ zIndex: 1025 }}
                onClick={() => setShowOrgMenu(false)}
              />
              <div
                className="position-absolute start-0 mt-1 py-1 rounded-2 border shadow-lg"
                style={{
                  top: "100%",
                  minWidth: "240px",
                  backgroundColor: "var(--bg-surface-elevated)",
                  borderColor: "var(--border-default)",
                  zIndex: 1030,
                }}
              >
                <div
                  className="px-3 py-1.5 text-uppercase fw-semibold"
                  style={{
                    fontSize: "0.65rem",
                    letterSpacing: "0.06em",
                    color: "var(--text-tertiary)",
                  }}
                >
                  {t("topbar.stores_list")} ({organizations.length})
                </div>

                <div className="py-1" style={{ maxHeight: "200px", overflowY: "auto" }}>
                  {organizations.map((org) => {
                    const isSelected = org.id === activeOrgId;
                    return (
                      <button
                        key={org.id}
                        type="button"
                        onClick={() => {
                          onSelectOrg(org.id);
                          setShowOrgMenu(false);
                        }}
                        className="d-flex align-items-center justify-content-between w-100 px-3 py-1.5 text-start border-0 transition-fast"
                        style={{
                          backgroundColor: isSelected ? "var(--bg-surface-hover)" : "transparent",
                          color: isSelected ? "var(--text-primary)" : "var(--text-secondary)",
                          fontSize: "0.8rem",
                          cursor: "pointer",
                        }}
                      >
                        <div className="d-flex align-items-center gap-2 text-truncate">
                          <IconBuildingStore size={14} style={{ color: isSelected ? "var(--accent)" : "inherit" }} />
                          <span className="text-truncate">{org.name}</span>
                        </div>
                        {isSelected && <IconCheck size={14} style={{ color: "var(--accent)" }} />}
                      </button>
                    );
                  })}
                </div>

                <div className="border-top my-1" style={{ borderColor: "var(--border-subtle)" }} />
                <button
                  type="button"
                  onClick={() => {
                    setShowOrgMenu(false);
                    onOpenNewStoreModal();
                  }}
                  className="d-flex align-items-center gap-2 w-100 px-3 py-1.5 text-start border-0 fw-medium"
                  style={{
                    backgroundColor: "transparent",
                    color: "var(--accent)",
                    fontSize: "0.8rem",
                    cursor: "pointer",
                  }}
                >
                  <IconPlus size={14} />
                  <span>{t("topbar.new_store")}</span>
                </button>
              </div>
            </>
          )}
        </div>
        )}

        {/* Breadcrumb Info */}
        <div className="d-none d-md-flex align-items-center gap-1.5 text-secondary small">
          <span style={{ fontSize: "0.75rem", opacity: 0.6 }}>/</span>
          <span
            className="font-monospace text-uppercase"
            style={{ fontSize: "0.72rem", letterSpacing: "0.05em", color: "var(--text-secondary)" }}
          >
            {breadcrumb}
          </span>
        </div>
      </div>

      {/* Middle: Quick Search & Command Palette Trigger */}
      <button
        type="button"
        className="d-none d-lg-flex align-items-center justify-content-between px-2.5 py-1 rounded-2 border cursor-pointer"
        style={{
          width: "240px",
          backgroundColor: "var(--bg-canvas)",
          borderColor: "var(--border-subtle)",
          color: "var(--text-secondary)",
          fontSize: "0.78rem",
          outline: "none",
        }}
        onClick={onOpenCommandPalette}
      >
        <span className="d-flex align-items-center gap-2 text-truncate">
          <IconSearch size={14} aria-hidden="true" style={{ color: "var(--text-tertiary)", flexShrink: 0 }} />
          <span className="text-truncate">{t("topbar.search_placeholder")}</span>
        </span>
        <span
          aria-hidden="true"
          className="badge rounded-1 font-monospace border flex-shrink-0"
          style={{
            fontSize: "0.65rem",
            backgroundColor: "var(--bg-surface-elevated)",
            borderColor: "var(--border-subtle)",
            color: "var(--text-secondary)",
          }}
        >
          ⌘K
        </span>
      </button>

      {/* Right Controls: AI status (store mode), Refresh, Theme Toggle, Language Switcher, Profile */}
      <div className="d-flex align-items-center gap-2">
        {/* AI Engine Status Indicator (Store Dashboard only) */}
        {zone !== "platform" && (
        <div
          className="d-none d-sm-flex align-items-center gap-1.5 px-2 py-1 rounded-pill border"
          style={{
            backgroundColor: "var(--success-subtle)",
            borderColor: "var(--success-border)",
            fontSize: "0.72rem",
            color: "var(--success-text)",
          }}
          title={t("topbar.ai_active_hint")}
        >
          <span
            className="rounded-circle"
            style={{
              width: "6px",
              height: "6px",
              backgroundColor: "var(--success)",
              display: "inline-block",
            }}
          />
          <span className="fw-medium">{t("topbar.ai_online")}</span>
        </div>
        )}

        {/* Refresh Button */}
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="btn-icon rounded-2 border transition-fast d-flex align-items-center justify-content-center"
          style={{
            backgroundColor: "var(--bg-surface-elevated)",
            color: "var(--text-secondary)",
            borderColor: "var(--border-default)",
            width: "32px",
            height: "32px",
            padding: 0,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
          title={t("topbar.refresh")}
          aria-label={t("topbar.refresh")}
        >
          <IconRefresh size={16} className={loading ? "spin" : ""} />
        </button>

        {/* Theme Toggle Button */}
        <button
          type="button"
          onClick={onToggleTheme}
          className="btn-icon rounded-2 border transition-fast d-flex align-items-center justify-content-center"
          style={{
            backgroundColor: "var(--bg-surface-elevated)",
            color: "var(--text-secondary)",
            borderColor: "var(--border-default)",
            width: "32px",
            height: "32px",
            padding: 0,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
          title={theme === "dark" ? t("topbar.toggle_theme_light") : t("topbar.toggle_theme_dark")}
          aria-label={theme === "dark" ? t("topbar.toggle_theme_light") : t("topbar.toggle_theme_dark")}
        >
          {theme === "dark" ? (
            <IconSun size={16} style={{ color: "#f59e0b" }} />
          ) : (
            <IconMoon size={16} style={{ color: "#818cf8" }} />
          )}
        </button>

        {/* Language Switcher Toggle (UZ -> RU -> EN) */}
        <button
          type="button"
          onClick={() => {
            const cycle: Record<string, "uz" | "ru" | "en"> = { uz: "ru", ru: "en", en: "uz" };
            setLanguage(cycle[language] || "uz");
          }}
          className="btn-icon rounded-2 border transition-fast d-flex align-items-center justify-content-center"
          style={{
            backgroundColor: "var(--bg-surface-elevated)",
            color: "var(--text-primary)",
            borderColor: "var(--border-default)",
            width: "36px",
            height: "32px",
            padding: 0,
            cursor: "pointer",
            fontSize: "0.74rem",
            fontWeight: 700,
            letterSpacing: "0.06em",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
          title={`Til: ${language.toUpperCase()} (bosing)`}
          aria-label={`Til: ${language.toUpperCase()}`}
        >
          {language.toUpperCase()}
        </button>

        {/* Admin Profile Dropdown */}
        <div className="position-relative">
          <button
            type="button"
            aria-label={`${adminName} profil menyusi`}
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="d-flex align-items-center gap-2 p-1 rounded-pill border transition-fast"
            style={{
              backgroundColor: "var(--bg-surface-elevated)",
              borderColor: "var(--border-default)",
              cursor: "pointer",
            }}
          >
            <div
              aria-hidden="true"
              className="rounded-circle overflow-hidden d-flex align-items-center justify-content-center flex-shrink-0"
              style={{
                width: "24px",
                height: "24px",
                background: "linear-gradient(135deg, #7C3AED 0%, #4C1D95 100%)",
                color: "#FFFFFF",
                fontSize: "0.75rem",
                fontWeight: 700,
                lineHeight: 1,
                boxShadow: "0 1px 4px rgba(124, 58, 237, 0.35)",
              }}
            >
              {adminAvatarUrl && !avatarFailed ? (
                <img
                  ref={avatarImgRef}
                  src={adminAvatarUrl}
                  alt=""
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  onError={() => setAvatarFailed(true)}
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="topbar-avatar-initial"
                  data-initial={(adminName || "U").trim().charAt(0).toUpperCase()}
                />
              )}
            </div>
            <span
              className="d-none d-md-inline-block text-primary small fw-medium text-truncate me-1"
              style={{ maxWidth: "100px", fontSize: "0.8rem" }}
            >
              {adminName}
            </span>
          </button>

          {/* User Menu Dropdown */}
          {showUserMenu && (
            <>
              <div
                className="position-fixed top-0 start-0 w-100 h-100"
                style={{ zIndex: 1025 }}
                onClick={() => setShowUserMenu(false)}
              />
              <div
                className="position-absolute end-0 mt-1 py-1 rounded-2 border shadow-lg"
                style={{
                  top: "100%",
                  minWidth: "180px",
                  backgroundColor: "var(--bg-surface-elevated)",
                  borderColor: "var(--border-default)",
                  zIndex: 1030,
                }}
              >
                <div className="px-3 py-2 border-bottom" style={{ borderColor: "var(--border-subtle)" }}>
                  <div className="fw-semibold text-primary small text-truncate">{adminName}</div>
                  <div className="text-secondary" style={{ fontSize: "0.7rem" }}>
                    {language === "uz" ? "Roli:" : language === "ru" ? "Роль:" : "Role:"}{" "}
                    <span className="text-uppercase fw-medium">
                      {adminRole === "platform_owner" || adminRole === "owner"
                        ? t("topbar.role_owner")
                        : adminRole === "platform_admin"
                        ? language === "uz"
                          ? "Sayt Admini"
                          : language === "ru"
                          ? "Админ сайта"
                          : "Site Admin"
                        : adminRole === "admin"
                        ? t("topbar.role_admin")
                        : t("topbar.role_moderator")}
                    </span>
                  </div>
                </div>

                {isPlatformOwner && zone !== "platform" && onReturnToAdmin && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setShowUserMenu(false);
                        onReturnToAdmin();
                      }}
                      className="d-flex align-items-center gap-2 w-100 px-3 py-2 text-start border-0 fw-semibold"
                      style={{
                        backgroundColor: "var(--accent-subtle)",
                        color: "var(--accent-text)",
                        fontSize: "0.8rem",
                        cursor: "pointer",
                      }}
                    >
                      <IconShieldLock size={14} style={{ color: "var(--accent)" }} />
                      <span>
                        {language === "ru"
                          ? "Вернуться в админ-панель"
                          : language === "en"
                          ? "Back to Admin Panel"
                          : "Admin panelga qaytish"}
                      </span>
                    </button>
                    <div className="border-top my-1" style={{ borderColor: "var(--border-subtle)" }} />
                  </>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setShowUserMenu(false);
                    onOpenProfile();
                  }}
                  className="d-flex align-items-center gap-2 w-100 px-3 py-2 text-start border-0"
                  style={{
                    backgroundColor: "transparent",
                    color: "var(--text-primary)",
                    fontSize: "0.8rem",
                    cursor: "pointer",
                  }}
                >
                  <IconUser size={14} style={{ color: "var(--text-secondary)" }} />
                  <span>{t("topbar.admin_profile")}</span>
                </button>

                <div className="border-top my-1" style={{ borderColor: "var(--border-subtle)" }} />

                <button
                  type="button"
                  onClick={() => {
                    setShowUserMenu(false);
                    onLogout();
                  }}
                  className="d-flex align-items-center gap-2 w-100 px-3 py-2 text-start border-0"
                  style={{
                    backgroundColor: "transparent",
                    color: "var(--danger-text)",
                    fontSize: "0.8rem",
                    cursor: "pointer",
                  }}
                >
                  <IconLogout size={14} />
                  <span>{t("topbar.logout")}</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
