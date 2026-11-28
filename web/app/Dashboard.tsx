"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { IconSparkles } from "@tabler/icons-react";

import { ConfirmModal } from "./components/ui/ConfirmModal";
import { Toast, ToastContainer } from "./components/ui/Toast";
import { Skeleton } from "./components/ui/Skeleton";
import { AppShell } from "./components/layout/AppShell";
import { OverviewTab } from "./components/tabs/OverviewTab";
import { InboxTab } from "./components/tabs/InboxTab";
import { DesignProvider } from "./components/design/DesignContext";
import { LanguageProvider, useLanguage } from "./lib/i18n";
import { LogoSettingsModal } from "./components/modals/LogoSettingsModal";
import {
  type AdminUser,
  type ConnectedChannel,
  type Conversation,
  type DashboardProps,
  type DashboardTabId,
  type DashboardUser,
  type KnowledgePost,
  type LogItem,
  type Message,
  type OrderItem,
  type Overview,
  type PendingConfirmState,
  type ProductItem,
  type SearchIndexStats,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  PERMISSION_CATEGORIES_EN,
  PERMISSION_CATEGORIES_UZ,
  PERMISSION_LABELS_EN,
  PERMISSION_LABELS_UZ,
  api,
  getErrorMessage,
} from "./lib/dashboardApi";
import { usePlatformData } from "./hooks/usePlatformData";
import { useStoreAutomation } from "./hooks/useStoreAutomation";
import { useChatAndCatalogActions } from "./hooks/useChatAndCatalogActions";
import { useDashboardPreferences } from "./hooks/useDashboardPreferences";
import { useSaaSManagement } from "./hooks/useSaaSManagement";
import { useAdminManagement } from "./hooks/useAdminManagement";
import { useDashboardRealtime } from "./hooks/useDashboardRealtime";
import type { StorePaymentConfigData } from "./components/settings/StorePaymentSettingsCard";
import type { FollowupBundle } from "./components/settings/SmartFollowupSettingsCard";
import type { StoreReportBundle } from "./components/settings/DailyReportSettingsCard";

export type { DashboardUser, DashboardProps };

