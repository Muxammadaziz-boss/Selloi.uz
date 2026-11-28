"use client";

import React from "react";
import { IconDownload } from "@tabler/icons-react";
import { Card, CardHeader, CardTitle } from "../../ui/Card";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import type { OrganizationProfitability, PlatformFinancialMetrics } from "../../../lib/dashboardApi";

interface PlatformUsageViewProps {
  metrics: PlatformFinancialMetrics | null;
  organizations: OrganizationProfitability[];
  onExportCsv: () => void;
}

export function PlatformUsageView({ metrics, organizations, onExportCsv }: PlatformUsageViewProps) {
  return (
    <div className="d-flex flex-column gap-3">
      <div className="row g-3">
        <div className="col-12 col-md-4">
          <div className="linear-card p-3.5 h-100">
            <div className="d-flex align-items-center justify-content-between mb-2">
              <span className="text-secondary small fw-bold text-uppercase" style={{ fontSize: "0.72rem" }}>
                Jami Hisoblangan AI Xarajat
              </span>
              <Badge variant="warning">Bu oy</Badge>
            </div>
            <div className="fs-2 fw-bold font-monospace mb-1" style={{ color: "var(--warning-text)" }}>
              ${metrics?.total_ai_cost_usd?.toFixed(4) || "0.0000"}
            </div>
            <p className="text-secondary small mb-0">
              Oylik marja: <strong style={{ color: "var(--success-text)" }}>{metrics?.gross_margin_percent?.toFixed(1) || "100"}%</strong>
            </p>
          </div>
        </div>
        <div className="col-12 col-md-4">
          <div className="linear-card p-3.5 h-100">
            <div className="d-flex align-items-center justify-content-between mb-2">
              <span className="text-secondary small fw-bold text-uppercase" style={{ fontSize: "0.72rem" }}>
                Jami AI Xabarlari
              </span>
              <Badge variant="info">LLM</Badge>
            </div>
            <div className="fs-2 fw-bold font-monospace mb-1 text-primary">
              {metrics?.total_ai_messages_this_month?.toLocaleString() || "0"} ta
            </div>
            <p className="text-secondary small mb-0">
              O&apos;rtacha 1 xabar narxi:{" "}
              <strong className="font-monospace" style={{ color: "var(--info-text)" }}>
                $
                {metrics && metrics.total_ai_messages_this_month > 0
                  ? (metrics.total_ai_cost_usd / metrics.total_ai_messages_this_month).toFixed(5)
                  : "0.00000"}
              </strong>
            </p>
          </div>
        </div>
        <div className="col-12 col-md-4">
          <div className="linear-card p-3.5 h-100">
            <div className="d-flex align-items-center justify-content-between mb-2">
              <span className="text-secondary small fw-bold text-uppercase" style={{ fontSize: "0.72rem" }}>
                Jami Suhbatlar
              </span>
              <Badge variant="accent">{organizations.length} do&apos;kon</Badge>
            </div>
            <div className="fs-2 fw-bold font-monospace mb-1 text-primary">
              {organizations.reduce((acc, o) => acc + (o.conversations_count || 0), 0).toLocaleString()} ta
            </div>
            <p className="text-secondary small mb-0">
              Oylik daromad (MRR): <strong className="font-monospace" style={{ color: "var(--success-text)" }}>${metrics?.mrr_usd?.toFixed(2) || "0.00"}</strong>
            </p>
          </div>
        </div>
      </div>

      <Card>
        <CardHeader
          actions={
            <div className="d-flex align-items-center gap-2">
              <Button variant="secondary" size="sm" icon={<IconDownload size={14} />} onClick={onExportCsv}>
                CSV Yuklash
              </Button>
              <Badge variant="accent">{organizations.length} ta do&apos;kon</Badge>
            </div>
          }
        >
          <CardTitle>Do&apos;konlar Kesimida AI Xarajati va Daromad</CardTitle>
        </CardHeader>
        <div className="table-responsive">
          <table className="linear-table">
            <thead>
              <tr>
                <th>Do&apos;kon</th>
                <th>Tarif</th>
                <th>Suhbatlar</th>
                <th>Oylik Daromad</th>
                <th>AI Xarajati</th>
                <th>Marja</th>
                <th>Rentabellik</th>
              </tr>
            </thead>
            <tbody>
              {organizations.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-4 text-secondary">
                    Ma&apos;lumotlar topilmadi
                  </td>
                </tr>
              ) : (
                [...organizations]
                  .sort((a, b) => (b.monthly_ai_cost_usd || 0) - (a.monthly_ai_cost_usd || 0))
                  .map((org) => (
                    <tr key={org.id}>
                      <td>
                        <div className="fw-semibold text-primary">{org.name}</div>
                        <div className="text-secondary small font-monospace" style={{ fontSize: "0.72rem" }}>
                          {org.slug}
                        </div>
                      </td>
                      <td><Badge variant="accent">{org.plan.toUpperCase()}</Badge></td>
                      <td className="font-monospace text-secondary small">{org.conversations_count ?? 0} ta</td>
                      <td className="font-monospace fw-bold" style={{ color: "var(--success-text)" }}>${org.monthly_revenue_usd}</td>
                      <td className="font-monospace" style={{ color: "var(--warning-text)" }}>${org.monthly_ai_cost_usd}</td>
                      <td className="font-monospace text-primary small">{org.gross_margin_percent}%</td>
                      <td>
                        <Badge variant={org.is_profitable ? "success" : "danger"}>
                          {org.is_profitable ? "Foydali" : "Zarar"}
                        </Badge>
                      </td>
                    </tr>
                  ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
