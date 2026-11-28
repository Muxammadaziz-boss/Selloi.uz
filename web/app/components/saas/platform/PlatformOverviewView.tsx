"use client";

import React from "react";
import {
  IconArrowRight,
  IconBrandTelegram,
  IconChartBar,
  IconEye,
  IconTrendingUp,
} from "@tabler/icons-react";
import { Card, CardHeader, CardTitle, CardContent } from "../../ui/Card";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { ActivityBarsChart, DonutChart } from "../../ui/Charts";
import type {
  OrganizationProfitability,
  PlatformAuditLog,
  PlatformFinancialMetrics,
  PlatformSubTabId,
  PlatformSystemHealth,
  PlatformUser,
} from "../../../lib/dashboardApi";

export function getAuditActionVariant(action: string): "danger" | "success" | "info" | "warning" | "accent" {
  const a = (action || "").toLowerCase();
  if (a.includes("delete") || a.includes("suspend") || a.includes("revoke")) return "danger";
  if (a.includes("create") || a.includes("activate") || a.includes("completed") || a.includes("appoint")) return "success";
  if (a.includes("subscription") || a.includes("broadcast") || a.includes("report")) return "info";
  if (a.includes("password") || a.includes("status")) return "warning";
  return "accent";
}

interface PlatformOverviewViewProps {
  metrics: PlatformFinancialMetrics | null;
  organizations: OrganizationProfitability[];
  usersList: PlatformUser[];
  systemHealth: PlatformSystemHealth | null;
  auditLogs: PlatformAuditLog[];
  loading: boolean;
  suspendedCount: number;
  botConnectedCount: number;
  telegramUsersCount: number;
  storeChartData: Array<{ label: string; primary: number; secondary: number }>;
  onSwitchSubTab?: (subTab: PlatformSubTabId) => void;
  onInspectStore?: (org: OrganizationProfitability) => void;
  onEnterStore?: (org: OrganizationProfitability) => void;
}

