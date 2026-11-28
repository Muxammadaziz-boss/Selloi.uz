"use client";

import React, { useState } from "react";
import { IconBuildingSkyscraper, IconPlus, IconTrash, IconX } from "@tabler/icons-react";
import { Card, CardHeader, CardTitle } from "../../ui/Card";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { ConfirmModal } from "../../ui/ConfirmModal";
import { fetchApi } from "../../../lib/api";
import { getErrorMessage } from "../../../lib/dashboardApi";
import type { CustomerOffer, OwnerPlan } from "./pricingTypes";

interface PricingOffersSectionProps {
  organizations: Array<{ id: number; name: string; slug: string }>;
  plans: OwnerPlan[];
  selectedCustomerOrgId: number;
  setSelectedCustomerOrgId: (id: number) => void;
  customerOffers: CustomerOffer[];
  loadingOffers: boolean;
  offersError: string;
  onReloadOffers: (orgId: number) => Promise<void>;
  onReloadPlans: () => Promise<void>;
  onFeedback: (type: "success" | "error", message: string) => void;
}

export function PricingOffersSection({
  organizations,
  plans,
  selectedCustomerOrgId,
  setSelectedCustomerOrgId,
  customerOffers,
  loadingOffers,
  offersError,
  onReloadOffers,
  onReloadPlans,
  onFeedback,
}: PricingOffersSectionProps) {
  const [customerSearch, setCustomerSearch] = useState("");
  const [showCreateOfferModal, setShowCreateOfferModal] = useState(false);

  const [offerPlanCode, setOfferPlanCode] = useState("pro");
  const [offerBillingInterval, setOfferBillingInterval] = useState<"monthly" | "yearly">("monthly");
  const [offerCurrency, setOfferCurrency] = useState<"USD" | "UZS">("USD");
  const [offerDiscountType, setOfferDiscountType] = useState<"percentage" | "fixed_amount" | "custom_price">("percentage");
  const [offerDiscountValue, setOfferDiscountValue] = useState<number>(20);
  const [offerStartsAt, setOfferStartsAt] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [offerExpiresAt, setOfferExpiresAt] = useState<string>(() => new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
  const [offerNotes, setOfferNotes] = useState("");
  const [offerSupersede, setOfferSupersede] = useState(true);
  const [creatingOffer, setCreatingOffer] = useState(false);
  const [confirmRevokeOfferId, setConfirmRevokeOfferId] = useState<number | null>(null);
  const [revokingOffer, setRevokingOffer] = useState(false);

  const filteredOrgs = organizations.filter(
    (o) =>
      o.name.toLowerCase().includes(customerSearch.toLowerCase()) ||
      o.slug.toLowerCase().includes(customerSearch.toLowerCase())
  );

  const handleCreateCustomerOffer = async () => {
    if (!selectedCustomerOrgId) {
      onFeedback("error", "Iltimos, avval do'konni tanlang");
      return;
    }
    setCreatingOffer(true);
    try {
      await fetchApi(`/api/platform/customers/${selectedCustomerOrgId}/pricing`, {
        method: "POST",
        body: JSON.stringify({
          plan_code: offerPlanCode,
          billing_interval: offerBillingInterval,
          currency: offerCurrency,
          discount_type: offerDiscountType,
          discount_value: Number(offerDiscountValue),
          starts_at: new Date(offerStartsAt).toISOString(),
          expires_at: new Date(offerExpiresAt + "T23:59:59Z").toISOString(),
          notes: offerNotes.trim() || undefined,
          supersede_existing: offerSupersede,
        }),
      });
      onFeedback("success", "Individual narx taklifi muvaffaqiyatli saqlandi!");
      setShowCreateOfferModal(false);
      setOfferNotes("");
      await onReloadOffers(selectedCustomerOrgId);
      await onReloadPlans();
    } catch (err) {
      onFeedback("error", getErrorMessage(err, "Individual taklif yaratishda xatolik"));
    } finally {
      setCreatingOffer(false);
    }
  };

  const executeRevokeOffer = async () => {
    if (confirmRevokeOfferId === null) return;
    setRevokingOffer(true);
    try {
      await fetchApi(`/api/platform/customers/${selectedCustomerOrgId}/pricing/${confirmRevokeOfferId}`, {
        method: "DELETE",
      });
      setConfirmRevokeOfferId(null);
      onFeedback("success", "Individual taklif bekor qilindi (revoked)");
      await onReloadOffers(selectedCustomerOrgId);
      await onReloadPlans();
    } catch (err) {
      setConfirmRevokeOfferId(null);
      onFeedback("error", getErrorMessage(err, "Taklifni bekor qilishda xatolik"));
    } finally {
      setRevokingOffer(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div>
          <h3 className="fs-3 fw-bold text-primary mb-1">Mijoz Individual Narx Takliflari</h3>
          <p className="text-secondary small mb-0">
            Muayyan tashkilotga berilgan individual chegirmalar server darajasida tekshiriladi va anti-stacking qoidasi bo&apos;yicha qo&apos;llanadi.
          </p>
        </div>
        <Button variant="primary" size="sm" icon={<IconPlus size={15} />} onClick={() => setShowCreateOfferModal(true)}>
          Yangi Chegirma Belgilash
        </Button>
      </div>

      <div
        className="p-3 rounded-3 border d-flex flex-wrap align-items-center gap-3"
        style={{ backgroundColor: "var(--bg-surface-elevated)", borderColor: "var(--border-subtle)" }}
      >
        <div className="d-flex align-items-center gap-2">
          <IconBuildingSkyscraper size={18} style={{ color: "var(--accent)" }} />
          <span className="small fw-semibold text-primary">Do&apos;konni Tanlang:</span>
        </div>
        <div style={{ minWidth: "180px" }}>
          <input
            type="text"
            className="linear-input"
            placeholder="Do'kon qidirish..."
            value={customerSearch}
            onChange={(e) => setCustomerSearch(e.target.value)}
          />
        </div>
        <div style={{ minWidth: "240px" }}>
          <select
            className="linear-input w-100"
            value={selectedCustomerOrgId}
            onChange={(e) => setSelectedCustomerOrgId(Number(e.target.value))}
          >
            {(filteredOrgs.length > 0 ? filteredOrgs : organizations).map((org) => (
              <option key={org.id} value={org.id}>
                #{org.id} {org.name} ({org.slug})
              </option>
            ))}
          </select>
        </div>
        <Badge variant="accent">{customerOffers.length} ta mavjud taklif</Badge>
      </div>

      {offersError && <div className="p-3 rounded-3 bg-danger bg-opacity-10 text-danger small">{offersError}</div>}

      <Card>
        <CardHeader actions={<Badge variant="accent">Anti-Stacking Protected</Badge>}>
          <CardTitle>Mijoz Takliflari Tarixi</CardTitle>
        </CardHeader>
        <div className="table-responsive">
          <table className="linear-table">
            <thead>
              <tr>
                <th>Tarif</th>
                <th>Interval</th>
                <th>Valyuta</th>
                <th>Chegirma Turi</th>
                <th>Qiymati</th>
                <th>Amal Qilish Muddati</th>
                <th>Holati</th>
                <th>Izoh</th>
                <th className="text-end">Harakat</th>
              </tr>
            </thead>
            <tbody>
              {loadingOffers ? (
                [...Array(3)].map((_, idx) => (
                  <tr key={`skel-offer-${idx}`}>
                    <td colSpan={9}>
                      <div className="skeleton-shimmer skeleton-text w-100" style={{ height: "16px" }} />
                    </td>
                  </tr>
                ))
              ) : customerOffers.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-5 text-secondary">
                    Ushbu do&apos;konga hali individual chegirma belgilanmagan.
                  </td>
                </tr>
              ) : (
                customerOffers.map((offer) => (
                  <tr key={offer.id}>
                    <td>
                      <span className="fw-bold font-monospace text-primary">{offer.plan_code.toUpperCase()}</span>
                    </td>
                    <td>
                      <span className="small text-secondary text-capitalize">
                        {offer.billing_interval === "monthly" ? "Oylik" : "Yillik"}
                      </span>
                    </td>
                    <td>
                      <Badge variant="default">{offer.currency}</Badge>
                    </td>
                    <td>
                      <span className="small text-secondary font-monospace">
                        {offer.discount_type === "percentage"
                          ? "Foiz chegirma"
                          : offer.discount_type === "fixed_amount"
                          ? "Qat'iy chegirma"
                          : "Maxsus narx"}
                      </span>
                    </td>
                    <td>
                      <span className="fw-bold text-success font-monospace">{offer.discount_formatted}</span>
                    </td>
                    <td>
                      <span className="small text-secondary font-monospace">
                        {offer.starts_at.slice(0, 10)} - {offer.expires_at.slice(0, 10)}
                      </span>
                    </td>
                    <td>
                      <Badge
                        variant={offer.status === "active" ? "success" : offer.status === "superseded" ? "warning" : "danger"}
                      >
                        {offer.status}
                      </Badge>
                    </td>
                    <td>
                      <span className="small text-secondary">{offer.notes || "-"}</span>
                    </td>
                    <td className="text-end">
                      {offer.status === "active" && (
                        <Button
                          variant="danger"
                          size="sm"
                          icon={<IconTrash size={14} />}
                          onClick={() => setConfirmRevokeOfferId(offer.id)}
                        >
                          Bekor qilish
                        </Button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {showCreateOfferModal && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
          style={{ backgroundColor: "rgba(0,0,0,0.7)", zIndex: 1050, backdropFilter: "blur(4px)" }}
        >
          <div className="linear-card p-4 rounded-3 w-100 shadow-lg" style={{ maxWidth: "540px", maxHeight: "90vh", overflowY: "auto" }}>
            <div className="d-flex align-items-center justify-content-between pb-3 border-bottom mb-3">
              <h4 className="fw-bold text-primary mb-0">Yangi Individual Chegirma Belgilash</h4>
              <button
                type="button"
                className="btn btn-link text-secondary p-0"
                aria-label="Yopish"
                onClick={() => setShowCreateOfferModal(false)}
              >
                <IconX size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <div className="row g-2">
                <div className="col-6">
                  <label className="form-label small text-secondary">Tarif</label>
                  <select className="linear-input w-100" value={offerPlanCode} onChange={(e) => setOfferPlanCode(e.target.value)}>
                    {plans.map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.name} ({p.code.toUpperCase()})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-6">
                  <label className="form-label small text-secondary">To&apos;lov Davri</label>
                  <select
                    className="linear-input w-100"
                    value={offerBillingInterval}
                    onChange={(e) => setOfferBillingInterval(e.target.value as "monthly" | "yearly")}
                  >
                    <option value="monthly">Oylik (monthly)</option>
                    <option value="yearly">Yillik (yearly)</option>
                  </select>
                </div>
              </div>

              <div className="row g-2">
                <div className="col-6">
                  <label className="form-label small text-secondary">Valyuta</label>
                  <select
                    className="linear-input w-100"
                    value={offerCurrency}
                    onChange={(e) => setOfferCurrency(e.target.value as "USD" | "UZS")}
                  >
                    <option value="USD">USD ($)</option>
                    <option value="UZS">UZS (so&apos;m)</option>
                  </select>
                </div>
                <div className="col-6">
                  <label className="form-label small text-secondary">Chegirma Turi</label>
                  <select
                    className="linear-input w-100"
                    value={offerDiscountType}
                    onChange={(e) => setOfferDiscountType(e.target.value as "percentage" | "fixed_amount" | "custom_price")}
                  >
                    <option value="percentage">Foiz (%) Chegirma</option>
                    <option value="fixed_amount">Qat&apos;iy Chegirma (Minor Units)</option>
                    <option value="custom_price">Maxsus Shaxsiy Narx (Minor Units)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="form-label small text-secondary">
                  Chegirma Qiymati{" "}
                  {offerDiscountType === "percentage"
                    ? "(masalan: 20 bo'lsa 20%)"
                    : offerCurrency === "USD"
                    ? "(tsentlarda: $15 chegirma = 1500 tsent)"
                    : "(tiyinda: 100,000 so'm = 10000000 tiyin)"}
                </label>
                <input
                  type="number"
                  className="linear-input w-100 font-monospace"
                  value={offerDiscountValue}
                  onChange={(e) => setOfferDiscountValue(Number(e.target.value))}
                />
              </div>

              <div className="row g-2">
                <div className="col-6">
                  <label className="form-label small text-secondary">Boshlanish Sanasi</label>
                  <input type="date" className="linear-input w-100" value={offerStartsAt} onChange={(e) => setOfferStartsAt(e.target.value)} />
                </div>
                <div className="col-6">
                  <label className="form-label small text-secondary">Tugash Sanasi</label>
                  <input type="date" className="linear-input w-100" value={offerExpiresAt} onChange={(e) => setOfferExpiresAt(e.target.value)} />
                </div>
              </div>

              <div>
                <label className="form-label small text-secondary">Izoh (Admin Notes)</label>
                <input
                  type="text"
                  className="linear-input w-100"
                  placeholder="Masalan: VIP hamkor yoki sinov muddati uchun maxsus kelishuv"
                  value={offerNotes}
                  onChange={(e) => setOfferNotes(e.target.value)}
                />
              </div>

              <div className="p-2.5 rounded-2 border" style={{ backgroundColor: "var(--bg-canvas)", borderColor: "var(--border-subtle)" }}>
                <label className="d-flex align-items-center gap-2 small text-primary m-0 cursor-pointer">
                  <input type="checkbox" checked={offerSupersede} onChange={(e) => setOfferSupersede(e.target.checked)} />
                  <span>Mavjud faol taklif bo&apos;lsa uni almashtirish (Supersede)</span>
                </label>
              </div>
            </div>

            <div className="d-flex align-items-center justify-content-end gap-2 pt-3 border-top mt-4">
              <Button variant="secondary" size="sm" onClick={() => setShowCreateOfferModal(false)}>
                Bekor Qilish
              </Button>
              <Button variant="primary" size="sm" loading={creatingOffer} onClick={handleCreateCustomerOffer}>
                Taklifni Tasdiqlash
              </Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={confirmRevokeOfferId !== null}
        onClose={() => setConfirmRevokeOfferId(null)}
        onConfirm={executeRevokeOffer}
        title="Individual taklifni bekor qilish"
        message="Ushbu individual taklifni bekor qilishga ishonchingiz komilmi?"
        confirmText="Ha, bekor qilish"
        cancelText="Qoldirish"
        variant="danger"
        loading={revokingOffer}
      />
    </div>
  );
}
