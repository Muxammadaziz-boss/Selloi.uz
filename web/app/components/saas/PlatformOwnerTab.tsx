"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { IconBellRinging, IconCrown, IconPlus, IconRefresh, IconSend } from "@tabler/icons-react";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { ConfirmModal } from "../ui/ConfirmModal";
import { downloadCsvExport } from "../../lib/csvExport";
import {
  getErrorMessage,
  type CreateStorePayload,
  type CreateStoreResponse,
  type OrganizationProfitability,
  type PlatformAuditLog,
  type PlatformBroadcastResult,
  type PlatformDailyReportResult,
  type PlatformFinancialMetrics,
  type PlatformSubTabId,
  type PlatformSystemHealth,
  type PlatformUser,
  type StoreInspectorDetails,
} from "../../lib/dashboardApi";
import { PlatformOverviewView } from "./platform/PlatformOverviewView";
import type { StoreSortKey, StoreStatusFilter } from "./platform/PlatformStoresView";
import type { UserRoleFilter } from "./platform/PlatformUsersView";
import {
  CreateStoreModal,
  DailyReportModal,
  StoreInspectorModal,
  TelegramBroadcastModal,
  type BroadcastAudience,
} from "./platform/PlatformOwnerModals";

export type {
  PlatformFinancialMetrics,
  OrganizationProfitability,
  PlatformUser,
  PlatformAuditLog,
  PlatformSystemHealth,
};

const PlatformStoresView = dynamic(
  () => import("./platform/PlatformStoresView").then((m) => m.PlatformStoresView),
  { ssr: false }
);
const PlatformUsersView = dynamic(
  () => import("./platform/PlatformUsersView").then((m) => m.PlatformUsersView),
  { ssr: false }
);
const PlatformUsageView = dynamic(
  () => import("./platform/PlatformUsageView").then((m) => m.PlatformUsageView),
  { ssr: false }
);
const PlatformSystemView = dynamic(
  () => import("./platform/PlatformSystemView").then((m) => m.PlatformSystemView),
  { ssr: false }
);
const PlatformAuditView = dynamic(
  () => import("./platform/PlatformAuditView").then((m) => m.PlatformAuditView),
  { ssr: false }
);
const OwnerPricingStudio = dynamic(
  () => import("./OwnerPricingStudio").then((m) => m.OwnerPricingStudio),
  { ssr: false }
);
const PaymentTestingStudio = dynamic(
  () => import("./PaymentTestingStudio").then((m) => m.PaymentTestingStudio),
  { ssr: false }
);

interface PlatformOwnerTabProps {
  subTab?: PlatformSubTabId;
  metrics: PlatformFinancialMetrics | null;
  organizations: OrganizationProfitability[];
  usersList?: PlatformUser[];
  systemHealth?: PlatformSystemHealth | null;
  auditLogs?: PlatformAuditLog[];
  loading: boolean;
  isCurrentUserOwner?: boolean;
  onRefresh: () => void;
  onUpdatePlan: (planCode: string, payload: Record<string, unknown>) => Promise<void>;
  onEnterStore?: (store: OrganizationProfitability) => void;
  onSwitchSubTab?: (subTab: PlatformSubTabId) => void;
  onCreateStore?: (payload: CreateStorePayload) => Promise<CreateStoreResponse>;
  onUpdateStoreStatus?: (storeId: number, status: string) => Promise<void>;
  onDeleteStore?: (storeId: number) => Promise<void>;
  onAppointSiteAdmin?: (email: string, fullName?: string) => Promise<void>;
  onToggleSiteAdmin?: (userId: number, makeAdmin: boolean) => Promise<void>;
  onToggleUserStatus?: (userId: number, isActive: boolean) => Promise<void>;
  onDeleteUser?: (userId: number) => Promise<void>;
  onInspectStore?: (storeId: number) => Promise<StoreInspectorDetails>;
  onUpdateStoreSubscription?: (
    storeId: number,
    payload: { plan_code: string; status: string; billing_cycle: string; extend_days: number }
  ) => Promise<unknown>;
  onSendDailyReport?: () => Promise<PlatformDailyReportResult>;
  onSendBroadcast?: (payload: { audience: string; message: string; dry_run?: boolean }) => Promise<PlatformBroadcastResult>;
  onError?: (message: string) => void;
  onSuccess?: (message: string) => void;
}

