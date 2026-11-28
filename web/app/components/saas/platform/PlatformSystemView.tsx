"use client";

import React from "react";
import {
  IconActivity,
  IconBellRinging,
  IconCpu,
  IconCreditCard,
  IconDatabase,
  IconRefresh,
  IconSend,
  IconServer,
} from "@tabler/icons-react";
import { Card, CardHeader, CardTitle, CardContent } from "../../ui/Card";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import type { PlatformSystemHealth } from "../../../lib/dashboardApi";

interface PlatformSystemViewProps {
  systemHealth: PlatformSystemHealth | null;
  isCurrentUserOwner: boolean;
  reportBusy: boolean;
  hasSendDailyReport: boolean;
  hasSendBroadcast: boolean;
  onRefresh: () => void;
  onTriggerDailyReport: () => void;
  onOpenBroadcastModal: () => void;
}

export function PlatformSystemView({
  systemHealth,
  isCurrentUserOwner,
  reportBusy,
  hasSendDailyReport,
  hasSendBroadcast,
  onRefresh,
  onTriggerDailyReport,
  onOpenBroadcastModal,
}: PlatformSystemViewProps) {
  return (
    <div className="d-flex flex-column gap-4">
      <Card>
        <CardHeader
          actions={
            <div className="d-flex align-items-center gap-2">
              <Badge variant={systemHealth?.status === "ok" ? "success" : "danger"} dot>
                {systemHealth?.status === "ok" ? "Tizim Barqaror" : "Tekshirish kerak"}
              </Badge>
              <Button variant="secondary" size="sm" icon={<IconRefresh size={14} />} onClick={onRefresh}>
                Tekshirish
              </Button>
            </div>
          }
        >
          <CardTitle>Tizim va Xizmatlar Holati</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="row g-3">
            <div className="col-12 col-md-4">
              <div className="linear-card p-3 h-100">
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <span className="fw-semibold text-primary d-flex align-items-center gap-1.5">
                    <IconDatabase size={16} style={{ color: "var(--accent)" }} />
                    PostgreSQL &amp; pgvector
                  </span>
                  <Badge variant={systemHealth?.database === "healthy" ? "success" : "danger"}>
                    {systemHealth?.database === "healthy" ? "Connected" : "Uzilgan"}
                  </Badge>
                </div>
                <div className="small text-secondary font-monospace" style={{ fontSize: "0.75rem" }}>
                  Holat: {systemHealth?.database || "tekshirilmoqda"}
                </div>
              </div>
            </div>

            <div className="col-12 col-md-4">
              <div className="linear-card p-3 h-100">
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <span className="fw-semibold text-primary d-flex align-items-center gap-1.5">
                    <IconActivity size={16} style={{ color: "var(--info)" }} />
                    Redis Kesh &amp; Navbat
                  </span>
                  <Badge
                    variant={
                      systemHealth?.redis === "healthy"
                        ? "success"
                        : systemHealth?.redis === "unconfigured"
                        ? "default"
                        : "warning"
                    }
                  >
                    {systemHealth?.redis === "healthy"
                      ? "Faol"
                      : systemHealth?.redis === "unconfigured"
                      ? "O'chirilgan"
                      : "Muammo"}
                  </Badge>
                </div>
                <div className="small text-secondary font-monospace" style={{ fontSize: "0.75rem" }}>
                  Holat: {systemHealth?.redis || "tekshirilmoqda"}
                </div>
              </div>
            </div>

            <div className="col-12 col-md-4">
              <div className="linear-card p-3 h-100">
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <span className="fw-semibold text-primary d-flex align-items-center gap-1.5">
                    <IconCpu size={16} style={{ color: "var(--warning)" }} />
                    Google Gemini API
                  </span>
                  <Badge variant={systemHealth?.gemini_configured ? "success" : "danger"}>
                    {systemHealth?.gemini_configured ? "Sozlangan" : "Sozlanmagan"}
                  </Badge>
                </div>
                <div className="small text-secondary" style={{ fontSize: "0.75rem" }}>
                  OpenAI zaxira: {systemHealth?.openai_configured ? "Sozlangan" : "Yo'q"}
                </div>
              </div>
            </div>

            <div className="col-12 col-md-4">
              <div className="linear-card p-3 h-100">
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <span className="fw-semibold text-primary">Telegram Bot Service</span>
                  <Badge variant={systemHealth?.telegram_configured ? "success" : "warning"}>
                    {systemHealth?.telegram_configured ? "Faol" : "Sozlanmagan"}
                  </Badge>
                </div>
                <div className="small text-secondary" style={{ fontSize: "0.75rem" }}>
                  Platforma asosiy boti va webhook
                </div>
              </div>
            </div>

            <div className="col-12 col-md-4">
              <div className="linear-card p-3 h-100">
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <span className="fw-semibold text-primary d-flex align-items-center gap-1.5">
                    <IconCreditCard size={16} style={{ color: "var(--success)" }} />
                    TezCheck To&apos;lov Tizimi
                  </span>
                  <Badge variant={systemHealth?.tezcheck_configured ? "success" : "warning"}>
                    {systemHealth?.tezcheck_configured ? "Faol" : "Sozlanmagan"}
                  </Badge>
                </div>
                <div className="small text-secondary" style={{ fontSize: "0.75rem" }}>
                  Merchant API va webhook tekshiruvi
                </div>
              </div>
            </div>

            <div className="col-12 col-md-4">
              <div className="linear-card p-3 h-100">
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <span className="fw-semibold text-primary d-flex align-items-center gap-1.5">
                    <IconServer size={16} style={{ color: "var(--accent)" }} />
                    Backend Server
                  </span>
                  <Badge variant="accent">v{systemHealth?.version || "0.1.0"}</Badge>
                </div>
                <div className="small text-secondary font-monospace" style={{ fontSize: "0.75rem" }}>
                  Muhit: {systemHealth?.app_env || "production"}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tezkor Platforma Vositalari va Hisobotlar</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="row g-3">
            <div className="col-12 col-md-6">
              <div className="linear-card p-3.5 h-100 d-flex flex-column justify-content-between gap-3">
                <div>
                  <div className="fw-semibold text-primary d-flex align-items-center gap-2 mb-1">
                    <IconSend size={16} style={{ color: "var(--info)" }} />
                    Kunlik / Hozirgi Telegram Hisobot
                  </div>
                  <p className="text-secondary small mb-0">
                    Barcha do&apos;konlar, faol obunalar, MRR, AI xarajati va oxirgi 24 soatlik ko&apos;rsatkichlarni admin Telegramiga yuborish.
                  </p>
                </div>
                <div className="d-flex gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    icon={<IconSend size={14} />}
                    onClick={onTriggerDailyReport}
                    disabled={!hasSendDailyReport || reportBusy}
                  >
                    {reportBusy ? "Yuborilmoqda..." : "Hisobotni Yuborish"}
                  </Button>
                </div>
              </div>
            </div>

            <div className="col-12 col-md-6">
              <div className="linear-card p-3.5 h-100 d-flex flex-column justify-content-between gap-3">
                <div>
                  <div className="fw-semibold text-primary d-flex align-items-center gap-2 mb-1">
                    <IconBellRinging size={16} style={{ color: "var(--accent)" }} />
                    Telegram E&apos;lon (Broadcast)
                  </div>
                  <p className="text-secondary small mb-0">
                    Telegram akkaunti ulangan do&apos;kon egalari yoki sayt adminlariga yangilanish va muhim ogohlantirish yuborish.
                  </p>
                </div>
                <div>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<IconBellRinging size={14} />}
                    disabled={!isCurrentUserOwner || !hasSendBroadcast}
                    onClick={onOpenBroadcastModal}
                  >
                    E&apos;lon Yozish
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
