"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  api,
  getErrorMessage,
  type CurrentOrgDetails,
  type OrganizationCreatePayload,
  type OrganizationProfitability,
  type PlanCatalogItem,
  type PlatformFinancialMetrics,
  type SubscriptionOverview,
  type UsageDashboardData,
  type UserOrganization,
} from "../lib/dashboardApi";

interface UpgradeModalState {
  isOpen: boolean;
  featureName?: string;
  requiredPlan?: string;
  message?: string;
}

interface UseSaaSManagementParams {
  activeOrgId: number;
  setActiveOrgId: (id: number) => void;
  hasPlatformAccess: boolean;
  initialTenantSlug?: string;
  platformOrgs: OrganizationProfitability[];
  setPlatformMetrics: (metrics: PlatformFinancialMetrics | null) => void;
  setPlatformOrgs: (orgs: OrganizationProfitability[]) => void;
  setCurrentOrgDetails: (details: CurrentOrgDetails | null) => void;
  setCustomPromptInput: (val: string) => void;
  setTelegramApiIdInput: (val: string) => void;
  setTelegramPhoneInput: (val: string) => void;
  setAdminChatIdInput: (val: string) => void;
  setActiveStoreMeta: (meta: { id: number; name: string; slug: string } | null) => void;
  setIsOwnerImpersonating: (v: boolean) => void;
  setZone: (zone: "platform" | "tenant") => void;
  setShowOnboardingModal: (v: boolean) => void;
  setBusy: (v: boolean) => void;
  setSuccess: (msg: string) => void;
  setError: (msg: string) => void;
  loadStoreData: () => Promise<void>;
}

/**
 * Manages tenant subscriptions, usage metrics, public plan catalog,
 * organization switching/creation, and upgrade modals.
 */