export function PlatformOwnerTab({
  subTab = "overview",
  metrics,
  organizations,
  usersList = [],
  systemHealth = null,
  auditLogs = [],
  loading,
  isCurrentUserOwner = false,
  onRefresh,
  onUpdatePlan: _onUpdatePlan,
  onEnterStore,
  onSwitchSubTab,
  onCreateStore,
  onUpdateStoreStatus,
  onDeleteStore,
  onAppointSiteAdmin,
  onToggleSiteAdmin,
  onToggleUserStatus,
  onDeleteUser,
  onInspectStore,
  onUpdateStoreSubscription,
  onSendDailyReport,
  onSendBroadcast,
  onError,
  onSuccess,
}: PlatformOwnerTabProps) {
  const [storeSearch, setStoreSearch] = useState("");
  const [storeStatusFilter, setStoreStatusFilter] = useState<StoreStatusFilter>("all");
  const [storePlanFilter, setStorePlanFilter] = useState<string>("all");
  const [storeSort, setStoreSort] = useState<StoreSortKey>("newest");

  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState<UserRoleFilter>("all");
  const [auditSearch, setAuditSearch] = useState("");
  const [auditActionFilter, setAuditActionFilter] = useState<string>("all");
  const [adminActionBusy, setAdminActionBusy] = useState(false);
  const [userToDelete, setUserToDelete] = useState<PlatformUser | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [inspectStoreId, setInspectStoreId] = useState<number | null>(null);
  const [inspectLoading, setInspectLoading] = useState(false);
  const [inspectError, setInspectError] = useState("");
  const [inspectDetails, setInspectDetails] = useState<StoreInspectorDetails | null>(null);
  const [subPlanCode, setSubPlanCode] = useState("pro");
  const [subStatus, setSubStatus] = useState("active");
  const [subCycle, setSubCycle] = useState("monthly");
  const [subExtendDays, setSubExtendDays] = useState(0);
  const [subSaving, setSubSaving] = useState(false);

  const [reportBusy, setReportBusy] = useState(false);
  const [reportData, setReportData] = useState<PlatformDailyReportResult | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);

  const [showBroadcastModal, setShowBroadcastModal] = useState(false);
  const [broadcastAudience, setBroadcastAudience] = useState<BroadcastAudience>("store_owners");
  const [broadcastMessage, setBroadcastMessage] = useState("");
  const [broadcastPreviewCount, setBroadcastPreviewCount] = useState<number | null>(null);
  const [broadcastBusy, setBroadcastBusy] = useState(false);
  const [broadcastError, setBroadcastError] = useState("");
  const [broadcastResult, setBroadcastResult] = useState<PlatformBroadcastResult | null>(null);

  const openStoreInspector = async (org: OrganizationProfitability) => {
    setInspectStoreId(org.id);
    setInspectDetails(null);
    setInspectError("");
    setSubPlanCode(org.plan && org.plan !== "None" ? org.plan.toLowerCase() : "start");
    setSubStatus(org.subscription_status && org.subscription_status !== "inactive" ? org.subscription_status : "active");
    setSubCycle("monthly");
    setSubExtendDays(0);

    if (!onInspectStore) return;
    setInspectLoading(true);
    try {
      const data = await onInspectStore(org.id);
      setInspectDetails(data);
      if (data?.subscription?.plan_code && data.subscription.plan_code !== "NONE") {
        setSubPlanCode(String(data.subscription.plan_code).toLowerCase());
      }
      if (data?.subscription?.status && data.subscription.status !== "inactive") {
        setSubStatus(String(data.subscription.status));
      }
      if (data?.subscription?.billing_cycle) {
        setSubCycle(String(data.subscription.billing_cycle));
      }
    } catch (err) {
      setInspectError(getErrorMessage(err, "Do'kon ma'lumotlarini yuklashda xatolik"));
    } finally {
      setInspectLoading(false);
    }
  };

  const handleSaveSubscription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectStoreId || !onUpdateStoreSubscription) return;
    setSubSaving(true);
    setInspectError("");
    try {
      await onUpdateStoreSubscription(inspectStoreId, {
        plan_code: subPlanCode,
        status: subStatus,
        billing_cycle: subCycle,
        extend_days: subExtendDays,
      });
      if (onInspectStore) {
        const refreshed = await onInspectStore(inspectStoreId);
        setInspectDetails(refreshed);
      }
      setSubExtendDays(0);
    } catch (err) {
      setInspectError(getErrorMessage(err, "Obunani yangilashda xatolik"));
    } finally {
      setSubSaving(false);
    }
  };

  const handleTriggerDailyReport = async () => {
    if (!onSendDailyReport) return;
    setReportBusy(true);
    try {
      const data = await onSendDailyReport();
      setReportData(data);
      setShowReportModal(true);
    } finally {
      setReportBusy(false);
    }
  };

  const handlePreviewBroadcast = async () => {
    if (!onSendBroadcast) return;
    setBroadcastError("");
    setBroadcastBusy(true);
    try {
      const res = await onSendBroadcast({
        audience: broadcastAudience,
        message: broadcastMessage.trim() || "Tekshiruv xabari",
        dry_run: true,
      });
      setBroadcastPreviewCount(res?.recipient_count ?? 0);
    } catch (err) {
      setBroadcastError(getErrorMessage(err, "Qabul qiluvchilarni hisoblashda xatolik"));
    } finally {
      setBroadcastBusy(false);
    }
  };

  const handleSubmitBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSendBroadcast) return;
    if (broadcastMessage.trim().length < 5) {
      setBroadcastError("Xabar kamida 5 ta belgidan iborat bo'lishi kerak");
      return;
    }
    setBroadcastError("");
    setBroadcastBusy(true);
    try {
      const res = await onSendBroadcast({
        audience: broadcastAudience,
        message: broadcastMessage.trim(),
        dry_run: false,
      });
      setBroadcastResult(res);
    } catch (err) {
      setBroadcastError(getErrorMessage(err, "E'lon yuborishda xatolik"));
    } finally {
      setBroadcastBusy(false);
    }
  };

  const filteredOrgs = useMemo(() => {
    const list = organizations.filter((o) => {
      const matchesSearch =
        o.name.toLowerCase().includes(storeSearch.toLowerCase()) ||
        o.slug.toLowerCase().includes(storeSearch.toLowerCase());
      if (!matchesSearch) return false;
      const orgStatus = (o.status || "active").toLowerCase();
      if (storeStatusFilter === "active" && orgStatus !== "active") return false;
      if (storeStatusFilter === "suspended" && orgStatus === "active") return false;
      if (storePlanFilter !== "all" && (o.plan || "").toLowerCase() !== storePlanFilter) return false;
      return true;
    });

    if (storeSort === "revenue") return [...list].sort((a, b) => (b.monthly_revenue_usd || 0) - (a.monthly_revenue_usd || 0));
    if (storeSort === "cost") return [...list].sort((a, b) => (b.monthly_ai_cost_usd || 0) - (a.monthly_ai_cost_usd || 0));
    if (storeSort === "conversations") return [...list].sort((a, b) => (b.conversations_count || 0) - (a.conversations_count || 0));
    return list;
  }, [organizations, storeSearch, storeStatusFilter, storePlanFilter, storeSort]);

  const filteredUsers = useMemo(() => {
    return usersList.filter((u) => {
      const matchesSearch =
        u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
        (u.full_name && u.full_name.toLowerCase().includes(userSearch.toLowerCase())) ||
        (u.organization_names && u.organization_names.some((n) => n.toLowerCase().includes(userSearch.toLowerCase())));
      if (!matchesSearch) return false;
      if (userRoleFilter === "admins") return Boolean(u.is_platform_owner || u.is_platform_admin);
      if (userRoleFilter === "owners") return !u.is_platform_owner && !u.is_platform_admin;
      if (userRoleFilter === "telegram") return Boolean(u.telegram_user_id);
      if (userRoleFilter === "unverified") return u.fully_verified === false;
      if (userRoleFilter === "suspended") return !u.is_active;
      return true;
    });
  }, [usersList, userSearch, userRoleFilter]);

  const auditActions = useMemo(() => Array.from(new Set(auditLogs.map((l) => l.action).filter(Boolean))), [auditLogs]);
  const filteredAuditLogs = useMemo(() => {
    return auditLogs.filter((log) => {
      if (auditActionFilter !== "all" && log.action !== auditActionFilter) return false;
      if (!auditSearch.trim()) return true;
      const q = auditSearch.toLowerCase();
      return (
        log.action.toLowerCase().includes(q) ||
        log.resource.toLowerCase().includes(q) ||
        (log.resource_id && log.resource_id.toLowerCase().includes(q)) ||
        (log.metadata && JSON.stringify(log.metadata).toLowerCase().includes(q))
      );
    });
  }, [auditLogs, auditActionFilter, auditSearch]);

  const botConnectedCount = organizations.filter((o) => Boolean(o.bot_configured)).length;
  const suspendedCount = organizations.filter((o) => (o.status || "active").toLowerCase() !== "active").length;
  const telegramUsersCount = usersList.filter((u) => Boolean(u.telegram_user_id)).length;

  const navTabs: Array<{ id: PlatformSubTabId; label: string; badge?: number | string }> = [
    { id: "overview", label: "Umumiy" },
    { id: "stores", label: "Do'konlar", badge: organizations.length },
    { id: "users", label: "Foydalanuvchilar", badge: usersList.length },
    { id: "plans", label: "Tariflar & Narxlar" },
    { id: "usage", label: "AI Xarajati" },
    { id: "payment-testing", label: "Payment Testing" },
    { id: "system", label: "Tizim Holati" },
    { id: "audit", label: "Audit Loglar", badge: auditLogs.length },
  ];

  const storeChartData = useMemo(
    () =>
      [...organizations]
        .sort((a, b) => b.monthly_revenue_usd + b.monthly_ai_cost_usd - (a.monthly_revenue_usd + a.monthly_ai_cost_usd))
        .slice(0, 6)
        .map((o) => ({
          label: o.slug.slice(0, 9),
          primary: Number((o.monthly_revenue_usd || 0).toFixed(2)),
          secondary: Number((o.monthly_ai_cost_usd || 0).toFixed(2)),
        })),
    [organizations]
  );

  const exportStoresCsv = () => {
    downloadCsvExport(
      `selloi-dokonlar-${new Date().toISOString().slice(0, 10)}.csv`,
      ["ID", "Nomi", "Slug", "Soha", "Holat", "Tarif", "Obuna Holati", "Bot Ulangan", "Suhbatlar", "Oylik Daromad ($)", "AI Xarajati ($)", "Marja (%)"],
      filteredOrgs.map((o) => [
        o.id,
        o.name,
        o.slug,
        o.category || "Retail",
        o.status || "active",
        o.plan,
        o.subscription_status,
        o.bot_configured ? "Ha" : "Yo'q",
        o.conversations_count ?? 0,
        o.monthly_revenue_usd,
        o.monthly_ai_cost_usd,
        o.gross_margin_percent,
      ])
    );
  };

  const exportUsersCsv = () => {
    downloadCsvExport(
      `selloi-foydalanuvchilar-${new Date().toISOString().slice(0, 10)}.csv`,
      ["ID", "Ism", "Email", "Telegram ID", "Roli", "Holati", "Do'konlari", "Ro'yxatdan o'tgan"],
      filteredUsers.map((u) => [
        u.id,
        u.full_name || "",
        u.email,
        u.telegram_user_id || "",
        u.is_platform_owner ? "Owner" : u.is_platform_admin ? "Sayt Admini" : "Do'kon egasi",
        u.is_active ? "Faol" : "Bloklangan",
        (u.organization_names || []).join("; "),
        u.created_at || "",
      ])
    );
  };

  const exportAuditCsv = () => {
    downloadCsvExport(
      `selloi-audit-${new Date().toISOString().slice(0, 10)}.csv`,
      ["ID", "Vaqt", "Tashkilot ID", "Harakat", "Resurs", "Resurs ID", "Tafsilotlar"],
      filteredAuditLogs.map((l) => [
        l.id,
        l.created_at || "",
        l.organization_id ?? "",
        l.action,
        l.resource,
        l.resource_id ?? "",
        l.metadata ? JSON.stringify(l.metadata) : "",
      ])
    );
  };

  const openBroadcastModal = () => {
    setBroadcastError("");
    setBroadcastResult(null);
    setBroadcastPreviewCount(null);
    setShowBroadcastModal(true);
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div
        className="linear-card-elevated p-3.5"
        style={{
          background: "linear-gradient(135deg, rgba(255, 76, 99, 0.08) 0%, rgba(131, 174, 234, 0.05) 55%, var(--bg-surface) 100%)",
          borderColor: "var(--border-default)",
        }}
      >
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div className="d-flex align-items-center gap-3">
            <div
              className="d-flex align-items-center justify-content-center rounded-2 flex-shrink-0"
              style={{
                width: "46px",
                height: "46px",
                background: "var(--accent-subtle)",
                border: "1px solid var(--accent-border)",
              }}
            >
              <IconCrown size={22} style={{ color: "var(--accent)" }} />
            </div>
            <div>
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <h2 className="fw-bold mb-0 text-primary" style={{ fontSize: "1.18rem", letterSpacing: "-0.015em" }}>
                  {isCurrentUserOwner ? "Sayt Egasi Boshqaruv Markazi" : "Sayt Admini Boshqaruv Markazi"}
                </h2>
                <Badge variant="accent">{isCurrentUserOwner ? "Platform Owner" : "Sayt Admini"}</Badge>
                <Badge variant="default">{(metrics?.total_organizations ?? organizations.length) || 0} ta do&apos;kon</Badge>
                <span onClick={() => onSwitchSubTab?.("system")} style={{ cursor: onSwitchSubTab ? "pointer" : "default" }}>
                  <Badge variant={systemHealth?.status === "ok" ? "success" : "warning"} dot>
                    {systemHealth?.status === "ok" ? "Tizim Faol" : "Holatni tekshirish"}
                  </Badge>
                </span>
              </div>
              <p className="text-secondary small mb-0 mt-1">
                Do&apos;konlar portfeli, obuna boshqaruvi, AI iqtisodiyoti, foydalanuvchilar va jonli xavfsizlik auditi.
              </p>
            </div>
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2 flex-shrink-0">
            <Button variant="secondary" size="sm" icon={<IconRefresh size={14} />} onClick={onRefresh} disabled={loading}>
              Yangilash
            </Button>
            {onSendDailyReport && (
              <Button variant="secondary" size="sm" icon={<IconSend size={14} />} onClick={handleTriggerDailyReport} disabled={reportBusy}>
                {reportBusy ? "Tayyorlanmoqda..." : "Telegram Hisobot"}
              </Button>
            )}
            {isCurrentUserOwner && onSendBroadcast && (
              <Button variant="secondary" size="sm" icon={<IconBellRinging size={14} />} onClick={openBroadcastModal}>
                E&apos;lon Yuborish
              </Button>
            )}
            <Button variant="primary" size="sm" icon={<IconPlus size={15} />} onClick={() => setShowCreateModal(true)}>
              Yangi Do&apos;kon
            </Button>
          </div>
        </div>

        {onSwitchSubTab && (
          <div className="d-flex align-items-center gap-1.5 flex-wrap mt-3 pt-3 border-top" style={{ borderColor: "var(--border-subtle)" }}>
            {navTabs.map((item) => {
              const active = subTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSwitchSubTab(item.id)}
                  className={`linear-btn py-1.5 px-2.5 d-inline-flex align-items-center gap-1.5 ${
                    active ? "linear-btn-primary" : "linear-btn-ghost"
                  }`}
                  style={{ fontSize: "0.78rem" }}
                >
                  <span>{item.label}</span>
                  {typeof item.badge === "number" && (
                    <span
                      className="font-monospace px-1.5 rounded-pill"
                      style={{
                        fontSize: "0.68rem",
                        backgroundColor: active ? "rgba(255,255,255,0.22)" : "var(--bg-surface-elevated)",
                        color: active ? "#fff" : "var(--text-secondary)",
                      }}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {subTab === "overview" && (
        <PlatformOverviewView
          metrics={metrics}
          organizations={organizations}
          usersList={usersList}
          systemHealth={systemHealth}
          auditLogs={auditLogs}
          loading={loading}
          suspendedCount={suspendedCount}
          botConnectedCount={botConnectedCount}
          telegramUsersCount={telegramUsersCount}
          storeChartData={storeChartData}
          onSwitchSubTab={onSwitchSubTab}
          onInspectStore={onInspectStore ? openStoreInspector : undefined}
          onEnterStore={onEnterStore}
        />
      )}

      {subTab === "stores" && (
        <PlatformStoresView
          organizations={filteredOrgs}
          loading={loading}
          storeSearch={storeSearch}
          setStoreSearch={setStoreSearch}
          storeStatusFilter={storeStatusFilter}
          setStoreStatusFilter={setStoreStatusFilter}
          storePlanFilter={storePlanFilter}
          setStorePlanFilter={setStorePlanFilter}
          storeSort={storeSort}
          setStoreSort={setStoreSort}
          onExportCsv={exportStoresCsv}
          onInspectStore={onInspectStore ? openStoreInspector : undefined}
          onEnterStore={onEnterStore}
          onUpdateStoreStatus={onUpdateStoreStatus}
          onDeleteStore={onDeleteStore}
        />
      )}

      {subTab === "users" && (
        <PlatformUsersView
          users={filteredUsers}
          isCurrentUserOwner={isCurrentUserOwner}
          userSearch={userSearch}
          setUserSearch={setUserSearch}
          userRoleFilter={userRoleFilter}
          setUserRoleFilter={setUserRoleFilter}
          adminActionBusy={adminActionBusy}
          setAdminActionBusy={setAdminActionBusy}
          onExportCsv={exportUsersCsv}
          onAppointSiteAdmin={onAppointSiteAdmin}
          onToggleSiteAdmin={onToggleSiteAdmin}
          onToggleUserStatus={onToggleUserStatus}
          onRequestDeleteUser={setUserToDelete}
        />
      )}

      {subTab === "plans" && <OwnerPricingStudio organizations={organizations} onRefreshParent={onRefresh} />}

      {subTab === "payment-testing" && <PaymentTestingStudio onError={onError} onSuccess={onSuccess} />}

      {subTab === "usage" && <PlatformUsageView metrics={metrics} organizations={organizations} onExportCsv={exportStoresCsv} />}

      {subTab === "system" && (
        <PlatformSystemView
          systemHealth={systemHealth}
          isCurrentUserOwner={isCurrentUserOwner}
          reportBusy={reportBusy}
          hasSendDailyReport={Boolean(onSendDailyReport)}
          hasSendBroadcast={Boolean(onSendBroadcast)}
          onRefresh={onRefresh}
          onTriggerDailyReport={handleTriggerDailyReport}
          onOpenBroadcastModal={openBroadcastModal}
        />
      )}

      {subTab === "audit" && (
        <PlatformAuditView
          logs={filteredAuditLogs}
          auditActions={auditActions}
          auditSearch={auditSearch}
          setAuditSearch={setAuditSearch}
          auditActionFilter={auditActionFilter}
          setAuditActionFilter={setAuditActionFilter}
          onExportCsv={exportAuditCsv}
        />
      )}

      <StoreInspectorModal
        inspectStoreId={inspectStoreId}
        inspectLoading={inspectLoading}
        inspectError={inspectError}
        inspectDetails={inspectDetails}
        subPlanCode={subPlanCode}
        setSubPlanCode={setSubPlanCode}
        subStatus={subStatus}
        setSubStatus={setSubStatus}
        subCycle={subCycle}
        setSubCycle={setSubCycle}
        subExtendDays={subExtendDays}
        setSubExtendDays={setSubExtendDays}
        subSaving={subSaving}
        canUpdateSubscription={Boolean(onUpdateStoreSubscription)}
        onClose={() => setInspectStoreId(null)}
        onSaveSubscription={handleSaveSubscription}
      />

      <DailyReportModal isOpen={showReportModal} reportData={reportData} onClose={() => setShowReportModal(false)} />

      <TelegramBroadcastModal
        isOpen={showBroadcastModal}
        broadcastAudience={broadcastAudience}
        setBroadcastAudience={setBroadcastAudience}
        broadcastMessage={broadcastMessage}
        setBroadcastMessage={setBroadcastMessage}
        broadcastPreviewCount={broadcastPreviewCount}
        setBroadcastPreviewCount={setBroadcastPreviewCount}
        broadcastBusy={broadcastBusy}
        broadcastError={broadcastError}
        broadcastResult={broadcastResult}
        onClose={() => setShowBroadcastModal(false)}
        onPreview={handlePreviewBroadcast}
        onSubmit={handleSubmitBroadcast}
      />

      <CreateStoreModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreateStore={onCreateStore}
        onEnterStore={onEnterStore}
      />

      <ConfirmModal
        isOpen={Boolean(userToDelete)}
        onClose={() => setUserToDelete(null)}
        loading={adminActionBusy}
        variant="danger"
        title="Foydalanuvchini o'chirish"
        confirmText="Ha, o'chirish"
        message={
          userToDelete
            ? `"${userToDelete.full_name || userToDelete.email}" (${userToDelete.email}) akkauntini tizimdan butunlay o'chirmoqchimisiz?${
                userToDelete.fully_verified === false ? " Ushbu hisob hali to'liq tasdiqlanmagan." : ""
              } Bu amalni ortga qaytarib bo'lmaydi.`
            : ""
        }
        onConfirm={async () => {
          if (!userToDelete || !onDeleteUser) return;
          setAdminActionBusy(true);
          try {
            await onDeleteUser(userToDelete.id);
            setUserToDelete(null);
          } catch {
            // Error toast handled by parent hook
          } finally {
            setAdminActionBusy(false);
          }
        }}
      />
    </div>
  );
}
