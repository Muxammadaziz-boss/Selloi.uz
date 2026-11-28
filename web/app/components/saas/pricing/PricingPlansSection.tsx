"use client";

import React, { useState } from "react";
import { IconClock, IconCoin, IconPencil, IconRefresh, IconX } from "@tabler/icons-react";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { fetchApi } from "../../../lib/api";
import { getErrorMessage } from "../../../lib/dashboardApi";
import type { CbuReference, OwnerPlan } from "./pricingTypes";

type SchedulePeriodType = "MEGA_DISCOUNT_7D" | "MONTHLY" | "YEARLY";

interface PricingPlansSectionProps {
  plans: OwnerPlan[];
  loadingPlans: boolean;
  plansError: string;
  cbuReference: CbuReference | null;
  loadingCbu: boolean;
  showCreatePlanModal: boolean;
  setShowCreatePlanModal: (v: boolean) => void;
  showScheduleModal: boolean;
  setShowScheduleModal: (v: boolean) => void;
  onReloadCbu: () => void;
  onReloadPlans: () => Promise<void>;
  onReloadHistory: () => Promise<void>;
  onRefreshParent?: () => void;
  onFeedback: (type: "success" | "error", message: string) => void;
}

export function PricingPlansSection({
  plans,
  loadingPlans,
  plansError,
  cbuReference,
  loadingCbu,
  showCreatePlanModal,
  setShowCreatePlanModal,
  showScheduleModal,
  setShowScheduleModal,
  onReloadCbu,
  onReloadPlans,
  onReloadHistory,
  onRefreshParent,
  onFeedback,
}: PricingPlansSectionProps) {
  const [editingPlan, setEditingPlan] = useState<OwnerPlan | null>(null);
  const [savingPlan, setSavingPlan] = useState(false);

  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editPriceMUsd, setEditPriceMUsd] = useState<number>(0);
  const [editPriceYUsd, setEditPriceYUsd] = useState<number>(0);
  const [editPriceMUzs, setEditPriceMUzs] = useState<number>(0);
  const [editPriceYUzs, setEditPriceYUzs] = useState<number>(0);
  const [editPricePromoUzs, setEditPricePromoUzs] = useState<number>(1300000);
  const [editDisplayOrder, setEditDisplayOrder] = useState<number>(1);
  const [editIsPublic, setEditIsPublic] = useState(true);
  const [editIsActive, setEditIsActive] = useState(true);
  const [editIsFeatured, setEditIsFeatured] = useState(false);
  const [editChangeReason, setEditChangeReason] = useState("");

  const [schedulePlanCode, setSchedulePlanCode] = useState("start");
  const [schedulePeriod, setSchedulePeriod] = useState<SchedulePeriodType>("MONTHLY");
  const [scheduleNewPriceUzs, setScheduleNewPriceUzs] = useState<number>(244000);
  const [scheduleEffectiveAt, setScheduleEffectiveAt] = useState<string>("");
  const [scheduleReason, setScheduleReason] = useState("");
  const [schedulingPrice, setSchedulingPrice] = useState(false);

  const [newPlanCode, setNewPlanCode] = useState("");
  const [newPlanName, setNewPlanName] = useState("");
  const [newPlanDesc, setNewPlanDesc] = useState("");
  const [newPlanPriceMUsd, setNewPlanPriceMUsd] = useState<number>(19);
  const [newPlanPriceYUsd, setNewPlanPriceYUsd] = useState<number>(190);
  const [newPlanPriceMUzs, setNewPlanPriceMUzs] = useState<number>(24500000);
  const [newPlanPriceYUzs, setNewPlanPriceYUzs] = useState<number>(245000000);
  const [creatingPlan, setCreatingPlan] = useState(false);
  const [newPlanIsPublic, setNewPlanIsPublic] = useState(true);
  const [newPlanIsFeatured, setNewPlanIsFeatured] = useState(false);

  const handleStartEdit = (plan: OwnerPlan) => {
    setEditingPlan(plan);
    setEditName(plan.name);
    setEditDesc(plan.description);
    setEditPriceMUsd(plan.price_monthly);
    setEditPriceYUsd(plan.price_yearly);
    setEditPriceMUzs(plan.price_monthly_uzs);
    setEditPriceYUzs(plan.price_yearly_uzs);
    setEditPricePromoUzs(
      plan.price_promo_uzs || (plan.code === "pro" ? 2600000 : plan.code === "ultra" ? 3900000 : 1300000)
    );
    setEditDisplayOrder(plan.display_order);
    setEditIsPublic(plan.is_public);
    setEditIsActive(plan.is_active);
    setEditIsFeatured(plan.is_featured);
    setEditChangeReason("");
  };

  const handleSavePlanEdit = async () => {
    if (!editingPlan) return;
    setSavingPlan(true);
    try {
      await fetchApi(`/api/platform/plans/${editingPlan.code}`, {
        method: "PUT",
        body: JSON.stringify({
          name: editName,
          description: editDesc,
          price_monthly: Number(editPriceMUsd),
          price_yearly: Number(editPriceYUsd),
          price_monthly_uzs: Number(editPriceMUzs),
          price_yearly_uzs: Number(editPriceYUzs),
          price_promo_uzs: Number(editPricePromoUzs),
          display_order: Number(editDisplayOrder),
          is_public: editIsPublic,
          is_featured: editIsFeatured,
          change_reason: editChangeReason.trim() || "Owner pricing adjustment",
        }),
      });

      if (editingPlan.is_active !== editIsActive) {
        await fetchApi(`/api/platform/plans/${editingPlan.code}/status`, {
          method: "PATCH",
          body: JSON.stringify({
            is_active: editIsActive,
            change_reason: editChangeReason.trim() || "Status toggle",
          }),
        });
      }

      onFeedback("success", `${editingPlan.name} tarifi narxlari va parametrlari saqlandi!`);
      setEditingPlan(null);
      await onReloadPlans();
      if (onRefreshParent) onRefreshParent();
    } catch (err) {
      onFeedback("error", getErrorMessage(err, "Tarifni saqlashda xatolik yuz berdi"));
    } finally {
      setSavingPlan(false);
    }
  };

  const handleCreateNewPlan = async () => {
    if (!newPlanCode.trim() || !newPlanName.trim()) {
      onFeedback("error", "Plan kodi va nomi to'ldirilishi shart");
      return;
    }
    setCreatingPlan(true);
    try {
      await fetchApi("/api/platform/plans", {
        method: "POST",
        body: JSON.stringify({
          code: newPlanCode.trim().toLowerCase(),
          name: newPlanName.trim(),
          description: newPlanDesc.trim(),
          price_monthly: Number(newPlanPriceMUsd),
          price_yearly: Number(newPlanPriceYUsd),
          price_monthly_uzs: Number(newPlanPriceMUzs),
          price_yearly_uzs: Number(newPlanPriceYUzs),
          currency: "USD",
          display_order: 1,
          is_public: newPlanIsPublic,
          is_featured: newPlanIsFeatured,
          features: {},
          limits: {},
        }),
      });
      onFeedback("success", `Yangi tarif "${newPlanName}" muvaffaqiyatli yaratildi!`);
      setShowCreatePlanModal(false);
      setNewPlanCode("");
      setNewPlanName("");
      setNewPlanDesc("");
      await onReloadPlans();
      if (onRefreshParent) onRefreshParent();
    } catch (err) {
      onFeedback("error", getErrorMessage(err, "Yangi tarif yaratishda xatolik"));
    } finally {
      setCreatingPlan(false);
    }
  };

  const handleSchedulePriceChange = async () => {
    if (!schedulePlanCode || !scheduleNewPriceUzs) return;
    setSchedulingPrice(true);
    try {
      await fetchApi("/api/platform/pricing/schedule", {
        method: "POST",
        body: JSON.stringify({
          plan_code: schedulePlanCode,
          billing_period: schedulePeriod,
          new_price_uzs: Number(scheduleNewPriceUzs),
          effective_at: scheduleEffectiveAt ? new Date(scheduleEffectiveAt).toISOString() : null,
          change_reason: scheduleReason.trim() || "Owner scheduled pricing adjustment",
        }),
      });
      onFeedback("success", `${schedulePlanCode.toUpperCase()} uchun yangi narx rejalashtirildi!`);
      setShowScheduleModal(false);
      setScheduleReason("");
      await onReloadPlans();
      await onReloadHistory();
    } catch (err) {
      onFeedback("error", getErrorMessage(err, "Narxni rejalashtirishda xatolik"));
    } finally {
      setSchedulingPrice(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="d-flex align-items-center justify-content-between">
        <div>
          <h3 className="fs-3 fw-bold text-primary mb-1">Global Tariflar Boshqaruvi</h3>
          <p className="text-secondary small mb-0">
            Ushbu bo&apos;limda belgilangan narxlar public marketing sahifasi va mijoz dashboardi bilan avtomatik sinxronlashadi.
          </p>
        </div>
        <Badge variant="accent">{plans.length} ta tarif</Badge>
      </div>

      <div className="linear-card p-3.5">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div className="d-flex align-items-center gap-3">
            <div
              className="p-2.5 rounded-2 d-flex align-items-center justify-content-center"
              style={{
                backgroundColor: "var(--accent-subtle)",
                border: "1px solid var(--accent-border)",
                color: "var(--accent)",
              }}
            >
              <IconCoin size={24} />
            </div>
            <div>
              <div className="d-flex align-items-center gap-2">
                <span className="fw-bold fs-4 text-primary">
                  1 USD = {cbuReference?.rate ? cbuReference.rate.toLocaleString("uz-UZ") : "12 900"} UZS
                </span>
                <Badge variant={cbuReference?.is_stale ? "warning" : "success"}>
                  {cbuReference?.is_stale ? "Kesh / Fallback" : "CBU Rasmiy Kursi"}
                </Badge>
                <span className="text-secondary small">({cbuReference?.rate_date || "Bugun"})</span>
              </div>
              <p className="text-secondary small mb-0 mt-0.5" style={{ maxWidth: "780px" }}>
                {cbuReference?.policy_notice ||
                  "Faqat ichki moliyaviy tahlil uchun. Mijoz narxlariga va TezCheck to'lovlariga ta'sir qilmaydi (O'zbekiston ichki narxlari so'mda qat'iy belgilangan)."}
              </p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            icon={<IconRefresh size={14} />}
            loading={loadingCbu}
            onClick={onReloadCbu}
          >
            Kursni Yangilash
          </Button>
        </div>
      </div>

      {plansError && <div className="p-3 rounded-3 bg-danger bg-opacity-10 text-danger small">{plansError}</div>}

      {loadingPlans ? (
        <div className="row g-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="col-12 col-md-4">
              <div className="linear-card p-4">
                <div className="skeleton-shimmer skeleton-text w-50 mb-3" style={{ height: "20px" }} />
                <div className="skeleton-shimmer skeleton-text w-100 mb-2" style={{ height: "14px" }} />
                <div className="skeleton-shimmer skeleton-text w-75 mb-4" style={{ height: "14px" }} />
                <div className="skeleton-shimmer skeleton-text w-50" style={{ height: "32px" }} />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="row g-3">
          {plans.map((p) => {
            const monthlyUzsFormatted = (p.price_monthly_uzs / 100).toLocaleString("uz-UZ");
            const yearlyUzsFormatted = (p.price_yearly_uzs / 100).toLocaleString("uz-UZ");

            return (
              <div key={p.code} className="col-12 col-md-4">
                <div
                  className="linear-card p-4 h-100 d-flex flex-column justify-content-between position-relative"
                  style={{
                    backgroundColor: p.is_active ? "var(--bg-surface-elevated)" : "var(--bg-surface)",
                    borderColor: p.is_featured ? "var(--accent-border)" : undefined,
                    opacity: p.is_active ? 1 : 0.7,
                  }}
                >
                  <div>
                    <div className="d-flex align-items-center justify-content-between mb-2">
                      <div className="d-flex align-items-center gap-2">
                        <span className="fs-3 fw-bold font-monospace text-primary">{p.name}</span>
                        <Badge variant={p.code === "ultra" ? "accent" : p.code === "pro" ? "success" : "info"}>
                          {p.code.toUpperCase()}
                        </Badge>
                        <Badge variant="default" className="font-monospace" style={{ fontSize: "0.7rem" }}>
                          v{p.price_version || 1}
                        </Badge>
                      </div>
                      <div className="d-flex align-items-center gap-1.5">
                        {p.is_public ? (
                          <Badge variant="success" title="Public: Landing sahifada ko'rinadi">
                            Public
                          </Badge>
                        ) : (
                          <Badge variant="warning" title="Private: Faqat maxsus taklif orqali ulanadi">
                            Private
                          </Badge>
                        )}
                        {!p.is_active && <Badge variant="danger">Deaktiv</Badge>}
                      </div>
                    </div>

                    <p className="text-secondary small mb-3" style={{ minHeight: "36px" }}>
                      {p.description || "Tavsif berilmagan"}
                    </p>

                    <div className="p-2.5 rounded-2 mb-3" style={{ backgroundColor: "var(--bg-canvas)" }}>
                      <div className="d-flex align-items-center justify-content-between small mb-1">
                        <span className="text-secondary">7 Kunlik Sinov:</span>
                        <span className="fw-bold text-success font-monospace">
                          {(p.price_promo_uzs
                            ? p.price_promo_uzs / 100
                            : p.code === "pro"
                            ? 26000
                            : p.code === "ultra"
                            ? 39000
                            : 13000
                          ).toLocaleString("uz-UZ")}{" "}
                          so&apos;m
                        </span>
                      </div>
                      <div className="d-flex align-items-center justify-content-between small mb-1">
                        <span className="text-secondary">Oylik:</span>
                        <span className="fw-bold text-primary font-monospace">{monthlyUzsFormatted} so&apos;m/oy</span>
                      </div>
                      <div className="d-flex align-items-center justify-content-between small mb-1">
                        <span className="text-secondary">Yillik:</span>
                        <span className="fw-bold text-primary font-monospace">{yearlyUzsFormatted} so&apos;m/yil</span>
                      </div>
                      <div className="d-flex align-items-center justify-content-between small text-secondary" style={{ fontSize: "0.72rem" }}>
                        <span>USD ekvivalenti:</span>
                        <span>
                          ${p.price_monthly}/oy • ${p.price_yearly}/yil
                        </span>
                      </div>
                    </div>

                    <div className="d-flex align-items-center justify-content-between small text-secondary mb-3">
                      <span>
                        Obunachilar: <strong className="text-primary">{p.active_subscribers} ta</strong>
                      </span>
                      <span>
                        Maxsus takliflar:{" "}
                        <strong className="text-primary">{p.active_offers_count ?? p.active_offers ?? 0} ta</strong>
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-top d-flex align-items-center justify-content-between">
                    <span className="small text-secondary font-monospace" style={{ fontSize: "0.75rem" }}>
                      Tartib: #{p.display_order}
                    </span>
                    <Button variant="secondary" size="sm" icon={<IconPencil size={14} />} onClick={() => handleStartEdit(p)}>
                      Tahrirlash
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editingPlan && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
          style={{ backgroundColor: "rgba(0,0,0,0.7)", zIndex: 1050, backdropFilter: "blur(4px)" }}
        >
          <div className="linear-card p-4 rounded-3 w-100 shadow-lg" style={{ maxWidth: "600px", maxHeight: "90vh", overflowY: "auto" }}>
            <div className="d-flex align-items-center justify-content-between pb-3 border-bottom mb-3">
              <div className="d-flex align-items-center gap-2">
                <IconPencil size={18} className="text-primary" />
                <h4 className="fw-bold text-primary mb-0">
                  {editingPlan.name} ({editingPlan.code.toUpperCase()}) Tarifini Tahrirlash
                </h4>
              </div>
              <button type="button" className="btn btn-link text-secondary p-0" aria-label="Yopish" onClick={() => setEditingPlan(null)}>
                <IconX size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="form-label small text-secondary">Tarif Nomi</label>
                <input type="text" className="linear-input w-100" value={editName} onChange={(e) => setEditName(e.target.value)} />
              </div>
              <div>
                <label className="form-label small text-secondary">Tavsif</label>
                <input type="text" className="linear-input w-100" value={editDesc} onChange={(e) => setEditDesc(e.target.value)} />
              </div>

              <div className="row g-2">
                <div className="col-6">
                  <label className="form-label small text-secondary">Oylik Narx (USD $)</label>
                  <input
                    type="number"
                    className="linear-input w-100 font-monospace"
                    value={editPriceMUsd}
                    onChange={(e) => setEditPriceMUsd(Number(e.target.value))}
                  />
                </div>
                <div className="col-6">
                  <label className="form-label small text-secondary">Yillik Narx (USD $)</label>
                  <input
                    type="number"
                    className="linear-input w-100 font-monospace"
                    value={editPriceYUsd}
                    onChange={(e) => setEditPriceYUsd(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="mb-2">
                <label className="form-label small text-secondary">7 Kunlik Mega Chegirma Narxi (UZS so&apos;m)</label>
                <input
                  type="number"
                  className="linear-input w-100 font-monospace"
                  value={Math.round((editPricePromoUzs || 1300000) / 100)}
                  onChange={(e) => setEditPricePromoUzs(Number(e.target.value) * 100)}
                />
                <span className="small text-secondary" style={{ fontSize: "0.72rem" }}>
                  Bazada tiyinda: {editPricePromoUzs} tiyin (START: 13 000, PRO: 26 000, ULTRA: 39 000 so&apos;m)
                </span>
              </div>

              <div className="row g-2">
                <div className="col-6">
                  <label className="form-label small text-secondary">Oylik Narx (UZS so&apos;m)</label>
                  <input
                    type="number"
                    className="linear-input w-100 font-monospace"
                    value={Math.round(editPriceMUzs / 100)}
                    onChange={(e) => setEditPriceMUzs(Number(e.target.value) * 100)}
                  />
                  <span className="small text-secondary" style={{ fontSize: "0.72rem" }}>
                    Bazada tiyinda: {editPriceMUzs} tiyin
                  </span>
                </div>
                <div className="col-6">
                  <label className="form-label small text-secondary">Yillik Narx (UZS so&apos;m)</label>
                  <input
                    type="number"
                    className="linear-input w-100 font-monospace"
                    value={Math.round(editPriceYUzs / 100)}
                    onChange={(e) => setEditPriceYUzs(Number(e.target.value) * 100)}
                  />
                  <span className="small text-secondary" style={{ fontSize: "0.72rem" }}>
                    Bazada tiyinda: {editPriceYUzs} tiyin
                  </span>
                </div>
              </div>

              <div className="row g-2">
                <div className="col-4">
                  <label className="form-label small text-secondary">Tartib Raqami</label>
                  <input
                    type="number"
                    className="linear-input w-100 font-monospace"
                    value={editDisplayOrder}
                    onChange={(e) => setEditDisplayOrder(Number(e.target.value))}
                  />
                </div>
                <div className="col-8">
                  <label className="form-label small text-secondary">O&apos;zgarish Sababi (Audit)</label>
                  <input
                    type="text"
                    className="linear-input w-100"
                    placeholder="Masalan: Yillik aksiya yoki xarajat moslashuvi"
                    value={editChangeReason}
                    onChange={(e) => setEditChangeReason(e.target.value)}
                  />
                </div>
              </div>

              <div
                className="d-flex flex-wrap align-items-center justify-content-between gap-2 p-2.5 rounded-2 border"
                style={{ backgroundColor: "var(--bg-canvas)", borderColor: "var(--border-subtle)" }}
              >
                <label className="d-flex align-items-center gap-2 small text-primary m-0 cursor-pointer">
                  <input type="checkbox" checked={editIsPublic} onChange={(e) => setEditIsPublic(e.target.checked)} />
                  <span>Public (is_public)</span>
                </label>
                <label className="d-flex align-items-center gap-2 small text-primary m-0 cursor-pointer">
                  <input type="checkbox" checked={editIsActive} onChange={(e) => setEditIsActive(e.target.checked)} />
                  <span>Faol (is_active)</span>
                </label>
                <label className="d-flex align-items-center gap-2 small text-primary m-0 cursor-pointer">
                  <input type="checkbox" checked={editIsFeatured} onChange={(e) => setEditIsFeatured(e.target.checked)} />
                  <span>Tavsiya (Featured)</span>
                </label>
              </div>

              <div className="p-3 rounded-2 border" style={{ backgroundColor: "var(--bg-canvas)", borderColor: "var(--border-default)" }}>
                <div className="d-flex align-items-center justify-content-between text-secondary small fw-bold text-uppercase mb-1" style={{ fontSize: "0.7rem" }}>
                  <span>Ko&apos;rinishining Jonli Prevyusi (Live Preview)</span>
                  <Badge variant="accent" className="font-monospace">
                    v{(editingPlan.price_version || 1) + 1}
                  </Badge>
                </div>
                <div className="d-flex flex-wrap align-items-baseline gap-3">
                  <div>
                    <span className="text-secondary small">7 kunlik: </span>
                    <span className="fw-bold text-success font-monospace">{(editPricePromoUzs / 100).toLocaleString("uz-UZ")} so&apos;m</span>
                  </div>
                  <div>
                    <span className="text-secondary small">Oylik: </span>
                    <span className="fw-bold text-primary font-monospace">{(editPriceMUzs / 100).toLocaleString("uz-UZ")} so&apos;m</span>
                  </div>
                  <div>
                    <span className="text-secondary small">Yillik: </span>
                    <span className="fw-bold text-primary font-monospace">{(editPriceYUzs / 100).toLocaleString("uz-UZ")} so&apos;m</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="d-flex align-items-center justify-content-end gap-2 pt-3 border-top mt-4">
              <Button variant="secondary" size="sm" onClick={() => setEditingPlan(null)}>
                Bekor Qilish
              </Button>
              <Button variant="primary" size="sm" loading={savingPlan} onClick={handleSavePlanEdit}>
                Saqlash va Keshni Tozalash
              </Button>
            </div>
          </div>
        </div>
      )}

      {showCreatePlanModal && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
          style={{ backgroundColor: "rgba(0,0,0,0.7)", zIndex: 1050, backdropFilter: "blur(4px)" }}
        >
          <div className="linear-card p-4 rounded-3 w-100 shadow-lg" style={{ maxWidth: "560px", maxHeight: "90vh", overflowY: "auto" }}>
            <div className="d-flex align-items-center justify-content-between pb-3 border-bottom mb-3">
              <h4 className="fw-bold text-primary mb-0">Yangi Global Tarif Yaratish</h4>
              <button type="button" className="btn btn-link text-secondary p-0" aria-label="Yopish" onClick={() => setShowCreatePlanModal(false)}>
                <IconX size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <div className="row g-2">
                <div className="col-6">
                  <label className="form-label small text-secondary">Plan Kodi (slug)</label>
                  <input
                    type="text"
                    className="linear-input w-100 font-monospace"
                    placeholder="masalan: enterprise"
                    value={newPlanCode}
                    onChange={(e) => setNewPlanCode(e.target.value)}
                  />
                </div>
                <div className="col-6">
                  <label className="form-label small text-secondary">Plan Nomi</label>
                  <input
                    type="text"
                    className="linear-input w-100"
                    placeholder="Enterprise Plan"
                    value={newPlanName}
                    onChange={(e) => setNewPlanName(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="form-label small text-secondary">Tavsif</label>
                <input
                  type="text"
                  className="linear-input w-100"
                  placeholder="Ushbu tarif kimlar uchun mo'ljallangan"
                  value={newPlanDesc}
                  onChange={(e) => setNewPlanDesc(e.target.value)}
                />
              </div>

              <div className="row g-2">
                <div className="col-6">
                  <label className="form-label small text-secondary">Oylik USD ($)</label>
                  <input
                    type="number"
                    className="linear-input w-100 font-monospace"
                    value={newPlanPriceMUsd}
                    onChange={(e) => setNewPlanPriceMUsd(Number(e.target.value))}
                  />
                </div>
                <div className="col-6">
                  <label className="form-label small text-secondary">Yillik USD ($)</label>
                  <input
                    type="number"
                    className="linear-input w-100 font-monospace"
                    value={newPlanPriceYUsd}
                    onChange={(e) => setNewPlanPriceYUsd(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="row g-2">
                <div className="col-6">
                  <label className="form-label small text-secondary">Oylik UZS (so&apos;m)</label>
                  <input
                    type="number"
                    className="linear-input w-100 font-monospace"
                    value={Math.round(newPlanPriceMUzs / 100)}
                    onChange={(e) => setNewPlanPriceMUzs(Number(e.target.value) * 100)}
                  />
                </div>
                <div className="col-6">
                  <label className="form-label small text-secondary">Yillik UZS (so&apos;m)</label>
                  <input
                    type="number"
                    className="linear-input w-100 font-monospace"
                    value={Math.round(newPlanPriceYUzs / 100)}
                    onChange={(e) => setNewPlanPriceYUzs(Number(e.target.value) * 100)}
                  />
                </div>
              </div>

              <div className="d-flex align-items-center gap-3 pt-2">
                <label className="d-flex align-items-center gap-2 small text-primary m-0 cursor-pointer">
                  <input type="checkbox" checked={newPlanIsPublic} onChange={(e) => setNewPlanIsPublic(e.target.checked)} />
                  <span>Public qilib chiqarish</span>
                </label>
                <label className="d-flex align-items-center gap-2 small text-primary m-0 cursor-pointer">
                  <input type="checkbox" checked={newPlanIsFeatured} onChange={(e) => setNewPlanIsFeatured(e.target.checked)} />
                  <span>Tavsiya etilgan (Featured)</span>
                </label>
              </div>
            </div>

            <div className="d-flex align-items-center justify-content-end gap-2 pt-3 border-top mt-4">
              <Button variant="secondary" size="sm" onClick={() => setShowCreatePlanModal(false)}>
                Bekor Qilish
              </Button>
              <Button variant="primary" size="sm" loading={creatingPlan} onClick={handleCreateNewPlan}>
                Tarifni Yaratish
              </Button>
            </div>
          </div>
        </div>
      )}

      {showScheduleModal && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
          style={{ backgroundColor: "rgba(0,0,0,0.7)", zIndex: 1050, backdropFilter: "blur(4px)" }}
        >
          <div className="linear-card p-4 rounded-3 w-100 shadow-lg" style={{ maxWidth: "540px", maxHeight: "90vh", overflowY: "auto" }}>
            <div className="d-flex align-items-center justify-content-between pb-3 border-bottom mb-3">
              <div className="d-flex align-items-center gap-2">
                <IconClock size={18} className="text-primary" />
                <h4 className="fw-bold text-primary mb-0">Kelajakdagi Narx O&apos;zgarishini Rejalashtirish</h4>
              </div>
              <button type="button" className="btn btn-link text-secondary p-0" aria-label="Yopish" onClick={() => setShowScheduleModal(false)}>
                <IconX size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="form-label small text-secondary">Tarif</label>
                <select className="linear-input w-100" value={schedulePlanCode} onChange={(e) => setSchedulePlanCode(e.target.value)}>
                  {plans.length > 0 ? (
                    plans.map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.name} ({p.code.toUpperCase()})
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="start">START</option>
                      <option value="pro">PRO</option>
                      <option value="ultra">ULTRA</option>
                    </>
                  )}
                </select>
              </div>

              <div>
                <label className="form-label small text-secondary">To&apos;lov Davri</label>
                <select
                  className="linear-input w-100"
                  value={schedulePeriod}
                  onChange={(e) => setSchedulePeriod(e.target.value as SchedulePeriodType)}
                >
                  <option value="MEGA_DISCOUNT_7D">7 Kunlik Mega Chegirma (Promotional)</option>
                  <option value="MONTHLY">Oylik To&apos;lov (Monthly)</option>
                  <option value="YEARLY">Yillik To&apos;lov (Yearly)</option>
                </select>
              </div>

              <div>
                <label className="form-label small text-secondary">Yangi Narx (UZS so&apos;mda)</label>
                <input
                  type="number"
                  className="linear-input w-100 font-monospace"
                  value={scheduleNewPriceUzs}
                  onChange={(e) => setScheduleNewPriceUzs(Number(e.target.value))}
                />
                <span className="small text-secondary" style={{ fontSize: "0.72rem" }}>
                  TezCheck to&apos;lov tizimiga tiyinda yuboriladi: {scheduleNewPriceUzs * 100} tiyin
                </span>
              </div>

              <div>
                <label className="form-label small text-secondary">Kuchga Kirish Sanasi (Ixtiyoriy kelajak sana)</label>
                <input
                  type="datetime-local"
                  className="linear-input w-100"
                  value={scheduleEffectiveAt}
                  onChange={(e) => setScheduleEffectiveAt(e.target.value)}
                />
                <span className="small text-secondary" style={{ fontSize: "0.72rem" }}>
                  Bo&apos;sh qoldirilsa, darhol kuchga kiradi va audit tarixiga yoziladi.
                </span>
              </div>

              <div>
                <label className="form-label small text-secondary">O&apos;zgartirish Sababi (Majburiy Audit Qaydi)</label>
                <input
                  type="text"
                  className="linear-input w-100"
                  placeholder="Masalan: 2026 Q4 rejalashtirilgan inflyatsiya indeksi"
                  value={scheduleReason}
                  onChange={(e) => setScheduleReason(e.target.value)}
                />
              </div>
            </div>

            <div className="d-flex align-items-center justify-content-end gap-2 pt-3 border-top mt-4">
              <Button variant="secondary" size="sm" onClick={() => setShowScheduleModal(false)}>
                Bekor Qilish
              </Button>
              <Button variant="primary" size="sm" loading={schedulingPrice} onClick={handleSchedulePriceChange}>
                Rejalashtirish va Auditga Saqlash
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