export function PlatformOverviewView({
  metrics,
  organizations,
  usersList,
  systemHealth,
  auditLogs,
  loading,
  suspendedCount,
  botConnectedCount,
  telegramUsersCount,
  storeChartData,
  onSwitchSubTab,
  onInspectStore,
  onEnterStore,
}: PlatformOverviewViewProps) {
  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-3">
        <div className="col-12 col-sm-6 col-lg-3">
          <div className="linear-card p-3.5 h-100 d-flex flex-column justify-content-between" style={{ borderTop: "2px solid var(--success)" }}>
            <div>
              <div className="d-flex align-items-center justify-content-between mb-2">
                <span className="text-secondary small fw-bold text-uppercase" style={{ fontSize: "0.72rem", letterSpacing: "0.04em" }}>
                  Oylik Daromad (MRR)
                </span>
                <Badge variant="success">Real-time</Badge>
              </div>
              {loading ? (
                <div className="skeleton-shimmer skeleton-title w-50 mb-1 mt-1" style={{ height: "28px" }} />
              ) : (
                <div className="fs-2 fw-bold font-monospace mb-1" style={{ color: "var(--success-text)" }}>
                  ${metrics?.mrr_usd?.toFixed(2) || "0.00"}
                </div>
              )}
            </div>
            <div className="text-secondary small mt-2 pt-2 border-top d-flex justify-content-between" style={{ borderColor: "var(--border-subtle)", fontSize: "0.78rem" }}>
              <span>Yillik (ARR):</span>
              <strong className="text-primary font-monospace">${metrics?.arr_usd?.toFixed(2) || "0.00"}</strong>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-3">
          <div className="linear-card p-3.5 h-100 d-flex flex-column justify-content-between" style={{ borderTop: "2px solid var(--accent)" }}>
            <div>
              <div className="d-flex align-items-center justify-content-between mb-2">
                <span className="text-secondary small fw-bold text-uppercase" style={{ fontSize: "0.72rem", letterSpacing: "0.04em" }}>
                  Yalpi Foyda Marjasi
                </span>
                <Badge variant="accent">Margin</Badge>
              </div>
              {loading ? (
                <div className="skeleton-shimmer skeleton-title w-50 mb-1 mt-1" style={{ height: "28px" }} />
              ) : (
                <div className="fs-2 fw-bold font-monospace mb-1 text-primary d-flex align-items-center gap-2">
                  <span>{metrics?.gross_margin_percent?.toFixed(1) || "100"}%</span>
                  <IconTrendingUp size={18} style={{ color: "var(--success)" }} />
                </div>
              )}
            </div>
            <div className="text-secondary small mt-2 pt-2 border-top d-flex justify-content-between" style={{ borderColor: "var(--border-subtle)", fontSize: "0.78rem" }}>
              <span>ARPU / mijoz:</span>
              <strong className="font-monospace" style={{ color: "var(--info-text)" }}>${metrics?.arpu_usd?.toFixed(2) || "0.00"}</strong>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-3">
          <div className="linear-card p-3.5 h-100 d-flex flex-column justify-content-between" style={{ borderTop: "2px solid var(--warning)" }}>
            <div>
              <div className="d-flex align-items-center justify-content-between mb-2">
                <span className="text-secondary small fw-bold text-uppercase" style={{ fontSize: "0.72rem", letterSpacing: "0.04em" }}>
                  Jami AI Xarajati
                </span>
                <Badge variant="warning">LLM</Badge>
              </div>
              {loading ? (
                <div className="skeleton-shimmer skeleton-title w-50 mb-1 mt-1" style={{ height: "28px" }} />
              ) : (
                <div className="fs-2 fw-bold font-monospace mb-1" style={{ color: "var(--warning-text)" }}>
                  ${metrics?.total_ai_cost_usd?.toFixed(2) || "0.00"}
                </div>
              )}
            </div>
            <div className="text-secondary small mt-2 pt-2 border-top d-flex justify-content-between" style={{ borderColor: "var(--border-subtle)", fontSize: "0.78rem" }}>
              <span>Bu oy xabarlar:</span>
              <strong className="text-primary font-monospace">{metrics?.total_ai_messages_this_month?.toLocaleString() || "0"} ta</strong>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-3">
          <div className="linear-card p-3.5 h-100 d-flex flex-column justify-content-between" style={{ borderTop: "2px solid var(--info)" }}>
            <div>
              <div className="d-flex align-items-center justify-content-between mb-2">
                <span className="text-secondary small fw-bold text-uppercase" style={{ fontSize: "0.72rem", letterSpacing: "0.04em" }}>
                  Do&apos;konlar &amp; Egalari
                </span>
                <Badge variant="info">Tenants</Badge>
              </div>
              {loading ? (
                <div className="skeleton-shimmer skeleton-title w-50 mb-1 mt-1" style={{ height: "28px" }} />
              ) : (
                <div className="fs-2 fw-bold font-monospace mb-1 text-primary">
                  {(metrics?.total_organizations ?? organizations.length) || 0}{" "}
                  <span className="text-secondary small fs-6 fw-normal">do&apos;kon / {usersList.length} user</span>
                </div>
              )}
            </div>
            <div className="text-secondary small mt-2 pt-2 border-top d-flex justify-content-between" style={{ borderColor: "var(--border-subtle)", fontSize: "0.78rem" }}>
              <span>Faol: <strong style={{ color: "var(--success-text)" }}>{metrics?.active_subscriptions ?? 0}</strong></span>
              <span>Sinov: <strong style={{ color: "var(--info-text)" }}>{metrics?.trial_organizations ?? 0}</strong></span>
              <span>To&apos;xtatilgan: <strong style={{ color: "var(--warning-text)" }}>{suspendedCount}</strong></span>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-3">
        <div className="col-12 col-lg-7">
          <Card className="h-100">
            <CardHeader
              actions={
                <Badge variant="default" className="d-inline-flex align-items-center gap-1">
                  <IconChartBar size={12} />
                  <span>Top {storeChartData.length} do&apos;kon</span>
                </Badge>
              }
            >
              <CardTitle>Do&apos;konlar Daromadi va AI Xarajati ($)</CardTitle>
            </CardHeader>
            <CardContent>
              {storeChartData.length > 0 ? (
                <ActivityBarsChart
                  data={storeChartData}
                  primaryLabel="Daromad ($)"
                  secondaryLabel="AI Xarajat ($)"
                  primaryColor="var(--success, #A0CA92)"
                  secondaryColor="var(--warning, #E8B66A)"
                  height={185}
                />
              ) : (
                <div className="text-center py-5 text-secondary small">
                  Grafik uchun do&apos;kon ma&apos;lumotlari yetarli emas.
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="col-12 col-lg-5">
          <Card className="h-100">
            <CardHeader actions={<Badge variant="accent">{botConnectedCount}/{organizations.length} bot</Badge>}>
              <CardTitle>Tariflar &amp; Ulanish Taqsimoti</CardTitle>
            </CardHeader>
            <CardContent className="d-flex flex-column justify-content-between gap-3">
              {(() => {
                const dist = metrics?.plan_distribution || {};
                const planKeys = Array.from(new Set(["start", "pro", "ultra", ...Object.keys(dist).map((k) => k.toLowerCase())]));
                const segments = planKeys.map((plan) => {
                  const count =
                    typeof dist[plan] === "number"
                      ? dist[plan]
                      : organizations.filter((o) => o.plan.toLowerCase() === plan).length;
                  return {
                    label: plan.toUpperCase(),
                    value: count,
                    color:
                      plan === "ultra"
                        ? "var(--accent, #FF4C63)"
                        : plan === "pro"
                        ? "var(--info, #83AEEA)"
                        : plan === "standard"
                        ? "var(--warning, #E8B66A)"
                        : "var(--success, #A0CA92)",
                  };
                });
                const total = segments.reduce((a, b) => a + b.value, 0);
                return (
                  <DonutChart
                    segments={segments}
                    centerValue={total}
                    centerLabel="ta obuna"
                    size={140}
                    strokeWidth={15}
                  />
                );
              })()}
              <div className="d-flex flex-wrap gap-2 pt-2 border-top" style={{ borderColor: "var(--border-subtle)" }}>
                <Badge variant="info" className="d-inline-flex align-items-center gap-1">
                  <IconBrandTelegram size={12} />
                  <span>{telegramUsersCount} ta Telegram ulangan user</span>
                </Badge>
                <Badge variant="success">{botConnectedCount} ta faol do&apos;kon boti</Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="row g-3">
        <div className="col-12 col-lg-7">
          <Card className="h-100">
            <CardHeader
              actions={
                onSwitchSubTab && (
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<IconArrowRight size={14} />}
                    onClick={() => onSwitchSubTab("stores")}
                  >
                    Barcha do&apos;konlar
                  </Button>
                )
              }
            >
              <CardTitle>Eng Faol Do&apos;konlar</CardTitle>
            </CardHeader>
            <div className="table-responsive">
              <table className="linear-table">
                <thead>
                  <tr>
                    <th>Do&apos;kon</th>
                    <th>Tarif</th>
                    <th>Bot</th>
                    <th>Daromad</th>
                    <th className="text-end">Amal</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    [...Array(4)].map((_, idx) => (
                      <tr key={`skel-store-${idx}`}>
                        <td><div className="skeleton-shimmer skeleton-text w-75" style={{ height: "14px" }} /></td>
                        <td><div className="skeleton-shimmer skeleton-text w-50" style={{ height: "18px" }} /></td>
                        <td><div className="skeleton-shimmer skeleton-text w-50" style={{ height: "14px" }} /></td>
                        <td><div className="skeleton-shimmer skeleton-text w-50" style={{ height: "14px" }} /></td>
                        <td className="text-end"><div className="skeleton-shimmer skeleton-text ms-auto" style={{ width: "90px", height: "28px" }} /></td>
                      </tr>
                    ))
                  ) : organizations.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center py-4 text-secondary">
                        Hozircha faol do&apos;konlar mavjud emas.
                      </td>
                    </tr>
                  ) : (
                    organizations.slice(0, 5).map((org) => (
                      <tr key={org.id}>
                        <td>
                          <div className="fw-semibold text-primary">{org.name}</div>
                          <div className="text-secondary small font-monospace" style={{ fontSize: "0.72rem" }}>
                            {org.slug}
                          </div>
                        </td>
                        <td>
                          <Badge variant="accent">{org.plan.toUpperCase()}</Badge>
                        </td>
                        <td>
                          <Badge variant={org.bot_configured ? "success" : "default"} dot>
                            {org.bot_configured ? "Ulangan" : "Yo'q"}
                          </Badge>
                        </td>
                        <td className="font-monospace fw-bold" style={{ color: "var(--success-text)" }}>
                          ${org.monthly_revenue_usd}
                        </td>
                        <td className="text-end">
                          <div className="d-flex align-items-center justify-content-end gap-1.5">
                            {onInspectStore && (
                              <button
                                type="button"
                                className="linear-btn linear-btn-secondary py-1 px-2"
                                onClick={() => onInspectStore(org)}
                                title="Batafsil va obunani boshqarish"
                                aria-label="Batafsil va obunani boshqarish"
                              >
                                <IconEye size={14} />
                              </button>
                            )}
                            {onEnterStore && (
                              <Button
                                variant="primary"
                                size="sm"
                                icon={<IconArrowRight size={14} />}
                                onClick={() => onEnterStore(org)}
                              >
                                Kirish
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        <div className="col-12 col-lg-5">
          <Card className="h-100">
            <CardHeader
              actions={
                onSwitchSubTab && (
                  <Button variant="ghost" size="sm" onClick={() => onSwitchSubTab("audit")}>
                    Barchasi
                  </Button>
                )
              }
            >
              <CardTitle>Tizim va Oxirgi Audit Voqealari</CardTitle>
            </CardHeader>
            <CardContent className="d-flex flex-column gap-3">
              <div className="d-flex flex-wrap gap-1.5">
                <Badge variant={systemHealth?.database === "healthy" ? "success" : "danger"} dot>
                  DB
                </Badge>
                <Badge variant={systemHealth?.redis === "healthy" ? "success" : "warning"} dot>
                  Redis
                </Badge>
                <Badge variant={systemHealth?.gemini_configured ? "success" : "danger"} dot>
                  Gemini
                </Badge>
                <Badge variant={systemHealth?.telegram_configured ? "success" : "warning"} dot>
                  Telegram Bot
                </Badge>
                <Badge variant={systemHealth?.tezcheck_configured ? "success" : "warning"} dot>
                  TezCheck
                </Badge>
              </div>

              <div className="d-flex flex-column gap-2">
                {auditLogs.slice(0, 5).map((log) => (
                  <div
                    key={log.id}
                    className="p-2 rounded-2 d-flex align-items-center justify-content-between gap-2"
                    style={{
                      backgroundColor: "var(--bg-canvas)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <div className="min-w-0 d-flex align-items-center gap-2">
                      <Badge variant={getAuditActionVariant(log.action)}>{log.action}</Badge>
                      <span className="small text-secondary text-truncate">
                        {log.resource}
                        {log.resource_id ? ` #${log.resource_id}` : ""}
                      </span>
                    </div>
                    <span className="font-monospace text-tertiary flex-shrink-0" style={{ fontSize: "0.7rem" }}>
                      {log.created_at ? new Date(log.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                    </span>
                  </div>
                ))}
                {auditLogs.length === 0 && (
                  <div className="text-secondary small text-center py-3">
                    Hozircha audit yozuvlari yo&apos;q.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
