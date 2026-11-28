"use client";

import React, { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import {
  IconAlertCircle,
  IconCheck,
  IconClock,
  IconCrown,
  IconHistory,
  IconLayersLinked,
  IconPlayerPlay,
  IconPlus,
  IconRefresh,
  IconX,
} from "@tabler/icons-react";
import { Button } from "../ui/Button";
import { fetchApi } from "../../lib/api";
import { getErrorMessage } from "../../lib/dashboardApi";
import type {
  CbuReference,
  CustomerOffer,
  OwnerPlan,
  PriceHistoryEntry,
  PricingAuditEntry,
  PricingSectionId,
} from "./pricing/pricingTypes";
import { PricingPlansSection } from "./pricing/PricingPlansSection";

export type { OwnerPlan, CustomerOffer, PriceHistoryEntry, PricingAuditEntry };

const PricingOffersSection = dynamic(
  () => import("./pricing/PricingOffersSection").then((m) => m.PricingOffersSection),
  { ssr: false }
);
const PricingHistorySection = dynamic(
  () => import("./pricing/PricingHistorySection").then((m) => m.PricingHistorySection),
  { ssr: false }
);
const PricingSimulatorSection = dynamic(
  () => import("./pricing/PricingSimulatorSection").then((m) => m.PricingSimulatorSection),
  { ssr: false }
);

export interface OwnerPricingStudioProps {
  organizations: Array<{ id: number; name: string; slug: string }>;
  onRefreshParent?: () => void;
}

export function OwnerPricingStudio({ organizations, onRefreshParent }: OwnerPricingStudioProps) {
  const [activeSection, setActiveSection] = useState<PricingSectionId>("plans");

  const [plans, setPlans] = useState<OwnerPlan[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [plansError, setPlansError] = useState("");
  const [cbuReference, setCbuReference] = useState<CbuReference | null>(null);
  const [loadingCbu, setLoadingCbu] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [showCreatePlanModal, setShowCreatePlanModal] = useState(false);

  const [selectedCustomerOrgId, setSelectedCustomerOrgId] = useState<number>(organizations[0]?.id || 1);
  const [customerOffers, setCustomerOffers] = useState<CustomerOffer[]>([]);
  const [loadingOffers, setLoadingOffers] = useState(false);
  const [offersError, setOffersError] = useState("");

  const [historyList, setHistoryList] = useState<PriceHistoryEntry[]>([]);
  const [auditList, setAuditList] = useState<PricingAuditEntry[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const showFeedback = useCallback((type: "success" | "error", message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 5000);
  }, []);

  const loadPlans = useCallback(async () => {
    setLoadingPlans(true);
    setPlansError("");
    try {
      const data = await fetchApi<{ success: boolean; plans: OwnerPlan[] }>("/api/platform/plans");
      if (data && data.plans) {
        setPlans(data.plans);
      }
    } catch (err) {
      setPlansError(getErrorMessage(err, "Tariflar ro'yxatini yuklashda xatolik"));
    } finally {
      setLoadingPlans(false);
    }
  }, []);

  const loadCustomerOffers = useCallback(async (orgId: number) => {
    if (!orgId) return;
    setLoadingOffers(true);
    setOffersError("");
    try {
      const data = await fetchApi<{
        success: boolean;
        offers?: CustomerOffer[];
        pricing_records?: CustomerOffer[];
      }>(`/api/platform/customers/${orgId}/pricing`);
      setCustomerOffers(data?.offers || data?.pricing_records || []);
    } catch (err) {
      setOffersError(getErrorMessage(err, "Individual takliflarni yuklashda xatolik"));
    } finally {
      setLoadingOffers(false);
    }
  }, []);

  const loadHistoryAndAudit = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const [histData, auditData] = await Promise.all([
        fetchApi<{ success: boolean; history: PriceHistoryEntry[] }>("/api/platform/pricing/history"),
        fetchApi<{ success: boolean; audit_logs: PricingAuditEntry[] }>("/api/platform/pricing/audit-logs"),
      ]);
      if (histData && histData.history) setHistoryList(histData.history);
      if (auditData && auditData.audit_logs) setAuditList(auditData.audit_logs);
    } catch (err) {
      showFeedback("error", getErrorMessage(err, "Tarix va audit ma'lumotlarini yuklashda xatolik"));
    } finally {
      setLoadingHistory(false);
    }
  }, [showFeedback]);

  const loadCbuReference = useCallback(async () => {
    setLoadingCbu(true);
    try {
      const data = await fetchApi<{ success: boolean; cbu_reference: CbuReference }>("/api/platform/pricing/cbu-reference");
      if (data && data.cbu_reference) {
        setCbuReference(data.cbu_reference);
      }
    } catch {
      // Quiet failover
    } finally {
      setLoadingCbu(false);
    }
  }, []);

  useEffect(() => {
    void loadPlans();
    void loadCbuReference();
  }, [loadPlans, loadCbuReference]);

  useEffect(() => {
    if (organizations.length > 0 && !organizations.some((o) => o.id === selectedCustomerOrgId)) {
      setSelectedCustomerOrgId(organizations[0].id);
    }
  }, [organizations, selectedCustomerOrgId]);

  useEffect(() => {
    if (activeSection === "offers" && selectedCustomerOrgId) {
      void loadCustomerOffers(selectedCustomerOrgId);
    } else if (activeSection === "history") {
      void loadHistoryAndAudit();
    }
  }, [activeSection, selectedCustomerOrgId, loadCustomerOffers, loadHistoryAndAudit]);

  return (
    <div className="space-y-4">
      {feedback && (
        <div
          className={`p-3 rounded-3 d-flex align-items-center justify-content-between text-white ${
            feedback.type === "success" ? "bg-success" : "bg-danger"
          }`}
          style={{ boxShadow: "0 4px 14px rgba(0,0,0,0.25)" }}
        >
          <div className="d-flex align-items-center gap-2 small fw-medium">
            {feedback.type === "success" ? <IconCheck size={18} /> : <IconAlertCircle size={18} />}
            <span>{feedback.message}</span>
          </div>
          <button type="button" className="btn btn-link text-white p-0" aria-label="Yopish" onClick={() => setFeedback(null)}>
            <IconX size={16} />
          </button>
        </div>
      )}

      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 border-bottom pb-3" style={{ borderColor: "var(--border-subtle)" }}>
        <div className="d-flex flex-wrap align-items-center gap-2">
          {[
            { id: "plans" as const, label: "Global Tariflar Katalogi", icon: IconLayersLinked },
            { id: "offers" as const, label: "Mijoz Individual Chegirmalari", icon: IconCrown },
            { id: "history" as const, label: "Narxlar Tarixi va Audit", icon: IconHistory },
            { id: "simulator" as const, label: "Narx Simulyatori (Dry-Run)", icon: IconPlayerPlay },
          ].map((sec) => {
            const Icon = sec.icon;
            const active = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                className="linear-btn rounded-pill px-3 py-1.5 fw-semibold"
                style={{
                  backgroundColor: active ? "var(--accent)" : "var(--bg-surface-elevated)",
                  color: active ? "#ffffff" : "var(--text-secondary)",
                  borderColor: active ? "var(--accent-border)" : "var(--border-default)",
                  boxShadow: active ? "0 2px 10px rgba(255, 76, 99, 0.25)" : "none",
                }}
                onClick={() => setActiveSection(sec.id)}
              >
                <Icon size={15} />
                <span>{sec.label}</span>
              </button>
            );
          })}
        </div>

        <div className="d-flex align-items-center gap-2">
          {activeSection === "plans" && (
            <>
              <Button variant="secondary" size="sm" icon={<IconClock size={15} />} onClick={() => setShowScheduleModal(true)}>
                Narxni Rejalashtirish
              </Button>
              <Button variant="primary" size="sm" icon={<IconPlus size={15} />} onClick={() => setShowCreatePlanModal(true)}>
                Yangi Tarif Yaratish
              </Button>
            </>
          )}
          <Button
            variant="secondary"
            size="sm"
            icon={<IconRefresh size={14} />}
            onClick={() => {
              if (activeSection === "plans") void loadPlans();
              else if (activeSection === "offers") void loadCustomerOffers(selectedCustomerOrgId);
              else if (activeSection === "history") void loadHistoryAndAudit();
            }}
          >
            Yangilash
          </Button>
        </div>
      </div>

      {activeSection === "plans" && (
        <PricingPlansSection
          plans={plans}
          loadingPlans={loadingPlans}
          plansError={plansError}
          cbuReference={cbuReference}
          loadingCbu={loadingCbu}
          showCreatePlanModal={showCreatePlanModal}
          setShowCreatePlanModal={setShowCreatePlanModal}
          showScheduleModal={showScheduleModal}
          setShowScheduleModal={setShowScheduleModal}
          onReloadCbu={loadCbuReference}
          onReloadPlans={loadPlans}
          onReloadHistory={loadHistoryAndAudit}
          onRefreshParent={onRefreshParent}
          onFeedback={showFeedback}
        />
      )}

      {activeSection === "offers" && (
        <PricingOffersSection
          organizations={organizations}
          plans={plans}
          selectedCustomerOrgId={selectedCustomerOrgId}
          setSelectedCustomerOrgId={setSelectedCustomerOrgId}
          customerOffers={customerOffers}
          loadingOffers={loadingOffers}
          offersError={offersError}
          onReloadOffers={loadCustomerOffers}
          onReloadPlans={loadPlans}
          onFeedback={showFeedback}
        />
      )}

      {activeSection === "history" && (
        <PricingHistorySection historyList={historyList} auditList={auditList} loadingHistory={loadingHistory} />
      )}

      {activeSection === "simulator" && <PricingSimulatorSection organizations={organizations} plans={plans} />}
    </div>
  );
}
