"use client";

import React from "react";
import {
  IconArrowRight,
  IconBuildingSkyscraper,
  IconDownload,
  IconEye,
  IconPlayerPause,
  IconPlayerPlay,
  IconTrash,
} from "@tabler/icons-react";
import { Card, CardHeader, CardTitle } from "../../ui/Card";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { EmptyState } from "../../ui/EmptyState";
import type { OrganizationProfitability } from "../../../lib/dashboardApi";

export type StoreStatusFilter = "all" | "active" | "suspended";
export type StoreSortKey = "newest" | "revenue" | "cost" | "conversations";

interface PlatformStoresViewProps {
  organizations: OrganizationProfitability[];
  loading: boolean;
  storeSearch: string;
  setStoreSearch: (val: string) => void;
  storeStatusFilter: StoreStatusFilter;
  setStoreStatusFilter: (val: StoreStatusFilter) => void;
  storePlanFilter: string;
  setStorePlanFilter: (val: string) => void;
  storeSort: StoreSortKey;
  setStoreSort: (val: StoreSortKey) => void;
  onExportCsv: () => void;
  onInspectStore?: (org: OrganizationProfitability) => void;
  onEnterStore?: (org: OrganizationProfitability) => void;
  onUpdateStoreStatus?: (storeId: number, status: string) => Promise<void>;
  onDeleteStore?: (storeId: number) => Promise<void>;
}

