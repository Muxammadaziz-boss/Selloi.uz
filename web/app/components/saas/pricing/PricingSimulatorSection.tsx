"use client";

import React, { useEffect, useState } from "react";
import { IconInfoCircle, IconPlayerPlay } from "@tabler/icons-react";
import { Card, CardHeader, CardTitle, CardContent } from "../../ui/Card";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { fetchApi } from "../../../lib/api";
import { getErrorMessage } from "../../../lib/dashboardApi";
import type { OwnerPlan, PricingSimulationResult, PricingSimulationTraceStep } from "./pricingTypes";

interface PricingSimulatorSectionProps {
  organizations: Array<{ id: number; name: string; slug: string }>;
  plans: OwnerPlan[];
}

export function PricingSimulatorSection({ organizations, plans }: PricingSimulatorSectionProps) {
  const [simOrgId, setSimOrgId] = useState<number>(organizations[0]?.id || 1);
  const [simPlanCode, setSimPlanCode] = useState("pro");
  const [simInterval, setSimInterval] = useState<"monthly" | "yearly">("monthly");
  const [simCurrency, setSimCurrency] = useState<"USD" | "UZS">("USD");
  const [simResult, setSimResult] = useState<PricingSimulationResult | null>(null);
  const [simulating, setSimulating] = useState(false);
  const [simError, setSimError] = useState("");

  useEffect(() => {
    if (organizations.length > 0 && !organizations.some((o) => o.id === simOrgId)) {
      setSimOrgId(organizations[0].id);
    }
  }, [organizations, simOrgId]);

  const handleRunSimulator = async () => {
    setSimulating(true);
    setSimError("");
    setSimResult(null);
    try {
      const data = await fetchApi<{ success: boolean; simulation: PricingSimulationResult }>(
        "/api/platform/pricing/preview-resolution",
        {
          method: "POST",
          body: JSON.stringify({
            customer_id: Number(simOrgId),
            plan_code: simPlanCode,
            billing_interval: simInterval,
            currency: simCurrency,
          }),
        }
      );
      if (data && data.simulation) {
        setSimResult(data.simulation);
      }
    } catch (err) {
      setSimError(getErrorMessage(err, "Simulyatsiyada xatolik yuz berdi"));
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="d-flex align-items-center justify-content-between">
        <div>
          <h3 className="fs-3 fw-bold text-primary mb-1">Narx Hisoblash Simulyatori</h3>
          <p className="text-secondary small mb-0">
            Backend Pricing Resolution Engine algoritmini haqiqiy mijoz va tarif kombinatsiyasida xavfsiz sinab ko&apos;ring.
          </p>
        </div>
      </div>

      <div className="p-3 rounded-3 bg-warning bg-opacity-10 border border-warning border-opacity-25 d-flex align-items-center gap-2.5">
        <IconInfoCircle size={20} className="text-warning flex-shrink-0" />
        <div className="small text-warning">
          <strong>SIMULYATSIYA REJIMI (NON-BILLABLE DRY-RUN):</strong> Ushbu kalkulyator faqatgina hisoblash bosqichlari va
          chegirma qoidalarini tekshirish uchun mo&apos;ljallangan. Hech qanday obuna yoki to&apos;lov o&apos;zgarishi sodir bo&apos;lmaydi.
        </div>
      </div>

      <Card>
        <CardHeader actions={<Badge variant="warning">Dry-Run Test</Badge>}>
          <CardTitle>Simulyatsiya Parametrlari</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="row g-3">
            <div className="col-12 col-md-3">
              <label className="form-label small text-secondary">Tashkilot / Do&apos;kon</label>
              <select className="linear-input w-100" value={simOrgId} onChange={(e) => setSimOrgId(Number(e.target.value))}>
                {organizations.map((org) => (
                  <option key={org.id} value={org.id}>
                    #{org.id} {org.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-12 col-md-3">
              <label className="form-label small text-secondary">Tarif</label>
              <select className="linear-input w-100" value={simPlanCode} onChange={(e) => setSimPlanCode(e.target.value)}>
                {plans.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.name} ({p.code.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>
            <div className="col-12 col-md-3">
              <label className="form-label small text-secondary">To&apos;lov Davri</label>
              <select
                className="linear-input w-100"
                value={simInterval}
                onChange={(e) => setSimInterval(e.target.value as "monthly" | "yearly")}
              >
                <option value="monthly">Oylik (monthly)</option>
                <option value="yearly">Yillik (yearly)</option>
              </select>
            </div>
            <div className="col-12 col-md-3">
              <label className="form-label small text-secondary">Valyuta</label>
              <select
                className="linear-input w-100"
                value={simCurrency}
                onChange={(e) => setSimCurrency(e.target.value as "USD" | "UZS")}
              >
                <option value="USD">USD ($)</option>
                <option value="UZS">UZS (so&apos;m)</option>
              </select>
            </div>
          </div>

          <div className="pt-3 border-top mt-3 d-flex justify-content-end">
            <Button variant="primary" icon={<IconPlayerPlay size={16} />} loading={simulating} onClick={handleRunSimulator}>
              Simulyatsiyani Ishga Tushirish
            </Button>
          </div>
        </CardContent>
      </Card>

      {simError && <div className="p-3 rounded-3 bg-danger bg-opacity-10 text-danger small">{simError}</div>}

      {simResult &&
        (() => {
          const calc = simResult.calculation || {
            catalog_base_price_formatted:
              simResult.currency === "UZS"
                ? `${Math.round((simResult.catalog_base_price || 0) / 100).toLocaleString("uz-UZ")} so'm`
                : `$${((simResult.catalog_base_price || 0) / 100).toFixed(2)}`,
            discount_amount_formatted:
              simResult.currency === "UZS"
                ? `${Math.round((simResult.discount_amount || 0) / 100).toLocaleString("uz-UZ")} so'm`
                : `$${((simResult.discount_amount || 0) / 100).toFixed(2)}`,
            effective_price_formatted: simResult.effective_price_formatted || "-",
            price_source: simResult.price_source || "global_catalog",
            renewal_policy:
              simResult.will_change_on_renewal !== undefined
                ? {
                    will_change_on_renewal: Boolean(simResult.will_change_on_renewal),
                    explanation: simResult.will_change_on_renewal
                      ? "Keyingi davrda narx standart katalogga qaytadi."
                      : "Keyingi davrda joriy narx saqlanadi.",
                  }
                : null,
          };
          const steps: PricingSimulationTraceStep[] =
            Array.isArray(simResult.trace) && simResult.trace.length > 0
              ? simResult.trace
              : Array.isArray(simResult.calculation_trace)
              ? simResult.calculation_trace.map((line, i) => ({
                  step: i + 1,
                  action: `Bosqich ${i + 1}`,
                  outcome: line,
                }))
              : [];

          return (
            <div className="space-y-3">
              <div className="row g-3">
                <div className="col-12 col-md-4">
                  <div className="linear-card p-3.5">
                    <div className="text-secondary small fw-bold text-uppercase mb-1" style={{ fontSize: "0.72rem" }}>
                      Katalog Asosiy Narxi
                    </div>
                    <div className="fs-2 fw-bold font-monospace text-primary">{calc.catalog_base_price_formatted}</div>
                    <span className="small text-secondary">Standart global narx</span>
                  </div>
                </div>
                <div className="col-12 col-md-4">
                  <div className="linear-card p-3.5">
                    <div className="text-secondary small fw-bold text-uppercase mb-1" style={{ fontSize: "0.72rem" }}>
                      Qo&apos;llangan Chegirma
                    </div>
                    <div className="fs-2 fw-bold font-monospace text-success">{calc.discount_amount_formatted}</div>
                    <span className="small text-secondary">Manba: {calc.price_source}</span>
                  </div>
                </div>
                <div className="col-12 col-md-4">
                  <div className="linear-card p-3.5" style={{ borderColor: "var(--accent-border)" }}>
                    <div className="text-secondary small fw-bold text-uppercase mb-1" style={{ fontSize: "0.72rem" }}>
                      Yakuniy To&apos;lov Miqdori
                    </div>
                    <div className="fs-2 fw-bold font-monospace text-primary">{calc.effective_price_formatted}</div>
                    <span className="small text-secondary">
                      Valyuta: {simResult.currency} ({simResult.billing_interval})
                    </span>
                  </div>
                </div>
              </div>

              <Card>
                <CardHeader actions={<Badge variant="accent">Server Engine Trace</Badge>}>
                  <CardTitle>Bosqichma-bosqich Hisoblash Izohi</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="d-flex flex-column gap-2 mb-4">
                    {steps.map((step, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-2 d-flex flex-wrap align-items-center justify-content-between gap-2 border"
                        style={{ backgroundColor: "var(--bg-canvas)", borderColor: "var(--border-subtle)" }}
                      >
                        <div className="d-flex align-items-center gap-2">
                          <span
                            className="badge rounded-circle p-1 d-flex align-items-center justify-content-center"
                            style={{ width: "22px", height: "22px", backgroundColor: "var(--accent)", color: "#ffffff" }}
                          >
                            {step.step}
                          </span>
                          <span className="fw-semibold text-primary small">{step.action}</span>
                        </div>
                        <span className="small text-secondary">{step.outcome}</span>
                      </div>
                    ))}
                  </div>

                  {calc.renewal_policy && (
                    <div
                      className="p-3 rounded-2 border"
                      style={{
                        backgroundColor: calc.renewal_policy.will_change_on_renewal
                          ? "var(--warning-subtle)"
                          : "var(--success-subtle)",
                        borderColor: calc.renewal_policy.will_change_on_renewal
                          ? "var(--warning-border)"
                          : "var(--success-border)",
                        color: calc.renewal_policy.will_change_on_renewal ? "var(--warning-text)" : "var(--success-text)",
                      }}
                    >
                      <div className="fw-bold small mb-1">Navbatdagi Yangilanish Siyosati:</div>
                      <div className="small">{calc.renewal_policy.explanation}</div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          );
        })()}
    </div>
  );
}
