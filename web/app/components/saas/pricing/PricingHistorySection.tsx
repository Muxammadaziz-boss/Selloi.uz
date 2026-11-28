"use client";

import React from "react";
import { Card, CardHeader, CardTitle } from "../../ui/Card";
import { Badge } from "../../ui/Badge";
import type { PriceHistoryEntry, PricingAuditEntry } from "./pricingTypes";

interface PricingHistorySectionProps {
  historyList: PriceHistoryEntry[];
  auditList: PricingAuditEntry[];
  loadingHistory: boolean;
}

export function PricingHistorySection({ historyList, auditList, loadingHistory }: PricingHistorySectionProps) {
  return (
    <div className="space-y-4">
      <div className="d-flex align-items-center justify-content-between">
        <div>
          <h3 className="fs-3 fw-bold text-primary mb-1">Narxlar Tarixi va Audit Jurnali</h3>
          <p className="text-secondary small mb-0">
            Tariflar va mijoz chegirmalariga kiritilgan barcha o&apos;zgarishlar o&apos;chmas xronologik jurnalga yozib boriladi.
          </p>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-12 col-lg-6">
          <Card>
            <CardHeader actions={<Badge variant="accent">{historyList.length} ta yozuv</Badge>}>
              <CardTitle>Global Narx O&apos;zgarishlari Tarixi</CardTitle>
            </CardHeader>
            <div className="table-responsive" style={{ maxHeight: "420px" }}>
              <table className="linear-table">
                <thead>
                  <tr>
                    <th>Tarif</th>
                    <th>Oylik / Yillik ($)</th>
                    <th>Oylik (UZS)</th>
                    <th>Sababi</th>
                    <th>Sana</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingHistory ? (
                    [...Array(3)].map((_, idx) => (
                      <tr key={`skel-h-${idx}`}>
                        <td colSpan={5}>
                          <div className="skeleton-shimmer skeleton-text w-100" style={{ height: "16px" }} />
                        </td>
                      </tr>
                    ))
                  ) : historyList.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center py-4 text-secondary">
                        Narxlar o&apos;zgarishi tarixi hozircha bo&apos;sh
                      </td>
                    </tr>
                  ) : (
                    historyList.map((h) => {
                      const monthlyUzsDisplay =
                        typeof h.price_monthly_uzs === "number" && h.price_monthly_uzs > 0
                          ? `${Math.round(h.price_monthly_uzs / 100).toLocaleString("uz-UZ")} so'm`
                          : typeof h.new_price_uzs === "number" && h.new_price_uzs > 0
                          ? `${h.new_price_uzs.toLocaleString("uz-UZ")} so'm`
                          : "-";
                      const usdDisplay =
                        typeof h.price_monthly_cents === "number" && h.price_monthly_cents > 0
                          ? `$${h.price_monthly_cents / 100} / $${(h.price_yearly_cents || 0) / 100}`
                          : h.billing_period || "-";
                      return (
                        <tr key={h.id}>
                          <td>
                            <span className="fw-bold font-monospace text-primary">{(h.plan_code || "PLAN").toUpperCase()}</span>
                          </td>
                          <td>
                            <span className="small text-primary font-monospace">{usdDisplay}</span>
                          </td>
                          <td>
                            <span className="small text-secondary font-monospace">{monthlyUzsDisplay}</span>
                          </td>
                          <td>
                            <span className="small text-secondary">{h.change_reason || "-"}</span>
                          </td>
                          <td>
                            <span className="small text-secondary font-monospace">
                              {h.effective_from ? h.effective_from.slice(0, 10) : "-"}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        <div className="col-12 col-lg-6">
          <Card>
            <CardHeader actions={<Badge variant="accent">{auditList.length} ta yozuv</Badge>}>
              <CardTitle>Narxlar Audit Jurnali</CardTitle>
            </CardHeader>
            <div className="table-responsive" style={{ maxHeight: "420px" }}>
              <table className="linear-table">
                <thead>
                  <tr>
                    <th>Harakat</th>
                    <th>Resurs</th>
                    <th>Tashkilot</th>
                    <th>Vaqti</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingHistory ? (
                    [...Array(3)].map((_, idx) => (
                      <tr key={`skel-a-${idx}`}>
                        <td colSpan={4}>
                          <div className="skeleton-shimmer skeleton-text w-100" style={{ height: "16px" }} />
                        </td>
                      </tr>
                    ))
                  ) : auditList.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center py-4 text-secondary">
                        Audit yozuvlari topilmadi
                      </td>
                    </tr>
                  ) : (
                    auditList.map((a) => (
                      <tr key={a.id}>
                        <td>
                          <Badge variant="default">{a.action}</Badge>
                        </td>
                        <td>
                          <span className="small text-secondary font-monospace">
                            {a.resource} #{a.resource_id}
                          </span>
                        </td>
                        <td>
                          <span className="small text-secondary">{a.organization_id ? `#${a.organization_id}` : "Global"}</span>
                        </td>
                        <td>
                          <span className="small text-secondary font-monospace">
                            {a.created_at ? a.created_at.slice(0, 19).replace("T", " ") : "-"}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
