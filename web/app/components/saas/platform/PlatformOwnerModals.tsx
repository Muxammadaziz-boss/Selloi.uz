"use client";

import React, { useState } from "react";
import {
  IconAlertCircle,
  IconArrowRight,
  IconBellRinging,
  IconBuildingSkyscraper,
  IconCalendarPlus,
  IconCheck,
  IconCopy,
  IconPlus,
  IconSend,
  IconX,
} from "@tabler/icons-react";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import type {
  CreateStorePayload,
  CreateStoreResponse,
  OrganizationProfitability,
  PlatformBroadcastResult,
  PlatformDailyReportResult,
  StoreInspectorDetails,
} from "../../../lib/dashboardApi";

export type BroadcastAudience = "store_owners" | "site_admins" | "all_linked";

interface StoreInspectorModalProps {
  inspectStoreId: number | null;
  inspectLoading: boolean;
  inspectError: string;
  inspectDetails: StoreInspectorDetails | null;
  subPlanCode: string;
  setSubPlanCode: (val: string) => void;
  subStatus: string;
  setSubStatus: (val: string) => void;
  subCycle: string;
  setSubCycle: (val: string) => void;
  subExtendDays: number;
  setSubExtendDays: (val: number) => void;
  subSaving: boolean;
  canUpdateSubscription: boolean;
  onClose: () => void;
  onSaveSubscription: (e: React.FormEvent) => void;
}