function TabPanelSkeleton() {
  return (
    <div className="linear-card p-4 space-y-3">
      <Skeleton width={220} height={22} />
      <Skeleton width="60%" height={14} />
      <div className="row g-3 pt-2">
        {[1, 2, 3].map((i) => (
          <div key={i} className="col-12 col-md-4">
            <div className="linear-card p-3 space-y-2">
              <Skeleton width="50%" height={14} />
              <Skeleton width="80%" height={24} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const UsageTab = dynamic(() => import("./components/saas/UsageTab").then((m) => m.UsageTab), {
  loading: () => <TabPanelSkeleton />,
});
const BillingTab = dynamic(() => import("./components/saas/BillingTab").then((m) => m.BillingTab), {
  loading: () => <TabPanelSkeleton />,
});
const PricingTab = dynamic(() => import("./components/saas/PricingTab").then((m) => m.PricingTab), {
  loading: () => <TabPanelSkeleton />,
});
const PlatformOwnerTab = dynamic(
  () => import("./components/saas/PlatformOwnerTab").then((m) => m.PlatformOwnerTab),
  { loading: () => <TabPanelSkeleton /> }
);
const OnboardingModal = dynamic(
  () => import("./components/saas/OnboardingModal").then((m) => m.OnboardingModal),
  { ssr: false }
);
const UpgradeModal = dynamic(
  () => import("./components/saas/UpgradeModal").then((m) => m.UpgradeModal),
  { ssr: false }
);
const KnowledgeTab = dynamic(
  () => import("./components/tabs/KnowledgeTab").then((m) => m.KnowledgeTab),
  { loading: () => <TabPanelSkeleton /> }
);
const ProductsTab = dynamic(
  () => import("./components/tabs/ProductsTab").then((m) => m.ProductsTab),
  { loading: () => <TabPanelSkeleton /> }
);
const OrdersTab = dynamic(
  () => import("./components/tabs/OrdersTab").then((m) => m.OrdersTab),
  { loading: () => <TabPanelSkeleton /> }
);
const CustomersTab = dynamic(
  () => import("./components/tabs/CustomersTab").then((m) => m.CustomersTab),
  { loading: () => <TabPanelSkeleton /> }
);
const AnalyticsTab = dynamic(
  () => import("./components/tabs/AnalyticsTab").then((m) => m.AnalyticsTab),
  { loading: () => <TabPanelSkeleton /> }
);
const SettingsTab = dynamic(
  () => import("./components/tabs/SettingsTab").then((m) => m.SettingsTab),
  { loading: () => <TabPanelSkeleton /> }
);
const AdminsTab = dynamic(
  () => import("./components/tabs/AdminsTab").then((m) => m.AdminsTab),
  { loading: () => <TabPanelSkeleton /> }
);
const TeamTab = dynamic(
  () => import("./components/tabs/TeamTab").then((m) => m.TeamTab),
  { loading: () => <TabPanelSkeleton /> }
);
const LogsTab = dynamic(
  () => import("./components/tabs/LogsTab").then((m) => m.LogsTab),
  { loading: () => <TabPanelSkeleton /> }
);
const ProfileTab = dynamic(
  () => import("./components/tabs/ProfileTab").then((m) => m.ProfileTab),
  { loading: () => <TabPanelSkeleton /> }
);

const VALID_TABS: readonly DashboardTabId[] = [
  "overview", "inbox", "knowledge", "products", "orders", "customers",
  "analytics", "settings", "admins", "team", "logs", "profile",
  "usage", "billing", "pricing", "platform",
];

function DashboardContent({
  initialAuthenticated = false,
  initialUser = null,
  initialZone,
  initialTenantSlug,
  initialTab,
  initialPlan,
  initialBillingCycle,
}: DashboardProps) {
  const { language, t } = useLanguage();
  const permissionLabels = language === "uz" ? PERMISSION_LABELS_UZ : PERMISSION_LABELS_EN;
  const permissionCategories = language === "uz" ? PERMISSION_CATEGORIES_UZ : PERMISSION_CATEGORIES_EN;

  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [currentUser, setCurrentUser] = useState<DashboardUser | null>(initialUser);
  const isPlatformOwner = Boolean(currentUser?.isPlatformOwner);
  const isPlatformAdmin = Boolean(currentUser?.isPlatformAdmin);
  const hasPlatformAccess = isPlatformOwner || isPlatformAdmin;

  const [zone, setZone] = useState<"platform" | "tenant">(() => {
    if (initialZone) {
      return initialZone === "platform" && !hasPlatformAccess ? "tenant" : initialZone;
    }
    return hasPlatformAccess ? "platform" : "tenant";
  });
  const [activeOrgId, setActiveOrgId] = useState<number>(initialUser?.organizationId || 1);
  const [, setIsOwnerImpersonating] = useState<boolean>(false);
  const [activeStoreMeta, setActiveStoreMeta] = useState<{ id: number; name: string; slug: string } | null>(null);
  const [showOnboardingModal, setShowOnboardingModal] = useState(false);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmState | null>(null);
  const [showLogoModal, setShowLogoModal] = useState(false);

  const [tab, setTab] = useState<DashboardTabId>(() =>
    initialTab && VALID_TABS.includes(initialTab) ? initialTab : "overview"
  );

  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [infoToast, setInfoToast] = useState("");
  const [selectedBillingCycle, setSelectedBillingCycle] = useState<"monthly" | "yearly" | undefined>(initialBillingCycle);

  const [tenantLogs, setTenantLogs] = useState<LogItem[]>([]);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [posts, setPosts] = useState<KnowledgePost[]>([]);
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [channels, setChannels] = useState<ConnectedChannel[]>([]);
  const [newChannelInput, setNewChannelInput] = useState("");
  const [channelFilter, setChannelFilter] = useState("all");
  const [orders, setOrders] = useState<OrderItem[]>(INITIAL_ORDERS);
  const [products, setProducts] = useState<ProductItem[]>(INITIAL_PRODUCTS);
  const [indexStats, setIndexStats] = useState<SearchIndexStats | null>(null);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const [newProduct, setNewProduct] = useState<Partial<ProductItem>>({
    category: "Gaming",
    stock: "In Stock",
    warranty: "2 oy kafolat",
  });

  const [inboxFilter, setInboxFilter] = useState<"all" | "ai" | "human">("all");
  const [inboxSearch, setInboxSearch] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [productSearch, setProductSearch] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  const [customerNotes, setCustomerNotes] = useState<Record<number, string>>({});
  const [draft, setDraft] = useState("");

  const [aiModel, setAiModel] = useState("gemini-3.1-flash-lite");
  const [aiTemperature, setAiTemperature] = useState(0.2);
  const [autoHandoff, setAutoHandoff] = useState(true);
  const [businessHoursOnly, setBusinessHoursOnly] = useState(false);
  const [doubleConfirmation, setDoubleConfirmation] = useState(true);

  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const soundHydratedRef = useRef(false);
  const selectedRef = useRef<number | null>(selected);
  const tabRef = useRef<string>(tab);
  const soundEnabledRef = useRef<boolean>(soundEnabled);

  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  useEffect(() => {
    tabRef.current = tab;
  }, [tab]);

  useEffect(() => {
    if (!soundHydratedRef.current) {
      soundHydratedRef.current = true;
      try {
        const saved = localStorage.getItem("selloi_sound_alerts");
        if (saved !== null) {
          const val = saved !== "false";
          soundEnabledRef.current = val;
          setSoundEnabled(val);
          return;
        }
      } catch {}
    }
    soundEnabledRef.current = soundEnabled;
    if (typeof window !== "undefined") {
      localStorage.setItem("selloi_sound_alerts", soundEnabled ? "true" : "false");
    }
  }, [soundEnabled]);

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(""), 4000);
    return () => clearTimeout(timer);
  }, [error]);

  useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => setSuccess(""), 4000);
    return () => clearTimeout(timer);
  }, [success]);

  useEffect(() => {
    if (!infoToast) return;
    const timer = setTimeout(() => setInfoToast(""), 4500);
    return () => clearTimeout(timer);
  }, [infoToast]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const statusParam = params.get("status");
    const planParam = params.get("plan") || initialPlan;
    const rawCycle = params.get("cycle")?.toLowerCase().trim();
    const cycleParam: "monthly" | "yearly" | undefined =
      rawCycle === "yearly" ? "yearly" : rawCycle === "monthly" ? "monthly" : initialBillingCycle;

    if (cycleParam) {
      setSelectedBillingCycle(cycleParam);
    }

    if (statusParam === "promo_success") {
      setSuccess("7 kunlik Mega Chegirma to'lovi muvaffaqiyatli qabul qilindi va faollashtirildi!");
    } else if (statusParam === "sub_success") {
      setSuccess("Obuna to'lovi muvaffaqiyatli qabul qilindi!");
    } else if (statusParam === "success") {
      setSuccess("To'lov muvaffaqiyatli amalga oshirildi!");
    } else if (statusParam === "cancelled") {
      setError("To'lov bekor qilindi.");
    }

    if (planParam && ["start", "standard", "standart", "pro", "ultra"].includes(planParam.toLowerCase())) {
      setTab("billing");
    }
  }, [initialPlan, initialBillingCycle]);

  const {
    theme,
    applyTheme,
    toggleTheme,
    appFont,
    handleSelectFont,
    logoUrl,
    customLogoInput,
    setCustomLogoInput,
    handleLogoUpload,
    handleSaveLogoUrl,
    activeAdminTelegramId,
    navAvatarError,
    profileAvatarError,
    setProfileAvatarError,
  } = useDashboardPreferences({
    initialTelegramUserId: initialUser?.telegramUserId || 0,
    setSuccess,
  });

  const loadMessages = useCallback(async (id: number) => {
    try {
      setMessages(await api<Message[]>(`/admin/conversations/${id}/messages`));
    } catch (e) {
      setError(getErrorMessage(e, "Xabarlar yuklanmadi"));
    }
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (next) {
        import("../lib/sound").then(({ playNotificationChime }) => playNotificationChime("message")).catch(() => {});
        if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "default") {
          Notification.requestPermission().catch(() => {});
        }
      }
      return next;
    });
  }, []);

  const {
    storePaymentConfig,
    setStorePaymentConfig,
    followupBundle,
    setFollowupBundle,
    reportBundle,
    setReportBundle,
    currentOrgDetails,
    setCurrentOrgDetails,
    botTokenInput,
    setBotTokenInput,
    showBotToken,
    setShowBotToken,
    botTokenVerifying,
    botTokenResult,
    customPromptInput,
    setCustomPromptInput,
    telegramApiIdInput,
    setTelegramApiIdInput,
    telegramApiHashInput,
    setTelegramApiHashInput,
    telegramPhoneInput,
    setTelegramPhoneInput,
    adminChatIdInput,
    setAdminChatIdInput,
    showApiHash,
    setShowApiHash,
    webhookSetting,
    webhookStatusChecking,
    webhookInfo,
    savingOrgSettings,
    handleVerifyBotToken,
    handleSaveBotSettings,
    handleSetWebhook,
    handleCheckWebhookStatus,
    handleRunAiPlayground,
    handleOpenPlayground,
    handleSaveStorePaymentConfig,
    handleSendOrderPayment,
    handleSendConversationPayment,
    handleMarkOrderPaid,
    handleCheckOrderPayment,
    handleSaveFollowupConfig,
    handlePreviewFollowup,
    handleRunFollowupNow,
    handleSaveReportConfig,
    handlePreviewDailyReport,
    handleSendDailyReportNow,
  } = useStoreAutomation({
    activeOrgId,
    selectedConversationId: selected,
    setTab,
    setOrders,
    loadMessages,
    setSuccess,
    setError,
    setInfoToast,
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [o, c, p, a, chList, prodsList, ordersList, tenantLogsRes, storePayCfg, followupRes, reportRes, idxStats] = await Promise.all([
        api<Overview>("/admin/overview"),
        api<Conversation[]>("/admin/conversations"),
        api<KnowledgePost[]>("/admin/knowledge"),
        api<AdminUser[]>("/admin/admins").catch(() => []),
        api<ConnectedChannel[]>("/admin/channels").catch(() => []),
        api<ProductItem[]>("/admin/products").catch(() => []),
        api<OrderItem[]>("/admin/orders").catch(() => []),
        api<{ logs?: LogItem[] }>("/admin/logs").catch(() => ({ logs: [] })),
        api<StorePaymentConfigData>("/admin/payments/config").catch(() => null),
        api<FollowupBundle>("/admin/followup/config").catch(() => null),
        api<StoreReportBundle>("/admin/reports/config").catch(() => null),
        api<SearchIndexStats>("/admin/search/index-status").catch(() => null),
      ]);
      setOverview(o);
      setConversations(c);
      setPosts(p);
      setAdmins(a);
      setChannels(chList);
      setProducts(prodsList || []);
      setOrders(ordersList || []);
      setTenantLogs(tenantLogsRes?.logs || []);
      setStorePaymentConfig(storePayCfg);
      setFollowupBundle(followupRes);
      setReportBundle(reportRes);
      setIndexStats(idxStats);
      const serverNotes: Record<number, string> = {};
      (c || []).forEach((conv) => {
        if (conv.note) serverNotes[conv.id] = conv.note;
      });
      setCustomerNotes(serverNotes);
      setSelected((curr) => curr ?? c[0]?.id ?? null);
    } catch (e) {
      const msg = getErrorMessage(e, "Ma'lumotlarni yuklab bo'lmadi");
      if (!hasPlatformAccess && msg.includes("ruxsati mavjud emas")) {
        setShowOnboardingModal(true);
        setInfoToast("Ishni boshlash uchun birinchi do'koningizni yarating.");
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  }, [hasPlatformAccess, setFollowupBundle, setReportBundle, setStorePaymentConfig]);

  const {
    perform,
    sendReply,
    handleSaveCustomerNote,
    handleSendCatalogProposal,
    handleSendDiscountProposal,
    handleDeletePost,
    handleSaveProductEdit,
    handleCreateProduct,
    handleExtractProductsFromPosts,
    handleReindexProducts,
    handleReindexKnowledge,
    handleUpdateOrderStatus,
    handleDeleteOrder,
    handleDeleteProduct,
    handleBulkImportProducts,
    handleAddManualKnowledge,
    handleUploadKnowledgeFile,
    handleCreateOrder,
    handleConnectChannel,
    handleSyncChannel,
    handleDeleteChannel,
  } = useChatAndCatalogActions({
    selected,
    draft,
    setDraft,
    setBusy,
    setSuccess,
    setError,
    load,
    loadMessages,
    products,
    setProducts,
    setIndexStats,
    editingProduct,
    setEditingProduct,
    newProduct,
    setNewProduct,
    setIsAddingProduct,
    setOrders,
    setPosts,
    setConversations,
    setCustomerNotes,
    newChannelInput,
    setNewChannelInput,
    setPendingConfirm,
  });

  const loadSaaSDataRefBridge = useRef<(orgId?: number) => Promise<void>>(async () => {});
  const loadSaaSDataBridge = useCallback((orgId?: number) => loadSaaSDataRefBridge.current(orgId), []);

  const {
    platformMetrics,
    setPlatformMetrics,
    platformOrgs,
    setPlatformOrgs,
    platformUsers,
    systemHealth,
    auditLogs,
    platformSubTab,
    setPlatformSubTab,
    loadPlatformData,
    handleUpdatePlanConfig,
    handleEnterStore,
    handleExitStore,
    handleAppointSiteAdmin,
    handleToggleSiteAdmin,
    handleToggleUserStatus,
    handleDeleteUser,
    handleCreateStore,
    handleUpdateStoreStatus,
    handleDeleteStore,
    handleInspectStore,
    handleUpdateStoreSubscription,
    handleSendPlatformDailyReport,
    handleSendPlatformBroadcast,
  } = usePlatformData({
    zone,
    activeOrgId,
    setActiveOrgId,
    setZone,
    setTab,
    setLoading,
    setBusy,
    setSuccess,
    setError,
    setActiveStoreMeta,
    setIsOwnerImpersonating,
    setPendingConfirm,
    loadSaaSData: loadSaaSDataBridge,
  });

  const {
    userOrganizations,
    subscriptionData,
    setSubscriptionData,
    isSubscriptionLoading,
    subscriptionError,
    usageData,
    plansList,
    upgradeModalConfig,
    setUpgradeModalConfig,
    loadSaaSData,
    handleUpgradePlan,
    handleCancelSubscription,
    handleResumeSubscription,
    handleCreateOrganization,
    switchOrganization,
  } = useSaaSManagement({
    activeOrgId,
    setActiveOrgId,
    hasPlatformAccess,
    initialTenantSlug,
    platformOrgs,
    setPlatformMetrics,
    setPlatformOrgs,
    setCurrentOrgDetails,
    setCustomPromptInput,
    setTelegramApiIdInput,
    setTelegramPhoneInput,
    setAdminChatIdInput,
    setActiveStoreMeta,
    setIsOwnerImpersonating,
    setZone,
    setShowOnboardingModal,
    setBusy,
    setSuccess,
    setError,
    loadStoreData: load,
  });

  useEffect(() => {
    loadSaaSDataRefBridge.current = loadSaaSData;
  }, [loadSaaSData]);

  const {
    newAdminId,
    setNewAdminId,
    newAdminName,
    setNewAdminName,
    newAdminUsername,
    setNewAdminUsername,
    newAdminRole,
    setNewAdminRole,
    managingPermissionsAdmin,
    setManagingPermissionsAdmin,
    handleAddAdmin,
    handleDeleteAdmin,
    handleTogglePermission,
    handleRoleChange,
  } = useAdminManagement({
    admins,
    setAdmins,
    setBusy,
    setSuccess,
    setError,
    setPendingConfirm,
    loadStoreData: load,
  });

  const { sseConnected } = useDashboardRealtime({
    authenticated,
    zone,
    activeOrgId,
    fallbackOrgId: currentUser?.organizationId,
    selectedRef,
    tabRef,
    soundEnabledRef,
    loadMessages,
    setOverview,
    setConversations,
    setOrders,
    setSuccess,
    setInfoToast,
  });

  useEffect(() => {
    if (!authenticated) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3000);
      fetch("/api/auth/status", { cache: "no-store", signal: controller.signal })
        .then((res) => res.json())
        .then((data) => {
          if (data && data.authenticated) {
            setAuthenticated(true);
            if (data.user) {
              setCurrentUser(data.user);
              if ((data.user.isPlatformOwner || data.user.isPlatformAdmin) && !initialZone) {
                setZone("platform");
              }
            }
          }
        })
        .catch(() => {})
        .finally(() => clearTimeout(timer));
    }
  }, [authenticated, initialZone]);

  const urlSyncDoneRef = useRef(false);

  useEffect(() => {
    try {
      const imp = localStorage.getItem("owner_impersonating_store");
      if (imp) {
        setIsOwnerImpersonating(true);
        setActiveStoreMeta(JSON.parse(imp));
      }
    } catch {}
    try {
      const qOrg = new URLSearchParams(window.location.search).get("org");
      const sessionSaved = sessionStorage.getItem("active_org_id");
      const saved = localStorage.getItem("active_org_id");
      const rawOrg = qOrg || sessionSaved || saved;
      if (rawOrg && !isNaN(parseInt(rawOrg, 10))) {
        setActiveOrgId(parseInt(rawOrg, 10));
      }
    } catch {}
  }, []);

  useEffect(() => {
    const syncFromUrl = () => {
      if (typeof window === "undefined") return;
      const onAdminPath = window.location.pathname.startsWith("/admin") || window.location.pathname.startsWith("/platform");
      const onCustomerOnlyPath =
        window.location.pathname.startsWith("/dashboard") || window.location.pathname.startsWith("/settings");

      if (hasPlatformAccess && onCustomerOnlyPath) {
        window.location.replace("/admin");
        return;
      }

      if (onAdminPath && hasPlatformAccess) {
        setZone("platform");
      } else if (window.location.pathname.startsWith("/t/") || window.location.pathname.startsWith("/dashboard")) {
        setZone("tenant");
      }
      const h = window.location.hash.replace("#", "") as DashboardTabId;
      if (h && VALID_TABS.includes(h)) {
        if (h === "platform") {
          if (hasPlatformAccess) {
            setTab("platform");
            setZone("platform");
          } else {
            setTab("overview");
            setZone("tenant");
          }
        } else if (onAdminPath && hasPlatformAccess && h === "profile") {
          setTab("profile");
          setZone("platform");
        } else {
          setTab(h);
          if (h !== "profile") {
            setZone("tenant");
          }
        }
      } else if (window.location.pathname.startsWith("/settings/billing")) {
        setTab("billing");
      } else if (window.location.pathname.startsWith("/settings")) {
        setTab("settings");
      } else {
        const qTab = new URLSearchParams(window.location.search).get("tab") as DashboardTabId | null;
        if (qTab && VALID_TABS.includes(qTab)) {
          setTab(qTab);
        }
      }
    };

    syncFromUrl();
    urlSyncDoneRef.current = true;
    window.addEventListener("hashchange", syncFromUrl);
    window.addEventListener("popstate", syncFromUrl);
    return () => {
      window.removeEventListener("hashchange", syncFromUrl);
      window.removeEventListener("popstate", syncFromUrl);
    };
  }, [hasPlatformAccess]);

  useEffect(() => {
    if (typeof window !== "undefined" && urlSyncDoneRef.current && tab) {
      const targetHash = `#${tab}`;
      if (window.location.hash !== targetHash && window.location.pathname.startsWith("/dashboard")) {
        window.history.pushState(null, "", targetHash);
      }
    }
  }, [tab]);

  useEffect(() => {
    if (authenticated && selected !== null) void loadMessages(selected);
  }, [authenticated, selected, loadMessages]);

  useEffect(() => {
    if (messages.length > 0) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (showLogoModal) setShowLogoModal(false);
        if (showOnboardingModal) setShowOnboardingModal(false);
        if (upgradeModalConfig.isOpen) setUpgradeModalConfig({ isOpen: false });
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showLogoModal, showOnboardingModal, upgradeModalConfig.isOpen, setUpgradeModalConfig]);

  const logout = async () => {
    await fetch("/api/logout", { method: "POST" });
    setAuthenticated(false);
    setCurrentUser(null);
    setSubscriptionData(null);
    setOverview(null);
    setConversations([]);
    setMessages([]);
    setAdmins([]);
    if (typeof window !== "undefined") {
      localStorage.removeItem("ai_sales_design_system");
      document.documentElement.setAttribute("data-design", "classic");
    }
  };

  const currentAdmin = useMemo(() => {
    if (activeAdminTelegramId > 0) {
      const found = admins.find((a) => a.telegram_user_id === activeAdminTelegramId);
      if (found) return found;
    }
    if (currentUser) {
      return {
        id: currentUser.userId,
        telegram_user_id: currentUser.telegramUserId || 0,
        name: currentUser.fullName || (currentUser.email ? currentUser.email.split("@")[0] : "Admin"),
        username: currentUser.username || (currentUser.email?.includes("@telegram.selloi.uz") ? currentUser.email.replace("@telegram.selloi.uz", "") : ""),
        role: currentUser.role || (currentUser.isPlatformOwner ? "owner" : "admin"),
        isPlatformOwner: Boolean(currentUser.isPlatformOwner),
        email: currentUser.email,
        permissions: {},
      };
    }
    return admins.length > 0 ? admins[0] : null;
  }, [admins, activeAdminTelegramId, currentUser]);

  useEffect(() => {
    if (!authenticated) return;
    if (zone === "platform") {
      void loadPlatformData();
      if (currentUser?.organizationId) {
        void loadSaaSData(currentUser.organizationId);
      }
    } else {
      void load();
      void loadSaaSData(activeOrgId);
    }
  }, [authenticated, zone, activeOrgId, currentUser?.organizationId, loadPlatformData, load, loadSaaSData]);

  useEffect(() => {
    if (!authenticated) {
      const onAdminPath =
        typeof window !== "undefined" &&
        (window.location.pathname.startsWith("/admin") || window.location.pathname.startsWith("/platform"));
      window.location.href = onAdminPath ? "/login?redirect=/admin" : "/login?redirect=/dashboard";
    }
  }, [authenticated]);

  if (!authenticated) {
    return (
      <div className="d-flex flex-column align-items-center justify-content-center min-vh-100 gap-3" style={{ background: "var(--bg-canvas, #0D0D0D)" }}>
        <div
          className="d-flex align-items-center justify-content-center rounded-3 border"
          style={{
            width: 52,
            height: 52,
            backgroundColor: "var(--accent-subtle, rgba(255, 76, 99, 0.14))",
            borderColor: "var(--accent-border, rgba(255, 76, 99, 0.35))",
          }}
        >
          <IconSparkles size={24} style={{ color: "var(--accent, #FF4C63)" }} className="spin" />
        </div>
        <span className="small text-secondary" style={{ letterSpacing: "0.04em" }}>
          Selloi yuklanmoqda...
        </span>
      </div>
    );
  }

  const breadcrumb =
    tab === "profile"
      ? t("breadcrumb.profile")
      : zone === "platform"
      ? {
          overview: "ADMIN PANEL / UMUMIY KO'RINISH",
          stores: "ADMIN PANEL / DO'KONLAR",
          users: "ADMIN PANEL / FOYDALANUVCHILAR",
          plans: "ADMIN PANEL / TARIFLAR & NARXLAR",
          "payment-testing": "ADMIN PANEL / PAYMENT TESTING",
          usage: "ADMIN PANEL / AI XARAJATI",
          system: "ADMIN PANEL / TIZIM HOLATI",
          audit: "ADMIN PANEL / AUDIT JURNALI",
        }[platformSubTab]
      : t(`breadcrumb.${tab}`);

  const tabTitle =
    tab === "profile"
      ? t("profile.title")
      : zone === "platform"
      ? {
          overview: t("platform.overview_title", { defaultValue: "Umumiy Ko'rinish" }),
          stores: t("nav.item.stores"),
          users: t("nav.item.users"),
          plans: t("nav.item.plans"),
          "payment-testing": "Payment Testing Studio",
          usage: "AI Xarajati",
          system: t("nav.item.system_health"),
          audit: t("nav.item.audit_logs"),
        }[platformSubTab]
      : tab === "usage" || tab === "billing" || tab === "pricing" || tab === "platform"
      ? t(`nav.item.${tab}`)
      : t(`${tab}.title`);

  return (
    <DesignProvider
      subscriptionPlan={subscriptionData?.plan_code || subscriptionData?.plan?.code || null}
      isSubscriptionLoading={isSubscriptionLoading}
      subscriptionError={subscriptionError}
      isPlatformOwner={isPlatformOwner}
    >
      <div className="linear-app">
        <AppShell
          activeTab={tab}
          onSelectTab={(newTab) => {
            if (newTab === "platform" && !hasPlatformAccess) return;
            setTab(newTab);
            if (newTab === "platform") setZone("platform");
            else if (newTab !== "profile" && zone === "platform") setZone("tenant");
            if (typeof window !== "undefined") {
              const targetHash = `#${newTab}`;
              if (window.location.hash !== targetHash) window.history.pushState(null, "", targetHash);
            }
          }}
          platformSubTab={platformSubTab}
          onSelectPlatformSubTab={setPlatformSubTab}
          storesCount={platformOrgs.length}
          usersCount={platformUsers.length}
          systemHealthOk={!systemHealth || systemHealth.status === "ok"}
          organizations={userOrganizations}
          activeOrgId={activeOrgId}
          onSelectOrg={switchOrganization}
          onOpenNewStoreModal={() => setShowOnboardingModal(true)}
          theme={theme}
          onToggleTheme={toggleTheme}
          loading={loading}
          onRefresh={zone === "platform" ? loadPlatformData : load}
          isPlatformOwner={hasPlatformAccess}
          isStrictPlatformOwner={isPlatformOwner}
          zone={zone === "platform" && hasPlatformAccess ? "platform" : "store"}
          onSwitchZone={(z) => {
            if (z === "platform") {
              if (!hasPlatformAccess) return;
              if (typeof window !== "undefined" && !window.location.pathname.startsWith("/admin")) {
                window.location.href = "/admin";
                return;
              }
              setZone("platform");
              setTab("platform");
            } else {
              setZone("tenant");
              setTab("overview");
            }
          }}
          storeName={activeStoreMeta?.name || userOrganizations.find((o) => o.id === activeOrgId)?.name || "AI Sales Central"}
          adminName={currentAdmin?.name || "Admin"}
          adminRole={currentAdmin?.role || "admin"}
          adminAvatarUrl={
            Boolean(activeAdminTelegramId) && activeAdminTelegramId > 0 && !navAvatarError
              ? `/api/proxy?path=/admin/users/${activeAdminTelegramId}/avatar`
              : ""
          }
          aiModel={aiModel}
          unreadCount={conversations.filter((c) => c.status === "human_takeover").length}
          productsCount={products.length}
          ordersCount={orders.length}
          logoUrl={logoUrl}
          onOpenLogoModal={() => setShowLogoModal(true)}
          onLogout={logout}
          onReturnToAdmin={hasPlatformAccess && zone !== "platform" ? handleExitStore : undefined}
          breadcrumb={breadcrumb}
          tabTitle={tabTitle}
        >
          {(error || success || infoToast) && (
            <ToastContainer>
              {error && <Toast type="error" message={error} onClose={() => setError("")} />}
              {success && <Toast type="success" message={success} onClose={() => setSuccess("")} />}
              {infoToast && <Toast type="info" message={infoToast} onClose={() => setInfoToast("")} />}
            </ToastContainer>
          )}

          {(zone === "platform" || tab === "platform") && hasPlatformAccess && tab !== "profile" ? (
            <PlatformOwnerTab
              subTab={platformSubTab}
              metrics={platformMetrics}
              organizations={platformOrgs}
              usersList={platformUsers}
              systemHealth={systemHealth}
              auditLogs={auditLogs}
              loading={loading}
              isCurrentUserOwner={isPlatformOwner}
              onRefresh={loadPlatformData}
              onUpdatePlan={handleUpdatePlanConfig}
              onEnterStore={handleEnterStore}
              onSwitchSubTab={setPlatformSubTab}
              onCreateStore={handleCreateStore}
              onUpdateStoreStatus={handleUpdateStoreStatus}
              onDeleteStore={handleDeleteStore}
              onAppointSiteAdmin={handleAppointSiteAdmin}
              onToggleSiteAdmin={handleToggleSiteAdmin}
              onToggleUserStatus={handleToggleUserStatus}
              onDeleteUser={handleDeleteUser}
              onInspectStore={handleInspectStore}
              onUpdateStoreSubscription={handleUpdateStoreSubscription}
              onSendDailyReport={handleSendPlatformDailyReport}
              onSendBroadcast={handleSendPlatformBroadcast}
              onError={setError}
              onSuccess={setSuccess}
            />
          ) : (
            <>
              {tab === "overview" && (
                <OverviewTab
                  overview={overview}
                  conversations={conversations}
                  orders={orders}
                  channels={channels}
                  productsCount={products.length}
                  botConfigured={Boolean(currentOrgDetails?.telegram_bot_token_set)}
                  aiModel={aiModel}
                  storeName={activeStoreMeta?.name || userOrganizations.find((o) => o.id === activeOrgId)?.name || "Do'kon Boshqaruv Paneli"}
                  planCode={subscriptionData?.plan_code || subscriptionData?.plan?.code || null}
                  sseConnected={sseConnected}
                  followupEnabled={Boolean(followupBundle?.config?.is_enabled)}
                  paymentProvider={storePaymentConfig?.is_enabled ? storePaymentConfig?.provider : null}
                  dailyReportEnabled={Boolean(reportBundle?.config?.is_enabled)}
                  dailyReportHour={reportBundle?.config?.send_hour ?? 21}
                  usageMessagesItem={
                    Array.isArray(usageData?.items) ? usageData.items.find((it) => it.metric === "ai_messages") || null : null
                  }
                  onSendDailyReportNow={handleSendDailyReportNow}
                  onSelectConversation={(id) => setSelected(id)}
                  onNavigateTab={(targetTab, filter) => {
                    setTab(targetTab);
                    if (filter === "all" || filter === "ai" || filter === "human") {
                      setInboxFilter(filter);
                    }
                  }}
                  onRefresh={load}
                  loading={loading}
                />
              )}

              {tab === "inbox" && (
                <InboxTab
                  conversations={conversations}
                  selectedId={selected}
                  onSelectConversation={(id) => setSelected(id)}
                  messages={messages}
                  inboxFilter={inboxFilter}
                  setInboxFilter={setInboxFilter}
                  inboxSearch={inboxSearch}
                  setInboxSearch={setInboxSearch}
                  draft={draft}
                  setDraft={setDraft}
                  onSendMessage={sendReply}
                  onTakeover={(convId) => perform(`/admin/conversations/${convId}/takeover`, {})}
                  onResumeAi={(convId) => perform(`/admin/conversations/${convId}/resume`)}
                  busy={busy}
                  customerNotes={customerNotes}
                  onSaveCustomerNote={handleSaveCustomerNote}
                  onSendCatalogProposal={handleSendCatalogProposal}
                  onSendDiscountProposal={handleSendDiscountProposal}
                  onSendConversationPayment={handleSendConversationPayment}
                  sseConnected={sseConnected}
                  soundEnabled={soundEnabled}
                  onToggleSound={handleToggleSound}
                />
              )}

              {tab === "knowledge" && (
                <KnowledgeTab
                  channels={channels}
                  posts={posts}
                  indexStats={indexStats}
                  channelFilter={channelFilter}
                  setChannelFilter={setChannelFilter}
                  newChannelInput={newChannelInput}
                  setNewChannelInput={setNewChannelInput}
                  onConnectChannel={handleConnectChannel}
                  onSyncChannel={handleSyncChannel}
                  onDeleteChannel={handleDeleteChannel}
                  onDeletePost={handleDeletePost}
                  onExtractProducts={handleExtractProductsFromPosts}
                  onReindexKnowledge={handleReindexKnowledge}
                  onAddManualKnowledge={handleAddManualKnowledge}
                  onUploadKnowledgeFile={handleUploadKnowledgeFile}
                  onOpenPlayground={handleOpenPlayground}
                  busy={busy}
                />
              )}

              {tab === "products" && (
                <ProductsTab
                  products={products}
                  indexStats={indexStats}
                  productSearch={productSearch}
                  setProductSearch={setProductSearch}
                  isAddingProduct={isAddingProduct}
                  setIsAddingProduct={setIsAddingProduct}
                  editingProduct={editingProduct}
                  setEditingProduct={setEditingProduct}
                  newProduct={newProduct}
                  setNewProduct={setNewProduct}
                  onSaveProduct={() => {
                    if (editingProduct) void handleSaveProductEdit();
                    else void handleCreateProduct();
                  }}
                  onDeleteProduct={handleDeleteProduct}
                  onExtractProducts={handleExtractProductsFromPosts}
                  onBulkImportProducts={handleBulkImportProducts}
                  onReindexProducts={handleReindexProducts}
                  busy={busy}
                />
              )}

              {tab === "orders" && (
                <OrdersTab
                  orders={orders}
                  orderSearch={orderSearch}
                  setOrderSearch={setOrderSearch}
                  onUpdateOrderStatus={handleUpdateOrderStatus}
                  onDeleteOrder={handleDeleteOrder}
                  onCreateOrder={handleCreateOrder}
                  onSendOrderPayment={handleSendOrderPayment}
                  onMarkOrderPaid={handleMarkOrderPaid}
                  onCheckOrderPayment={handleCheckOrderPayment}
                  busy={busy}
                />
              )}

              {tab === "customers" && (
                <CustomersTab
                  conversations={conversations}
                  onSelectConversation={(id) => setSelected(id)}
                  onNavigateInbox={() => setTab("inbox")}
                  loading={loading}
                />
              )}

              {tab === "analytics" && <AnalyticsTab conversations={conversations} orders={orders} overview={overview} />}

              {tab === "settings" && (
                <SettingsTab
                  planCode={subscriptionData?.plan_code || subscriptionData?.plan?.code || "start"}
                  onUpgradePlan={() => setTab("billing")}
                  aiModel={aiModel}
                  setAiModel={setAiModel}
                  aiTemperature={aiTemperature}
                  setAiTemperature={setAiTemperature}
                  autoHandoff={autoHandoff}
                  setAutoHandoff={setAutoHandoff}
                  doubleConfirmation={doubleConfirmation}
                  setDoubleConfirmation={setDoubleConfirmation}
                  businessHoursOnly={businessHoursOnly}
                  setBusinessHoursOnly={setBusinessHoursOnly}
                  onSaveAiSettings={() => setSuccess("AI sozlamalari muvaffaqiyatli saqlandi!")}
                  currentOrgDetails={currentOrgDetails}
                  botTokenInput={botTokenInput}
                  setBotTokenInput={setBotTokenInput}
                  showBotToken={showBotToken}
                  setShowBotToken={setShowBotToken}
                  botTokenVerifying={botTokenVerifying}
                  onVerifyBotToken={handleVerifyBotToken}
                  botTokenResult={botTokenResult}
                  activeOrgId={activeOrgId}
                  webhookSetting={webhookSetting}
                  onSetWebhook={handleSetWebhook}
                  webhookStatusChecking={webhookStatusChecking}
                  onCheckWebhookStatus={handleCheckWebhookStatus}
                  webhookInfo={webhookInfo}
                  customPromptInput={customPromptInput}
                  setCustomPromptInput={setCustomPromptInput}
                  telegramApiIdInput={telegramApiIdInput}
                  setTelegramApiIdInput={setTelegramApiIdInput}
                  telegramApiHashInput={telegramApiHashInput}
                  setTelegramApiHashInput={setTelegramApiHashInput}
                  telegramPhoneInput={telegramPhoneInput}
                  setTelegramPhoneInput={setTelegramPhoneInput}
                  adminChatIdInput={adminChatIdInput}
                  setAdminChatIdInput={setAdminChatIdInput}
                  showApiHash={showApiHash}
                  setShowApiHash={setShowApiHash}
                  onSaveBotSettings={handleSaveBotSettings}
                  savingOrgSettings={savingOrgSettings}
                  logoUrl={logoUrl}
                  customLogoInput={customLogoInput}
                  setCustomLogoInput={setCustomLogoInput}
                  onSaveLogoUrl={handleSaveLogoUrl}
                  onLogoUpload={handleLogoUpload}
                  channels={channels}
                  onRunPlayground={handleRunAiPlayground}
                  storePaymentConfig={storePaymentConfig}
                  onSaveStorePaymentConfig={handleSaveStorePaymentConfig}
                  followupBundle={followupBundle}
                  onSaveFollowupConfig={handleSaveFollowupConfig}
                  onPreviewFollowup={handlePreviewFollowup}
                  onRunFollowupNow={handleRunFollowupNow}
                  reportBundle={reportBundle}
                  onSaveReportConfig={handleSaveReportConfig}
                  onPreviewReport={handlePreviewDailyReport}
                  onSendReportNow={handleSendDailyReportNow}
                />
              )}

              {tab === "admins" && (
                <AdminsTab
                  admins={admins}
                  newAdminId={newAdminId}
                  setNewAdminId={setNewAdminId}
                  newAdminName={newAdminName}
                  setNewAdminName={setNewAdminName}
                  newAdminUsername={newAdminUsername}
                  setNewAdminUsername={setNewAdminUsername}
                  newAdminRole={newAdminRole}
                  setNewAdminRole={setNewAdminRole}
                  onAddAdmin={handleAddAdmin}
                  onRoleChange={handleRoleChange}
                  onDeleteAdmin={handleDeleteAdmin}
                  managingPermissionsAdmin={managingPermissionsAdmin}
                  setManagingPermissionsAdmin={setManagingPermissionsAdmin}
                  onTogglePermission={handleTogglePermission}
                  busy={busy}
                  permissionLabels={permissionLabels}
                  permissionCategories={permissionCategories}
                />
              )}

              {tab === "team" && <TeamTab permissionLabels={permissionLabels} />}

              {tab === "logs" && <LogsTab logs={tenantLogs} loading={loading} />}

              {tab === "profile" && (
                <ProfileTab
                  currentAdmin={currentAdmin}
                  activeAdminTelegramId={activeAdminTelegramId}
                  profileAvatarError={profileAvatarError}
                  setProfileAvatarError={setProfileAvatarError}
                  theme={theme}
                  setTheme={applyTheme}
                  appFont={appFont}
                  onSelectFont={handleSelectFont}
                  onLogout={logout}
                  permissionLabels={permissionLabels}
                  onNavigateToBilling={() => setTab("billing")}
                  onReturnToAdmin={hasPlatformAccess && zone !== "platform" ? handleExitStore : undefined}
                />
              )}

              {tab === "usage" && (
                <UsageTab
                  usageData={usageData}
                  loading={loading}
                  onRefresh={() => void loadSaaSData(activeOrgId)}
                  onUpgradeClick={() => setTab("pricing")}
                />
              )}

              {tab === "billing" && (
                <BillingTab
                  subscription={subscriptionData}
                  plans={plansList}
                  loading={loading}
                  onRefresh={() => void loadSaaSData(activeOrgId)}
                  onUpgradeClick={() => setTab("pricing")}
                  onCancelSubscription={handleCancelSubscription}
                  onResumeSubscription={handleResumeSubscription}
                  initialPlan={initialPlan}
                  initialBillingCycle={selectedBillingCycle || initialBillingCycle}
                />
              )}

              {tab === "pricing" && (
                <PricingTab
                  plans={plansList}
                  currentPlanCode={subscriptionData?.plan_code || subscriptionData?.plan?.code || "start"}
                  onSelectPlan={handleUpgradePlan}
                  loading={busy}
                  initialBillingCycle={selectedBillingCycle || initialBillingCycle}
                />
              )}
            </>
          )}
        </AppShell>

        <LogoSettingsModal
          isOpen={showLogoModal}
          onClose={() => setShowLogoModal(false)}
          logoUrl={logoUrl}
          customLogoInput={customLogoInput}
          setCustomLogoInput={setCustomLogoInput}
          onSaveLogoUrl={handleSaveLogoUrl}
          onLogoUpload={handleLogoUpload}
        />

        <OnboardingModal
          isOpen={showOnboardingModal}
          onClose={() => setShowOnboardingModal(false)}
          onComplete={handleCreateOrganization}
        />

        <ConfirmModal
          isOpen={pendingConfirm !== null}
          onClose={() => setPendingConfirm(null)}
          onConfirm={async () => {
            if (!pendingConfirm) return;
            const action = pendingConfirm.onConfirm;
            setBusy(true);
            try {
              await action();
              setPendingConfirm(null);
            } catch (err) {
              setPendingConfirm(null);
              setError(getErrorMessage(err, "Amalni bajarishda xatolik yuz berdi"));
            } finally {
              setBusy(false);
            }
          }}
          title={pendingConfirm?.title || "Amalni tasdiqlang"}
          message={pendingConfirm?.message || ""}
          confirmText={pendingConfirm?.confirmText || "Tasdiqlash"}
          cancelText="Bekor qilish"
          variant="danger"
          loading={busy}
        />

        <UpgradeModal
          isOpen={upgradeModalConfig.isOpen}
          onClose={() => setUpgradeModalConfig({ isOpen: false })}
          featureName={upgradeModalConfig.featureName}
          requiredPlan={upgradeModalConfig.requiredPlan}
          message={upgradeModalConfig.message}
          plans={plansList}
          onUpgradeToPlan={(planCode) => handleUpgradePlan(planCode, "monthly")}
        />
      </div>
    </DesignProvider>
  );
}

export default function Dashboard(props: DashboardProps) {
  return (
    <LanguageProvider>
      <DashboardContent {...props} />
    </LanguageProvider>
  );
}
