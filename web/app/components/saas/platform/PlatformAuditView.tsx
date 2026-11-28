"use client";

import React from "react";
import { IconDownload, IconSearch } from "@tabler/icons-react";
import { Card, CardHeader, CardTitle } from "../../ui/Card";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import type { PlatformAuditLog } from "../../../lib/dashboardApi";
import { getAuditActionVariant } from "./PlatformOverviewView";

interface PlatformAuditViewProps {
  logs: PlatformAuditLog[];
  auditActions: string[];
  auditSearch: string;
  setAuditSearch: (val: string) => void;
  auditActionFilter: string;
  setAuditActionFilter: (val: string) => void;
  onExportCsv: () => void;
}

export function PlatformAuditView({
  logs,
  auditActions,
  auditSearch,
  setAuditSearch,
  auditActionFilter,
  setAuditActionFilter,
  onExportCsv,
}: PlatformAuditViewProps) {
  return (
    <Card>
      <CardHeader
        actions={
          <div className="d-flex flex-wrap align-items-center gap-2">
            <div className="position-relative" style={{ minWidth: "200px" }}>
              <IconSearch size={14} className="position-absolute top-50 start-0 translate-middle-y ms-2.5 text-secondary" />
              <input
                type="text"
                className="linear-input ps-5"
                placeholder="Qidirish (resurs, email, amal)..."
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
              />
            </div>
            <select
              aria-label="Audit harakatlari bo'yicha filtr"
              className="linear-input"
              style={{ width: "auto", minWidth: "160px" }}
              value={auditActionFilter}
              onChange={(e) => setAuditActionFilter(e.target.value)}
            >
              <option value="all">Barcha harakatlar</option>
              {auditActions.map((act) => (
                <option key={act} value={act}>
                  {act}
                </option>
              ))}
            </select>
            <Button variant="secondary" size="sm" icon={<IconDownload size={14} />} onClick={onExportCsv}>
              CSV
            </Button>
            <Badge variant="default">{logs.length} ta yozuv</Badge>
          </div>
        }
      >
        <CardTitle>Xavfsizlik va Ma&apos;muriy Audit Loglari</CardTitle>
      </CardHeader>
      <div className="table-responsive">
        <table className="linear-table">
          <thead>
            <tr>
              <th>Vaqt</th>
              <th>Harakat</th>
              <th>Resurs</th>
              <th>Tafsilotlar</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id}>
                <td className="text-secondary small font-monospace" style={{ whiteSpace: "nowrap" }}>
                  {log.created_at ? new Date(log.created_at).toLocaleString() : "-"}
                </td>
                <td>
                  <Badge variant={getAuditActionVariant(log.action)}>{log.action}</Badge>
                </td>
                <td className="text-primary small">
                  {log.resource} {log.resource_id ? `#${log.resource_id}` : ""}
                </td>
                <td className="font-monospace small text-secondary" style={{ maxWidth: "420px" }}>
                  {log.metadata && typeof log.metadata === "object" ? (
                    <div className="d-flex flex-wrap gap-1">
                      {Object.entries(log.metadata).map(([k, v]) => (
                        <span
                          key={k}
                          className="px-1.5 py-0.5 rounded border text-truncate"
                          style={{
                            maxWidth: "240px",
                            fontSize: "0.7rem",
                            backgroundColor: "var(--bg-canvas)",
                            borderColor: "var(--border-subtle)",
                          }}
                          title={`${k}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}`}
                        >
                          <strong className="text-primary">{k}:</strong>{" "}
                          {typeof v === "object" ? JSON.stringify(v) : String(v)}
                        </span>
                      ))}
                    </div>
                  ) : (
                    "-"
                  )}
                </td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr>
                <td colSpan={4} className="text-center py-4 text-secondary">
                  Audit yozuvlari topilmadi
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
