"use client";

import React, { useState } from "react";
import {
  IconDownload,
  IconShieldLock,
  IconTrash,
  IconUserCheck,
  IconUserOff,
} from "@tabler/icons-react";
import { Card, CardHeader, CardTitle, CardContent } from "../../ui/Card";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import type { PlatformUser } from "../../../lib/dashboardApi";

export type UserRoleFilter = "all" | "admins" | "owners" | "telegram" | "unverified" | "suspended";

interface PlatformUsersViewProps {
  users: PlatformUser[];
  isCurrentUserOwner: boolean;
  userSearch: string;
  setUserSearch: (val: string) => void;
  userRoleFilter: UserRoleFilter;
  setUserRoleFilter: (val: UserRoleFilter) => void;
  adminActionBusy: boolean;
  setAdminActionBusy: (v: boolean) => void;
  onExportCsv: () => void;
  onAppointSiteAdmin?: (email: string, fullName?: string) => Promise<void>;
  onToggleSiteAdmin?: (userId: number, makeAdmin: boolean) => Promise<void>;
  onToggleUserStatus?: (userId: number, isActive: boolean) => Promise<void>;
  onRequestDeleteUser: (user: PlatformUser) => void;
}

export function PlatformUsersView({
  users,
  isCurrentUserOwner,
  userSearch,
  setUserSearch,
  userRoleFilter,
  setUserRoleFilter,
  adminActionBusy,
  setAdminActionBusy,
  onExportCsv,
  onAppointSiteAdmin,
  onToggleSiteAdmin,
  onToggleUserStatus,
  onRequestDeleteUser,
}: PlatformUsersViewProps) {
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [newAdminName, setNewAdminName] = useState("");

  return (
    <div className="d-flex flex-column gap-3">
      {isCurrentUserOwner && onAppointSiteAdmin && (
        <Card>
          <CardHeader>
            <CardTitle>Sayt Adminini Tayinlash (Faqat Owner)</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              className="row g-2 align-items-end"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newAdminEmail.trim()) return;
                setAdminActionBusy(true);
                try {
                  await onAppointSiteAdmin(newAdminEmail.trim(), newAdminName.trim());
                  setNewAdminEmail("");
                  setNewAdminName("");
                } catch {
                  // Error handled by parent toast
                } finally {
                  setAdminActionBusy(false);
                }
              }}
            >
              <div className="col-12 col-md-5">
                <label className="text-secondary small fw-medium mb-1 d-block">
                  Email manzil (Google yoki oddiy kirish uchun) *
                </label>
                <input
                  type="email"
                  className="linear-input"
                  placeholder="admin@gmail.com"
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  required
                />
              </div>
              <div className="col-12 col-md-4">
                <label className="text-secondary small fw-medium mb-1 d-block">To&apos;liq ismi (ixtiyoriy)</label>
                <input
                  type="text"
                  className="linear-input"
                  placeholder="Masalan: Sardor"
                  value={newAdminName}
                  onChange={(e) => setNewAdminName(e.target.value)}
                />
              </div>
              <div className="col-12 col-md-3">
                <Button
                  variant="primary"
                  type="submit"
                  disabled={adminActionBusy}
                  icon={<IconShieldLock size={15} />}
                  className="w-100"
                >
                  {adminActionBusy ? "Saqlanmoqda..." : "Admin tayinlash"}
                </Button>
              </div>
            </form>
            <div className="text-secondary small mt-2">
              Faqat siz (Sayt egasi) tayinlagan odamlar <code>/admin</code> paneliga kira oladi (yangi email bo&apos;lsa Google orqali kiradi). Oddiy do&apos;kon egalari faqat <code>/dashboard</code> ga kiradi.
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader
          actions={
            <div className="d-flex flex-wrap align-items-center gap-2">
              <div style={{ minWidth: "200px" }}>
                <input
                  type="text"
                  className="linear-input"
                  placeholder="Email, ism yoki do'kon..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                />
              </div>
              <select
                aria-label="Foydalanuvchi roli bo'yicha filtr"
                className="linear-input"
                style={{ width: "auto", minWidth: "155px" }}
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value as UserRoleFilter)}
              >
                <option value="all">Barcha foydalanuvchilar</option>
                <option value="admins">Sayt Adminlari</option>
                <option value="owners">Do&apos;kon Egalari</option>
                <option value="telegram">Telegram ulanganlar</option>
                <option value="unverified">Tasdiqlanmaganlar</option>
                <option value="suspended">Bloklanganlar</option>
              </select>
              <Button variant="secondary" size="sm" icon={<IconDownload size={14} />} onClick={onExportCsv}>
                CSV
              </Button>
              <Badge variant="accent">{users.length} ta</Badge>
            </div>
          }
        >
          <CardTitle>Sayt Adminlari va Do&apos;kon Egalari</CardTitle>
        </CardHeader>
        <div className="table-responsive">
          <table className="linear-table">
            <thead>
              <tr>
                <th>Foydalanuvchi</th>
                <th>Do&apos;konlari</th>
                <th>Telegram ID</th>
                <th>Roli</th>
                <th>Holati</th>
                <th>Ro&apos;yxatdan o&apos;tgan</th>
                {isCurrentUserOwner && <th className="text-end">Boshqaruv</th>}
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="fw-semibold text-primary">{u.full_name || u.email}</div>
                    <div className="text-secondary small font-monospace" style={{ fontSize: "0.75rem" }}>
                      {u.email}
                    </div>
                  </td>
                  <td>
                    {u.organization_names && u.organization_names.length > 0 ? (
                      <div className="d-flex flex-wrap gap-1">
                        {u.organization_names.slice(0, 2).map((orgName) => (
                          <Badge key={orgName} variant="default">{orgName}</Badge>
                        ))}
                        {u.organization_names.length > 2 && (
                          <Badge variant="info">+{u.organization_names.length - 2}</Badge>
                        )}
                      </div>
                    ) : (
                      <span className="text-tertiary small">-</span>
                    )}
                  </td>
                  <td className="font-monospace text-secondary small">
                    {u.telegram_user_id ? String(u.telegram_user_id) : "-"}
                  </td>
                  <td>
                    {u.is_platform_owner ? (
                      <Badge variant="accent">Sayt egasi (Owner)</Badge>
                    ) : u.is_platform_admin ? (
                      <Badge variant="info">Sayt Admini</Badge>
                    ) : (
                      <Badge variant="default">Do&apos;kon egasi</Badge>
                    )}
                  </td>
                  <td>
                    {!u.is_active ? (
                      <Badge variant="danger" dot>Bloklangan</Badge>
                    ) : u.fully_verified === false ? (
                      <div className="d-flex flex-column gap-1">
                        <Badge variant="warning" dot>Tasdiqlanmagan</Badge>
                        <span className="text-tertiary" style={{ fontSize: "0.7rem" }}>
                          {u.verification_status === "pending_telegram"
                            ? "Telegram ulanmagan"
                            : u.verification_status === "pending_email"
                              ? "Email OTP kutilmoqda"
                              : "Email & TG tasdiqlanmagan"}
                        </span>
                      </div>
                    ) : (
                      <Badge variant="success" dot>Faol</Badge>
                    )}
                  </td>
                  <td className="text-secondary small font-monospace">
                    {u.created_at ? new Date(u.created_at).toLocaleDateString() : "-"}
                  </td>
                  {isCurrentUserOwner && (
                    <td className="text-end">
                      {!u.is_platform_owner ? (
                        <div className="d-flex align-items-center justify-content-end gap-1.5">
                          {onToggleSiteAdmin && (
                            <Button
                              variant={u.is_platform_admin ? "secondary" : "primary"}
                              size="sm"
                              disabled={adminActionBusy}
                              onClick={async () => {
                                setAdminActionBusy(true);
                                try {
                                  await onToggleSiteAdmin(u.id, !u.is_platform_admin);
                                } finally {
                                  setAdminActionBusy(false);
                                }
                              }}
                            >
                              {u.is_platform_admin ? "Adminlikdan olish" : "Sayt admini qilish"}
                            </Button>
                          )}
                          {onToggleUserStatus && (
                            <button
                              type="button"
                              className={`linear-btn py-1 px-2 ${u.is_active ? "linear-btn-danger" : "linear-btn-secondary"}`}
                              disabled={adminActionBusy}
                              title={u.is_active ? "Foydalanuvchini bloklash" : "Foydalanuvchini faollashtirish"}
                              aria-label={u.is_active ? "Foydalanuvchini bloklash" : "Foydalanuvchini faollashtirish"}
                              onClick={async () => {
                                setAdminActionBusy(true);
                                try {
                                  await onToggleUserStatus(u.id, !u.is_active);
                                } finally {
                                  setAdminActionBusy(false);
                                }
                              }}
                            >
                              {u.is_active ? (
                                <IconUserOff size={14} />
                              ) : (
                                <IconUserCheck size={14} style={{ color: "var(--success)" }} />
                              )}
                            </button>
                          )}
                          {!u.is_platform_admin && (
                            <button
                              type="button"
                              className="linear-btn linear-btn-danger py-1 px-2"
                              disabled={adminActionBusy}
                              title="Foydalanuvchini tizimdan o'chirish"
                              aria-label="Foydalanuvchini o'chirish"
                              onClick={() => onRequestDeleteUser(u)}
                            >
                              <IconTrash size={14} />
                            </button>
                          )}
                        </div>
                      ) : (
                        <span className="text-secondary small">-</span>
                      )}
                    </td>
                  )}
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={isCurrentUserOwner ? 7 : 6} className="text-center py-4 text-secondary">
                    Foydalanuvchilar topilmadi
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