export function PlatformStoresView({
  organizations,
  loading,
  storeSearch,
  setStoreSearch,
  storeStatusFilter,
  setStoreStatusFilter,
  storePlanFilter,
  setStorePlanFilter,
  storeSort,
  setStoreSort,
  onExportCsv,
  onInspectStore,
  onEnterStore,
  onUpdateStoreStatus,
  onDeleteStore,
}: PlatformStoresViewProps) {
  return (
    <Card>
      <CardHeader
        actions={
          <div className="d-flex flex-wrap align-items-center gap-2">
            <div style={{ minWidth: "180px" }}>
              <input
                type="text"
                className="linear-input"
                placeholder="Do'kon nomi yoki slug..."
                value={storeSearch}
                onChange={(e) => setStoreSearch(e.target.value)}
              />
            </div>
            <select
              aria-label="Do'kon holati bo'yicha filtr"
              className="linear-input"
              style={{ width: "auto", minWidth: "125px" }}
              value={storeStatusFilter}
              onChange={(e) => setStoreStatusFilter(e.target.value as StoreStatusFilter)}
            >
              <option value="all">Barcha holatlar</option>
              <option value="active">Faol</option>
              <option value="suspended">To&apos;xtatilgan</option>
            </select>
            <select
              aria-label="Tarif bo'yicha filtr"
              className="linear-input"
              style={{ width: "auto", minWidth: "115px" }}
              value={storePlanFilter}
              onChange={(e) => setStorePlanFilter(e.target.value)}
            >
              <option value="all">Barcha tariflar</option>
              <option value="start">START</option>
              <option value="pro">PRO</option>
              <option value="ultra">ULTRA</option>
            </select>
            <select
              aria-label="Do'konlarni saralash"
              className="linear-input"
              style={{ width: "auto", minWidth: "130px" }}
              value={storeSort}
              onChange={(e) => setStoreSort(e.target.value as StoreSortKey)}
            >
              <option value="newest">Eng yangi</option>
              <option value="revenue">Daromad yuqori</option>
              <option value="cost">AI xarajat yuqori</option>
              <option value="conversations">Suhbat ko&apos;p</option>
            </select>
            <Button variant="secondary" size="sm" icon={<IconDownload size={14} />} onClick={onExportCsv}>
              CSV
            </Button>
            <Badge variant="accent">{organizations.length} ta</Badge>
          </div>
        }
      >
        <CardTitle>Barcha Do&apos;konlar (Tenants Portfolio)</CardTitle>
      </CardHeader>
      {!loading && organizations.length === 0 ? (
        <EmptyState
          icon={<IconBuildingSkyscraper size={32} />}
          title="Mos keluvchi do'kon topilmadi"
          description="Qidiruv so'zi yoki filtrni o'zgartiring yoxud yangi do'kon oching."
        />
      ) : (
        <>
          <div className="d-none d-md-block table-responsive">
            <table className="linear-table">
              <thead>
                <tr>
                  <th>Do&apos;kon Nomi</th>
                  <th>Holat &amp; Bot</th>
                  <th>Tarif / Obuna</th>
                  <th>Suhbatlar</th>
                  <th>Oylik Daromad</th>
                  <th>AI Xarajati</th>
                  <th>Marja</th>
                  <th className="text-end">Harakatlar</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  [...Array(5)].map((_, idx) => (
                    <tr key={`skel-store-full-${idx}`}>
                      <td>
                        <div className="skeleton-shimmer skeleton-text w-75 mb-1" style={{ height: "14px" }} />
                        <div className="skeleton-shimmer skeleton-text w-50" style={{ height: "10px" }} />
                      </td>
                      <td><div className="skeleton-shimmer skeleton-text w-50" style={{ height: "18px", borderRadius: "10px" }} /></td>
                      <td><div className="skeleton-shimmer skeleton-text w-50" style={{ height: "18px", borderRadius: "10px" }} /></td>
                      <td><div className="skeleton-shimmer skeleton-text w-50" style={{ height: "12px" }} /></td>
                      <td><div className="skeleton-shimmer skeleton-text w-50" style={{ height: "14px" }} /></td>
                      <td><div className="skeleton-shimmer skeleton-text w-50" style={{ height: "14px" }} /></td>
                      <td><div className="skeleton-shimmer skeleton-text w-50" style={{ height: "14px" }} /></td>
                      <td className="text-end">
                        <div className="skeleton-shimmer skeleton-text ms-auto" style={{ width: "130px", height: "30px", borderRadius: "6px" }} />
                      </td>
                    </tr>
                  ))
                ) : (
                  organizations.map((org) => {
                    const orgStatus = (org.status || "active").toLowerCase();
                    const isOrgActive = orgStatus === "active";
                    return (
                      <tr key={org.id}>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <div
                              className="d-flex align-items-center justify-content-center rounded-2 flex-shrink-0"
                              style={{
                                width: "30px",
                                height: "30px",
                                backgroundColor: "var(--accent-subtle)",
                                color: "var(--accent-text)",
                              }}
                            >
                              <IconBuildingSkyscraper size={16} />
                            </div>
                            <div>
                              <div className="fw-semibold text-primary">{org.name}</div>
                              <div className="text-secondary small font-monospace" style={{ fontSize: "0.72rem" }}>
                                #{org.id} • {org.slug} • {org.category || "Retail"}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="d-flex align-items-center gap-1.5 flex-wrap">
                            <Badge variant={isOrgActive ? "success" : "warning"} dot>
                              {isOrgActive ? "Faol" : orgStatus === "suspended" ? "To'xtatilgan" : orgStatus}
                            </Badge>
                            <Badge variant={org.bot_configured ? "info" : "default"}>
                              {org.bot_configured ? "Bot ✓" : "Bot yo'q"}
                            </Badge>
                          </div>
                        </td>
                        <td>
                          <div className="d-flex align-items-center gap-1.5 flex-wrap">
                            <Badge variant="accent">{org.plan.toUpperCase()}</Badge>
                            <Badge
                              variant={
                                org.subscription_status === "active" || org.subscription_status === "subscription_active"
                                  ? "success"
                                  : org.subscription_status === "trialing"
                                  ? "info"
                                  : "default"
                              }
                            >
                              {org.subscription_status}
                            </Badge>
                          </div>
                        </td>
                        <td className="font-monospace text-secondary small">{org.conversations_count ?? 0} ta</td>
                        <td className="font-monospace fw-bold" style={{ color: "var(--success-text)" }}>
                          ${org.monthly_revenue_usd}
                        </td>
                        <td className="font-monospace" style={{ color: "var(--warning-text)" }}>
                          ${org.monthly_ai_cost_usd}
                        </td>
                        <td className="font-monospace fw-semibold text-primary small">{org.gross_margin_percent}%</td>
                        <td className="text-end">
                          <div className="d-flex align-items-center justify-content-end gap-1.5">
                            {onInspectStore && (
                              <button
                                type="button"
                                className="linear-btn linear-btn-secondary py-1 px-2 d-inline-flex align-items-center gap-1"
                                onClick={() => onInspectStore(org)}
                                title="Do'kon tafsilotlari va obunani boshqarish"
                                style={{ fontSize: "0.75rem" }}
                              >
                                <IconEye size={14} />
                                <span>Obuna</span>
                              </button>
                            )}
                            {onEnterStore && (
                              <Button
                                variant="primary"
                                size="sm"
                                icon={<IconArrowRight size={14} />}
                                onClick={() => onEnterStore(org)}
                                title="Do'kon ichiga kirish"
                              >
                                Kirish
                              </Button>
                            )}
                            {onUpdateStoreStatus && org.id !== 1 && (
                              <button
                                type="button"
                                className="linear-btn linear-btn-secondary py-1 px-2"
                                onClick={() => onUpdateStoreStatus(org.id, isOrgActive ? "suspended" : "active")}
                                title={isOrgActive ? "Do'konni vaqtincha to'xtatish" : "Do'konni faollashtirish"}
                                aria-label={isOrgActive ? "Do'konni vaqtincha to'xtatish" : "Do'konni faollashtirish"}
                              >
                                {isOrgActive ? (
                                  <IconPlayerPause size={14} style={{ color: "var(--warning)" }} />
                                ) : (
                                  <IconPlayerPlay size={14} style={{ color: "var(--success)" }} />
                                )}
                              </button>
                            )}
                            {onDeleteStore && org.id !== 1 && (
                              <button
                                type="button"
                                className="linear-btn linear-btn-danger py-1 px-2"
                                onClick={() => onDeleteStore(org.id)}
                                title="Do'konni o'chirish"
                                aria-label="Do'konni o'chirish"
                              >
                                <IconTrash size={14} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="d-md-none d-flex flex-column">
            {loading
              ? [...Array(4)].map((_, idx) => (
                  <div key={`skel-mob-org-${idx}`} className="p-3 border-bottom border-subtle space-y-2">
                    <div className="skeleton-shimmer skeleton-text w-50" style={{ height: 14 }} />
                    <div className="skeleton-shimmer skeleton-text w-75" style={{ height: 12 }} />
                  </div>
                ))
              : organizations.map((org) => {
                  const orgStatus = (org.status || "active").toLowerCase();
                  const isOrgActive = orgStatus === "active";
                  return (
                    <div key={`mob-org-${org.id}`} className="p-3 border-bottom border-subtle d-flex flex-column gap-2">
                      <div className="d-flex align-items-start justify-content-between gap-2">
                        <div className="min-w-0">
                          <div className="fw-semibold text-primary text-truncate">{org.name}</div>
                          <div className="text-secondary small font-monospace" style={{ fontSize: "0.72rem" }}>
                            #{org.id} • {org.slug}
                          </div>
                        </div>
                        <Badge variant={isOrgActive ? "success" : "warning"} dot>
                          {isOrgActive ? "Faol" : orgStatus === "suspended" ? "To'xtatilgan" : orgStatus}
                        </Badge>
                      </div>
                      <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
                        <div className="d-flex align-items-center gap-1.5">
                          <Badge variant="accent">{org.plan.toUpperCase()}</Badge>
                          <span className="font-monospace small fw-bold" style={{ color: "var(--success-text)" }}>
                            ${org.monthly_revenue_usd}
                          </span>
                          <span className="text-secondary small font-monospace">/ {org.gross_margin_percent}%</span>
                        </div>
                        <div className="d-flex align-items-center gap-1.5">
                          {onInspectStore && (
                            <button
                              type="button"
                              className="linear-btn linear-btn-secondary py-1 px-2"
                              onClick={() => onInspectStore(org)}
                              aria-label="Batafsil"
                            >
                              <IconEye size={13} />
                            </button>
                          )}
                          {onEnterStore && (
                            <Button variant="primary" size="xs" icon={<IconArrowRight size={13} />} onClick={() => onEnterStore(org)}>
                              Kirish
                            </Button>
                          )}
                          {onUpdateStoreStatus && org.id !== 1 && (
                            <button
                              type="button"
                              className="linear-btn linear-btn-secondary py-1 px-2"
                              onClick={() => onUpdateStoreStatus(org.id, isOrgActive ? "suspended" : "active")}
                              aria-label={isOrgActive ? "To'xtatish" : "Faollashtirish"}
                            >
                              {isOrgActive ? (
                                <IconPlayerPause size={13} style={{ color: "var(--warning)" }} />
                              ) : (
                                <IconPlayerPlay size={13} style={{ color: "var(--success)" }} />
                              )}
                            </button>
                          )}
                          {onDeleteStore && org.id !== 1 && (
                            <button
                              type="button"
                              className="linear-btn linear-btn-danger py-1 px-2"
                              onClick={() => onDeleteStore(org.id)}
                              aria-label="O'chirish"
                            >
                              <IconTrash size={13} />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
          </div>
        </>
      )}
    </Card>
  );
}