export function useSaaSManagement({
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
  loadStoreData,
}: UseSaaSManagementParams) {
  const [userOrganizations, setUserOrganizations] = useState<UserOrganization[]>([]);
  const [subscriptionData, setSubscriptionData] = useState<SubscriptionOverview | null>(null);
  const [isSubscriptionLoading, setIsSubscriptionLoading] = useState<boolean>(true);
  const [subscriptionError, setSubscriptionError] = useState<string | null>(null);
  const [usageData, setUsageData] = useState<UsageDashboardData | null>(null);
  const [plansList, setPlansList] = useState<PlanCatalogItem[]>([]);
  const [upgradeModalConfig, setUpgradeModalConfig] = useState<UpgradeModalState>({ isOpen: false });

  const loadSaaSData = useCallback(
    async (orgId?: number) => {
      setIsSubscriptionLoading(true);
      setSubscriptionError(null);
      try {
        const effectiveOrgId = orgId || activeOrgId;
        try {
          const sub = await api<SubscriptionOverview>(`/api/subscription?organization_id=${effectiveOrgId}`);
          setSubscriptionData(sub);
        } catch (err) {
          setSubscriptionData(null);
          setSubscriptionError(getErrorMessage(err, "Obuna ma'lumotlarini yuklab bo'lmadi"));
        } finally {
          setIsSubscriptionLoading(false);
        }

        try {
          const usage = await api<UsageDashboardData>(`/api/usage?organization_id=${effectiveOrgId}`);
          setUsageData(usage);
        } catch {}

        try {
          const pl = await api<{ plans?: PlanCatalogItem[] }>("/api/plans");
          setPlansList(pl.plans || []);
        } catch {}

        try {
          const orgs = await api<{ organizations?: UserOrganization[] }>("/api/organizations");
          setUserOrganizations(orgs.organizations || []);
        } catch {}

        try {
          const currentOrgRes = await api<CurrentOrgDetails>(`/api/organizations/current?organization_id=${effectiveOrgId}`);
          if (currentOrgRes) {
            setCurrentOrgDetails(currentOrgRes);
            if (currentOrgRes.custom_system_prompt) {
              setCustomPromptInput(currentOrgRes.custom_system_prompt);
            }
            setTelegramApiIdInput(currentOrgRes.telegram_api_id ? String(currentOrgRes.telegram_api_id) : "");
            setTelegramPhoneInput(currentOrgRes.telegram_phone || "");
            setAdminChatIdInput(currentOrgRes.admin_chat_id || "");
          }
        } catch {}

        if (hasPlatformAccess) {
          try {
            const m = await api<PlatformFinancialMetrics>("/api/platform/metrics");
            setPlatformMetrics(m);
          } catch {}
          try {
            const o = await api<{ organizations?: OrganizationProfitability[] }>("/api/platform/organizations");
            setPlatformOrgs(o.organizations || []);
          } catch {}
        }
      } catch (e) {
        console.error("loadSaaSData error:", e);
      } finally {
        setIsSubscriptionLoading(false);
      }
    },
    [
      activeOrgId,
      hasPlatformAccess,
      setCurrentOrgDetails,
      setCustomPromptInput,
      setTelegramApiIdInput,
      setTelegramPhoneInput,
      setAdminChatIdInput,
      setPlatformMetrics,
      setPlatformOrgs,
    ]
  );

  const loadSaaSDataRef = useRef<(orgId?: number) => Promise<void>>(async () => {});
  useEffect(() => {
    loadSaaSDataRef.current = loadSaaSData;
  }, [loadSaaSData]);
  const loadSaaSDataBridge = useCallback((orgId?: number) => loadSaaSDataRef.current(orgId), []);

  useEffect(() => {
    const handleUpgradeNeeded = (evt: Event) => {
      const detail = (evt as CustomEvent<{ feature?: string; required_plan?: string; detail?: string }>).detail || {};
      setUpgradeModalConfig({
        isOpen: true,
        featureName: detail.feature || "Ushbu xususiyat",
        requiredPlan: detail.required_plan || "pro",
        message: detail.detail || "Ushbu imkoniyatdan foydalanish uchun yuqoriroq tarifga o'tish lozim.",
      });
    };
    window.addEventListener("saas-upgrade-needed", handleUpgradeNeeded);
    return () => window.removeEventListener("saas-upgrade-needed", handleUpgradeNeeded);
  }, []);

  const switchOrganization = useCallback(
    (orgId: number) => {
      setActiveOrgId(orgId);
      setSubscriptionData(null);
      setIsSubscriptionLoading(true);
      setSubscriptionError(null);
      if (typeof window !== "undefined") {
        sessionStorage.setItem("active_org_id", String(orgId));
        localStorage.setItem("active_org_id", String(orgId));
        const url = new URL(window.location.href);
        url.searchParams.set("org", String(orgId));
        window.history.replaceState(null, "", url.toString());
      }
      setSuccess(`Faol tashkilot almashtirildi: #${orgId}`);
      if (orgId === activeOrgId) {
        void loadStoreData();
        void loadSaaSData(orgId);
      }
    },
    [activeOrgId, loadSaaSData, loadStoreData, setActiveOrgId, setSuccess]
  );

  const appliedTenantSlugRef = useRef<string | null>(null);
  useEffect(() => {
    if (initialTenantSlug && platformOrgs.length > 0 && appliedTenantSlugRef.current !== initialTenantSlug) {
      const matched = platformOrgs.find((o) => o.slug === initialTenantSlug);
      if (matched) {
        appliedTenantSlugRef.current = initialTenantSlug;
        if (matched.id !== activeOrgId) {
          setActiveOrgId(matched.id);
        }
        const meta = { id: matched.id, name: matched.name, slug: matched.slug };
        setActiveStoreMeta(meta);
        if (typeof window !== "undefined") {
          sessionStorage.setItem("active_org_id", String(matched.id));
          localStorage.setItem("active_org_id", String(matched.id));
          localStorage.setItem("owner_impersonating_store", JSON.stringify(meta));
        }
        setIsOwnerImpersonating(true);
      }
    }
  }, [initialTenantSlug, platformOrgs, activeOrgId, setActiveOrgId, setActiveStoreMeta, setIsOwnerImpersonating]);

  const handleUpgradePlan = async (planCode: string, billingCycle: "monthly" | "yearly" = "monthly") => {
    setBusy(true);
    try {
      const normalized = ["standard", "standart"].includes(planCode.toLowerCase()) ? "pro" : planCode.toLowerCase();
      const res = await api<{ checkout_url?: string }>("/api/subscription/upgrade", {
        method: "POST",
        body: JSON.stringify({
          new_plan_code: normalized,
          billing_cycle: billingCycle,
          return_url: typeof window !== "undefined" ? window.location.href : "/settings/billing",
        }),
      });
      if (res?.checkout_url) {
        setSuccess(`${normalized.toUpperCase()} tarifi uchun TezCheck to'lov sahifasiga yo'naltirilmoqda...`);
        if (typeof window !== "undefined") {
          window.location.href = res.checkout_url;
        }
        return;
      }
      setSuccess(`${normalized.toUpperCase()} tarif rejasiga muvaffaqiyatli o'tildi!`);
      await loadSaaSData(activeOrgId);
    } catch (err) {
      setError(getErrorMessage(err, "Tarifni o'zgartirishda xatolik"));
    } finally {
      setBusy(false);
    }
  };

  const handleCancelSubscription = async () => {
    setBusy(true);
    try {
      await api("/api/subscription/cancel", { method: "POST" });
      setSuccess("Obunani bekor qilish rejalashtirildi (davr oxirigacha faol).");
      await loadSaaSData(activeOrgId);
    } catch (err) {
      setError(getErrorMessage(err, "Obunani bekor qilishda xatolik"));
    } finally {
      setBusy(false);
    }
  };

  const handleResumeSubscription = async () => {
    setBusy(true);
    try {
      await api("/api/subscription/resume", { method: "POST" });
      setSuccess("Obunangiz yana to'liq faollashtirildi!");
      await loadSaaSData(activeOrgId);
    } catch (err) {
      setError(getErrorMessage(err, "Obunani qayta faollashtirishda xatolik"));
    } finally {
      setBusy(false);
    }
  };

  const handleCreateOrganization = async (data: OrganizationCreatePayload) => {
    setBusy(true);
    try {
      const res = await api<{ organization?: { id: number; name: string; slug: string } }>("/api/organizations", {
        method: "POST",
        body: JSON.stringify(data),
      });
      setSuccess(`${data.name} muvaffaqiyatli yaratildi! 7 kunlik sinov muddati boshlandi.`);
      if (res.organization?.id) {
        const org = res.organization;
        if (org.slug) {
          const meta = { id: org.id, name: org.name, slug: org.slug };
          if (typeof window !== "undefined") {
            sessionStorage.setItem("active_org_id", String(org.id));
            localStorage.setItem("active_org_id", String(org.id));
            localStorage.setItem("owner_impersonating_store", JSON.stringify(meta));
            window.history.pushState(null, "", `/t/${org.slug}`);
          }
          setActiveStoreMeta(meta);
          setIsOwnerImpersonating(true);
          setZone("tenant");
        }
        switchOrganization(org.id);
      }
      setShowOnboardingModal(false);
    } catch (err) {
      setError(getErrorMessage(err, "Tashkilot yaratishda xatolik"));
      throw err;
    } finally {
      setBusy(false);
    }
  };

  return {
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
    loadSaaSDataBridge,
    handleUpgradePlan,
    handleCancelSubscription,
    handleResumeSubscription,
    handleCreateOrganization,
    switchOrganization,
  };
}