export function StoreInspectorModal({
  inspectStoreId,
  inspectLoading,
  inspectError,
  inspectDetails,
  subPlanCode,
  setSubPlanCode,
  subStatus,
  setSubStatus,
  subCycle,
  setSubCycle,
  subExtendDays,
  setSubExtendDays,
  subSaving,
  canUpdateSubscription,
  onClose,
  onSaveSubscription,
}: StoreInspectorModalProps) {
  if (inspectStoreId === null) return null;

  return (
    <div
      className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
      style={{ backgroundColor: "rgba(0,0,0,0.75)", zIndex: 1055 }}
      onClick={onClose}
    >
      <div
        className="linear-card p-4"
        style={{ width: "680px", maxWidth: "94vw", maxHeight: "90vh", overflowY: "auto" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom" style={{ borderColor: "var(--border-subtle)" }}>
          <div className="d-flex align-items-center gap-2">
            <div
              className="d-flex align-items-center justify-content-center rounded-2"
              style={{ width: "34px", height: "34px", backgroundColor: "var(--accent-subtle)", color: "var(--accent-text)" }}
            >
              <IconBuildingSkyscraper size={18} />
            </div>
            <div>
              <h5 className="fw-bold mb-0 text-primary">
                {inspectDetails?.organization?.name || `Do'kon #${inspectStoreId}`}
              </h5>
              <span className="text-secondary small font-monospace">
                {inspectDetails?.organization?.slug || "Yuklanmoqda..."}
              </span>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-sm p-1 d-flex align-items-center justify-content-center rounded"
            style={{ background: "transparent", color: "var(--text-secondary)", border: "1px solid var(--border-subtle)" }}
            onClick={onClose}
            aria-label="Yopish"
          >
            <IconX size={16} />
          </button>
        </div>

        {inspectError && (
          <div
            className="p-2.5 rounded-2 d-flex align-items-center gap-2 small mb-3"
            style={{ backgroundColor: "var(--danger-subtle)", color: "var(--danger-text)", border: "1px solid var(--danger-border)" }}
          >
            <IconAlertCircle size={16} />
            <span>{inspectError}</span>
          </div>
        )}

        {inspectLoading ? (
          <div className="py-5 text-center text-secondary small">Do&apos;kon ma&apos;lumotlari yuklanmoqda...</div>
        ) : (
          inspectDetails && (
            <div className="d-flex flex-column gap-3">
              <div className="row g-2">
                <div className="col-6 col-md-3">
                  <div className="linear-card p-2.5 text-center">
                    <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Suhbatlar</div>
                    <div className="fs-5 fw-bold font-monospace text-primary">
                      {inspectDetails.stats?.conversations_count ?? 0}
                    </div>
                  </div>
                </div>
                <div className="col-6 col-md-3">
                  <div className="linear-card p-2.5 text-center">
                    <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Xabarlar</div>
                    <div className="fs-5 fw-bold font-monospace text-primary">
                      {inspectDetails.stats?.messages_count ?? 0}
                    </div>
                  </div>
                </div>
                <div className="col-6 col-md-3">
                  <div className="linear-card p-2.5 text-center">
                    <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Buyurtmalar</div>
                    <div className="fs-5 fw-bold font-monospace" style={{ color: "var(--success-text)" }}>
                      {inspectDetails.stats?.orders_count ?? 0} ({inspectDetails.stats?.confirmed_orders_count ?? 0} ✓)
                    </div>
                  </div>
                </div>
                <div className="col-6 col-md-3">
                  <div className="linear-card p-2.5 text-center">
                    <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Mahsulotlar</div>
                    <div className="fs-5 fw-bold font-monospace text-primary">
                      {inspectDetails.stats?.products_count ?? 0}
                    </div>
                  </div>
                </div>
              </div>

              <div className="d-flex flex-wrap gap-2">
                <Badge variant={inspectDetails.organization?.bot_configured ? "success" : "warning"}>
                  Telegram Bot: {inspectDetails.organization?.bot_configured ? "Ulangan" : "Ulanmagan"}
                </Badge>
                <Badge variant={inspectDetails.organization?.gemini_configured ? "info" : "default"}>
                  Custom Gemini: {inspectDetails.organization?.gemini_configured ? "Bor" : "Platforma kaliti"}
                </Badge>
                <Badge variant="default">Til: {inspectDetails.organization?.ai_language?.toUpperCase() || "UZ"}</Badge>
              </div>

              {canUpdateSubscription && (
                <form
                  onSubmit={onSaveSubscription}
                  className="linear-card p-3 d-flex flex-column gap-2.5"
                  style={{ backgroundColor: "var(--bg-canvas)" }}
                >
                  <div className="d-flex align-items-center justify-content-between">
                    <span className="fw-semibold text-primary small d-flex align-items-center gap-1.5">
                      <IconCalendarPlus size={15} style={{ color: "var(--accent)" }} />
                      Tarif va Obuna Boshqaruvi
                    </span>
                    {inspectDetails.subscription?.current_period_end && (
                      <span className="text-secondary font-monospace" style={{ fontSize: "0.72rem" }}>
                        Tugash sanasi: {new Date(inspectDetails.subscription.current_period_end).toLocaleDateString()}
                      </span>
                    )}
                  </div>

                  <div className="row g-2">
                    <div className="col-6 col-md-3">
                      <label className="text-secondary small mb-1 d-block">Tarif</label>
                      <select
                        className="linear-input"
                        value={subPlanCode}
                        onChange={(e) => setSubPlanCode(e.target.value)}
                      >
                        <option value="start">START</option>
                        <option value="pro">PRO</option>
                        <option value="ultra">ULTRA</option>
                      </select>
                    </div>
                    <div className="col-6 col-md-3">
                      <label className="text-secondary small mb-1 d-block">Holat</label>
                      <select
                        className="linear-input"
                        value={subStatus}
                        onChange={(e) => setSubStatus(e.target.value)}
                      >
                        <option value="active">active</option>
                        <option value="subscription_active">subscription_active</option>
                        <option value="trialing">trialing</option>
                        <option value="mega_discount_active">mega_discount_active</option>
                        <option value="cancelled">cancelled</option>
                      </select>
                    </div>
                    <div className="col-6 col-md-3">
                      <label className="text-secondary small mb-1 d-block">Davr</label>
                      <select
                        className="linear-input"
                        value={subCycle}
                        onChange={(e) => setSubCycle(e.target.value)}
                      >
                        <option value="monthly">Oylik</option>
                        <option value="yearly">Yillik</option>
                      </select>
                    </div>
                    <div className="col-6 col-md-3">
                      <label className="text-secondary small mb-1 d-block">Muddat qo&apos;shish</label>
                      <select
                        className="linear-input"
                        value={subExtendDays}
                        onChange={(e) => setSubExtendDays(Number(e.target.value))}
                      >
                        <option value={0}>O&apos;zgartirmaslik</option>
                        <option value={7}>+7 kun (Sinov)</option>
                        <option value={30}>+30 kun (1 oy)</option>
                        <option value={90}>+90 kun (3 oy)</option>
                        <option value={365}>+365 kun (1 yil)</option>
                      </select>
                    </div>
                  </div>

                  <div className="d-flex justify-content-end gap-2 mt-1">
                    <Button type="submit" variant="primary" size="sm" disabled={subSaving}>
                      {subSaving ? "Saqlanmoqda..." : "Obunani Saqlash"}
                    </Button>
                  </div>
                </form>
              )}

              <div>
                <div className="text-secondary small fw-semibold mb-1.5">
                  Do&apos;kon A&apos;zolari ({inspectDetails.members?.length || 0})
                </div>
                <div className="d-flex flex-column gap-1.5">
                  {(inspectDetails.members || []).map((m) => (
                    <div
                      key={m.user_id}
                      className="p-2 rounded-2 d-flex align-items-center justify-content-between"
                      style={{ backgroundColor: "var(--bg-canvas)", border: "1px solid var(--border-subtle)" }}
                    >
                      <div>
                        <div className="small fw-semibold text-primary">{m.full_name || m.email}</div>
                        <div className="font-monospace text-secondary" style={{ fontSize: "0.72rem" }}>{m.email}</div>
                      </div>
                      <div className="d-flex align-items-center gap-1.5">
                        <Badge variant="accent">{m.role}</Badge>
                        {m.telegram_user_id && <Badge variant="info">TG: {m.telegram_user_id}</Badge>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}

interface DailyReportModalProps {
  isOpen: boolean;
  reportData: PlatformDailyReportResult | null;
  onClose: () => void;
}

export function DailyReportModal({ isOpen, reportData, onClose }: DailyReportModalProps) {
  const [copiedReport, setCopiedReport] = useState(false);

  if (!isOpen || !reportData) return null;

  return (
    <div
      className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
      style={{ backgroundColor: "rgba(0,0,0,0.75)", zIndex: 1055 }}
      onClick={onClose}
    >
      <div className="linear-card p-4" style={{ width: "520px", maxWidth: "92vw" }} onClick={(e) => e.stopPropagation()}>
        <div className="d-flex align-items-center justify-content-between mb-3">
          <h5 className="fw-bold mb-0 text-primary">Platforma Kunlik Hisoboti</h5>
          <button
            type="button"
            className="btn btn-sm p-1 rounded"
            style={{ background: "transparent", color: "var(--text-secondary)", border: "1px solid var(--border-subtle)" }}
            onClick={onClose}
            aria-label="Yopish"
          >
            <IconX size={16} />
          </button>
        </div>
        <div className="mb-2 d-flex gap-2 flex-wrap">
          <Badge variant={reportData.sent_count > 0 ? "success" : "warning"}>
            Telegram yuborildi: {reportData.sent_count} / {reportData.recipient_count}
          </Badge>
        </div>
        <pre
          className="p-3 rounded-2 small font-monospace text-primary mb-3"
          style={{
            backgroundColor: "var(--bg-canvas)",
            border: "1px solid var(--border-subtle)",
            whiteSpace: "pre-wrap",
          }}
        >
          {reportData.report_text}
        </pre>
        <div className="d-flex justify-content-end gap-2">
          <Button
            variant="secondary"
            size="sm"
            icon={<IconCopy size={14} />}
            onClick={() => {
              navigator.clipboard?.writeText(reportData.report_text || "");
              setCopiedReport(true);
              setTimeout(() => setCopiedReport(false), 1800);
            }}
          >
            {copiedReport ? "Nusxalandi!" : "Nusxalash"}
          </Button>
          <Button variant="primary" size="sm" onClick={onClose}>
            Yopish
          </Button>
        </div>
      </div>
    </div>
  );
}

interface TelegramBroadcastModalProps {
  isOpen: boolean;
  broadcastAudience: BroadcastAudience;
  setBroadcastAudience: (val: BroadcastAudience) => void;
  broadcastMessage: string;
  setBroadcastMessage: (val: string) => void;
  broadcastPreviewCount: number | null;
  setBroadcastPreviewCount: (val: number | null) => void;
  broadcastBusy: boolean;
  broadcastError: string;
  broadcastResult: PlatformBroadcastResult | null;
  onClose: () => void;
  onPreview: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function TelegramBroadcastModal({
  isOpen,
  broadcastAudience,
  setBroadcastAudience,
  broadcastMessage,
  setBroadcastMessage,
  broadcastPreviewCount,
  setBroadcastPreviewCount,
  broadcastBusy,
  broadcastError,
  broadcastResult,
  onClose,
  onPreview,
  onSubmit,
}: TelegramBroadcastModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
      style={{ backgroundColor: "rgba(0,0,0,0.75)", zIndex: 1055 }}
      onClick={onClose}
    >
      <div className="linear-card p-4" style={{ width: "540px", maxWidth: "92vw" }} onClick={(e) => e.stopPropagation()}>
        <div className="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom" style={{ borderColor: "var(--border-subtle)" }}>
          <div className="d-flex align-items-center gap-2">
            <IconBellRinging size={18} style={{ color: "var(--accent)" }} />
            <h5 className="fw-bold mb-0 text-primary">Telegram E&apos;lon (Broadcast)</h5>
          </div>
          <button
            type="button"
            className="btn btn-sm p-1 rounded"
            style={{ background: "transparent", color: "var(--text-secondary)", border: "1px solid var(--border-subtle)" }}
            onClick={onClose}
            aria-label="Yopish"
          >
            <IconX size={16} />
          </button>
        </div>

        {broadcastError && (
          <div
            className="p-2.5 rounded-2 small mb-3 d-flex align-items-center gap-2"
            style={{ backgroundColor: "var(--danger-subtle)", color: "var(--danger-text)", border: "1px solid var(--danger-border)" }}
          >
            <IconAlertCircle size={15} />
            <span>{broadcastError}</span>
          </div>
        )}

        {broadcastResult ? (
          <div className="text-center py-3">
            <Badge variant="success" className="mb-2">Yuborish yakunlandi</Badge>
            <p className="small text-secondary mb-3">
              Jami qabul qiluvchilar: <strong>{broadcastResult.recipient_count}</strong> • Muvaffaqiyatli:{" "}
              <strong style={{ color: "var(--success-text)" }}>{broadcastResult.sent_count ?? 0}</strong> • Xatolik:{" "}
              <strong>{broadcastResult.failed_count ?? 0}</strong>
            </p>
            <Button variant="primary" size="sm" onClick={onClose}>
              Yopish
            </Button>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="d-flex flex-column gap-3">
            <div>
              <label className="text-secondary small fw-medium mb-1 d-block">Kimga yuborilsin?</label>
              <select
                className="linear-input"
                value={broadcastAudience}
                onChange={(e) => {
                  setBroadcastAudience(e.target.value as BroadcastAudience);
                  setBroadcastPreviewCount(null);
                }}
              >
                <option value="store_owners">Do&apos;kon egalari (Telegram ulanganlar)</option>
                <option value="site_admins">Faqat Sayt Adminlari</option>
                <option value="all_linked">Telegram ulangan barcha foydalanuvchilar</option>
              </select>
            </div>

            <div>
              <label className="text-secondary small fw-medium mb-1 d-block">Xabar matni</label>
              <textarea
                rows={4}
                className="linear-input"
                placeholder="Masalan: Bugun tizimda yangi AI Playground va Smart Follow-up ishga tushdi!"
                value={broadcastMessage}
                onChange={(e) => setBroadcastMessage(e.target.value)}
                required
              />
            </div>

            {broadcastPreviewCount !== null && (
              <div className="small text-secondary">
                Taxminiy qabul qiluvchilar soni: <strong className="text-primary">{broadcastPreviewCount} ta</strong> foydalanuvchi
              </div>
            )}

            <div className="d-flex align-items-center justify-content-between gap-2 pt-2 border-top" style={{ borderColor: "var(--border-subtle)" }}>
              <Button type="button" variant="secondary" size="sm" onClick={onPreview} disabled={broadcastBusy}>
                Qabul qiluvchilarni tekshirish
              </Button>
              <div className="d-flex gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={onClose}>
                  Bekor qilish
                </Button>
                <Button type="submit" variant="primary" size="sm" icon={<IconSend size={14} />} disabled={broadcastBusy}>
                  {broadcastBusy ? "Yuborilmoqda..." : "Telegramdan Yuborish"}
                </Button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

interface CreateStoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateStore?: (payload: CreateStorePayload) => Promise<CreateStoreResponse>;
  onEnterStore?: (store: OrganizationProfitability) => void;
}

export function CreateStoreModal({ isOpen, onClose, onCreateStore, onEnterStore }: CreateStoreModalProps) {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState("Elektronika va Texnika");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [botToken, setBotToken] = useState("");
  const [currency, setCurrency] = useState<"UZS" | "USD">("UZS");
  const [plan, setPlan] = useState("pro");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<CreateStoreResponse | null>(null);

  if (!isOpen) return null;

  const handleClose = () => {
    setName("");
    setSlug("");
    setEmail("");
    setPassword("");
    setBotToken("");
    setCurrency("UZS");
    setPlan("pro");
    setError("");
    setResult(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Do'kon nomi kiritilishi shart");
      return;
    }
    if (!slug.trim()) {
      setError("Do'kon qisqa nomi (slug) kiritilishi shart");
      return;
    }
    if (!email.trim()) {
      setError("Do'kon egasi pochtasi kiritilishi shart");
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (onCreateStore) {
        const res = await onCreateStore({
          name: name.trim(),
          slug: slug.trim().toLowerCase(),
          category,
          owner_email: email.trim().toLowerCase(),
          owner_password: password || undefined,
          telegram_bot_token: botToken.trim() || undefined,
          currency,
          plan_code: plan,
        });
        setResult(res);
      }
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Do'kon ochishda xatolik yuz berdi");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
      style={{ backgroundColor: "rgba(0,0,0,0.75)", zIndex: 1055 }}
    >
      <div className="linear-card p-4" style={{ width: "640px", maxWidth: "92vw", maxHeight: "90vh", overflowY: "auto" }}>
        <div className="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom" style={{ borderColor: "var(--border-subtle)" }}>
          <div className="d-flex align-items-center gap-2">
            <div
              className="d-flex align-items-center justify-content-center rounded-2"
              style={{ width: "32px", height: "32px", backgroundColor: "var(--accent-subtle)", color: "var(--accent-text)" }}
            >
              <IconBuildingSkyscraper size={18} />
            </div>
            <div>
              <h5 className="fw-bold mb-0 text-primary">Yangi Do&apos;kon Ochish</h5>
              <span className="text-secondary small">Platforma doirasida yangi mustaqil savdo do&apos;koni ochish</span>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-sm p-1 d-flex align-items-center justify-content-center rounded"
            style={{
              background: "transparent",
              color: "var(--text-secondary)",
              border: "1px solid var(--border-subtle)",
            }}
            onClick={handleClose}
            aria-label="Yopish"
          >
            <IconX size={16} />
          </button>
        </div>

        {result ? (
          <div className="text-center py-3">
            <div
              className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3"
              style={{ width: "56px", height: "56px", backgroundColor: "var(--success-subtle)", color: "var(--success-text)" }}
            >
              <IconCheck size={32} />
            </div>
            <h4 className="fw-bold mb-2 text-primary">Do&apos;kon Muvaffaqiyatli Ochildi!</h4>
            <p className="text-secondary small mb-4">
              <strong>{result.organization?.name}</strong> do&apos;koni tizimda yaratildi.
            </p>

            <div className="linear-card p-3 mb-4 text-start small">
              <div className="d-flex justify-content-between py-1 border-bottom" style={{ borderColor: "var(--border-subtle)" }}>
                <span className="text-secondary">Do&apos;kon ID &amp; Slug:</span>
                <span className="font-monospace text-primary fw-semibold">
                  #{result.organization?.id} • {result.organization?.slug}
                </span>
              </div>
              <div className="d-flex justify-content-between py-1 border-bottom" style={{ borderColor: "var(--border-subtle)" }}>
                <span className="text-secondary">Egasi Pochtasi:</span>
                <span className="font-monospace text-primary">{result.organization?.owner_email}</span>
              </div>
              {result.organization?.temporary_password && (
                <div className="d-flex justify-content-between py-1 border-bottom" style={{ borderColor: "var(--border-subtle)" }}>
                  <span className="text-secondary">Vaqtincha Parol:</span>
                  <span className="font-monospace fw-bold" style={{ color: "var(--warning-text)" }}>
                    {result.organization?.temporary_password}
                  </span>
                </div>
              )}
              <div className="d-flex justify-content-between py-1">
                <span className="text-secondary">Tarif &amp; Valyuta:</span>
                <span className="font-monospace" style={{ color: "var(--info-text)" }}>
                  {result.organization?.plan} ({result.organization?.currency})
                </span>
              </div>
            </div>

            <div className="d-flex align-items-center justify-content-center gap-2">
              <Button variant="secondary" onClick={handleClose}>
                Yopish
              </Button>
              {onEnterStore && result.organization && (
                <Button
                  variant="primary"
                  icon={<IconArrowRight size={14} />}
                  onClick={() => {
                    const org = result.organization!;
                    handleClose();
                    onEnterStore(org);
                  }}
                >
                  Do&apos;kon ichiga kirish
                </Button>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
            {error && (
              <div
                className="p-2.5 rounded-2 d-flex align-items-center gap-2 small"
                style={{ backgroundColor: "var(--danger-subtle)", color: "var(--danger-text)", border: "1px solid var(--danger-border)" }}
              >
                <IconAlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <div className="row g-3">
              <div className="col-12 col-md-6">
                <label className="text-secondary small fw-medium mb-1 d-block">Do&apos;kon Nomi *</label>
                <input
                  type="text"
                  className="linear-input"
                  placeholder="Masalan: Artel Elektronika"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!slug) {
                      setSlug(
                        e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, "-")
                          .replace(/^-|-$/g, "")
                      );
                    }
                  }}
                  required
                />
              </div>
              <div className="col-12 col-md-6">
                <label className="text-secondary small fw-medium mb-1 d-block">Identifikator (Slug) *</label>
                <input
                  type="text"
                  className="linear-input font-monospace"
                  placeholder="artel-store"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""))}
                  required
                />
              </div>
            </div>

            <div className="row g-3">
              <div className="col-12 col-md-6">
                <label className="text-secondary small fw-medium mb-1 d-block">Soha / Kategoriya</label>
                <select className="linear-input" value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="Elektronika va Texnika">Elektronika va Texnika</option>
                  <option value="Kiyim-kechak va Moda">Kiyim-kechak va Moda</option>
                  <option value="Go'zallik va Parfyumeriya">Go&apos;zallik va Parfyumeriya</option>
                  <option value="Avto ehtiyot qismlar">Avto ehtiyot qismlar</option>
                  <option value="Uy-ro'zg'or mollari">Uy-ro&apos;zg'or mollari</option>
                  <option value="Restoran va Kafelar">Restoran va Kafelar</option>
                  <option value="Xizmat ko'rsatish">Xizmat ko'rsatish</option>
                  <option value="Boshqa">Boshqa</option>
                </select>
              </div>
              <div className="col-6 col-md-3">
                <label className="text-secondary small fw-medium mb-1 d-block">Tarif</label>
                <select className="linear-input" value={plan} onChange={(e) => setPlan(e.target.value)}>
                  <option value="start">START</option>
                  <option value="pro">PRO (Tavsiya)</option>
                  <option value="ultra">ULTRA</option>
                </select>
              </div>
              <div className="col-6 col-md-3">
                <label className="text-secondary small fw-medium mb-1 d-block">Valyuta</label>
                <select className="linear-input" value={currency} onChange={(e) => setCurrency(e.target.value as "UZS" | "USD")}>
                  <option value="UZS">UZS (so&apos;m)</option>
                  <option value="USD">USD ($)</option>
                </select>
              </div>
            </div>

            <div className="row g-3">
              <div className="col-12 col-md-6">
                <label className="text-secondary small fw-medium mb-1 d-block">Egasi Pochtasi (Email) *</label>
                <input
                  type="email"
                  className="linear-input"
                  placeholder="owner@store.uz"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="col-12 col-md-6">
                <label className="text-secondary small fw-medium mb-1 d-block">Parol (ixtiyoriy)</label>
                <input
                  type="password"
                  className="linear-input"
                  placeholder="Bo'sh qolsa avtomatik yaratiladi"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="text-secondary small fw-medium mb-1 d-block">Telegram Bot Token (ixtiyoriy)</label>
              <input
                type="text"
                className="linear-input font-monospace"
                placeholder="123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ..."
                value={botToken}
                onChange={(e) => setBotToken(e.target.value)}
              />
              <span className="text-tertiary small mt-1 d-block" style={{ fontSize: "0.72rem" }}>
                @BotFather orqali olingan token. Keyinroq ham sozlamalardan ulash mumkin.
              </span>
            </div>

            <div className="d-flex align-items-center justify-content-end gap-2 pt-3 border-top" style={{ borderColor: "var(--border-subtle)" }}>
              <Button variant="secondary" type="button" onClick={handleClose} disabled={busy}>
                Bekor qilish
              </Button>
              <Button variant="primary" type="submit" disabled={busy} icon={<IconPlus size={15} />}>
                {busy ? "Do'kon ochilmoqda..." : "Do'konni Ochish"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
