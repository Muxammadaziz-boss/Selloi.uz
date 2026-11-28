"use client";

import type React from "react";
import { useState } from "react";
import {
  api,
  cleanTelegramUsername,
  getErrorMessage,
  type AdminUser,
  type PendingConfirmState,
} from "../lib/dashboardApi";

interface UseAdminManagementParams {
  admins: AdminUser[];
  setAdmins: React.Dispatch<React.SetStateAction<AdminUser[]>>;
  setBusy: (v: boolean) => void;
  setSuccess: (msg: string) => void;
  setError: (msg: string) => void;
  setPendingConfirm: (state: PendingConfirmState | null) => void;
  loadStoreData: () => Promise<void>;
}

/**
 * Manages store administrator invitations, deletions, roles, and fine-grained permissions.
 */
export function useAdminManagement({
  admins,
  setAdmins,
  setBusy,
  setSuccess,
  setError,
  setPendingConfirm,
  loadStoreData,
}: UseAdminManagementParams) {
  const [newAdminId, setNewAdminId] = useState("");
  const [newAdminName, setNewAdminName] = useState("");
  const [newAdminUsername, setNewAdminUsername] = useState("");
  const [newAdminRole, setNewAdminRole] = useState<"admin" | "moderator">("moderator");
  const [managingPermissionsAdmin, setManagingPermissionsAdmin] = useState<AdminUser | null>(null);

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminId.trim()) return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      await api("/admin/admins", {
        method: "POST",
        body: JSON.stringify({
          telegram_user_id: parseInt(newAdminId.trim(), 10),
          name: newAdminName.trim(),
          username: cleanTelegramUsername(newAdminUsername) || null,
          role: newAdminRole,
        }),
      });
      setSuccess("Yangi admin muvaffaqiyatli qo'shildi!");
      setNewAdminId("");
      setNewAdminName("");
      setNewAdminUsername("");
      await loadStoreData();
    } catch (err) {
      setError(getErrorMessage(err, "Admin qo'shishda xatolik"));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAdmin = async (telegram_user_id: number, name: string) => {
    const target = admins.find((a) => a.telegram_user_id === telegram_user_id);
    if (target?.role === "owner") {
      setError("Owner (Bosh admin)ni o'chirib bo'lmaydi");
      return;
    }
    setPendingConfirm({
      title: "Adminni o'chirish",
      message: `${name || telegram_user_id} adminlik huquqidan o'chirilsinmi?`,
      confirmText: "O'chirish",
      onConfirm: async () => {
        await api(`/admin/admins/${telegram_user_id}`, { method: "DELETE" });
        setSuccess(`${name || "Admin"} tizimdan muvaffaqiyatli o'chirildi.`);
        if (managingPermissionsAdmin?.telegram_user_id === telegram_user_id) {
          setManagingPermissionsAdmin(null);
        }
        await loadStoreData();
      },
    });
  };

  const handleTogglePermission = async (telegram_user_id: number, permission: string, currentVal: boolean) => {
    const target = admins.find((a) => a.telegram_user_id === telegram_user_id);
    if (target?.role === "owner") {
      setError("Owner ruxsatlarini o'zgartirib bo'lmaydi");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await api(`/admin/admins/${telegram_user_id}/permissions`, {
        method: "PATCH",
        body: JSON.stringify({ permission, value: !currentVal }),
      });
      setAdmins((prev) =>
        prev.map((a) =>
          a.telegram_user_id === telegram_user_id
            ? { ...a, permissions: { ...a.permissions, [permission]: !currentVal } }
            : a
        )
      );
      setManagingPermissionsAdmin((prev) =>
        prev && prev.telegram_user_id === telegram_user_id
          ? { ...prev, permissions: { ...prev.permissions, [permission]: !currentVal } }
          : prev
      );
      setSuccess("Ruxsat holati muvaffaqiyatli yangilandi");
    } catch (err) {
      setError(getErrorMessage(err, "Ruxsatni o'zgartirishda xatolik"));
    } finally {
      setBusy(false);
    }
  };

  const handleRoleChange = async (telegram_user_id: number, role: string) => {
    const target = admins.find((a) => a.telegram_user_id === telegram_user_id);
    if (target?.role === "owner") {
      setError("Owner rolini o'zgartirib bo'lmaydi");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await api<{ ok: boolean; role: "owner" | "admin" | "moderator"; permissions: Record<string, boolean> }>(
        `/admin/admins/${telegram_user_id}/role`,
        { method: "PATCH", body: JSON.stringify({ role }) }
      );
      setAdmins((prev) =>
        prev.map((a) =>
          a.telegram_user_id === telegram_user_id ? { ...a, role: res.role, permissions: res.permissions } : a
        )
      );
      setManagingPermissionsAdmin((prev) =>
        prev && prev.telegram_user_id === telegram_user_id
          ? { ...prev, role: res.role, permissions: res.permissions }
          : prev
      );
      setSuccess("Admin roli muvaffaqiyatli yangilandi");
    } catch (err) {
      setError(getErrorMessage(err, "Rolni o'zgartirishda xatolik"));
    } finally {
      setBusy(false);
    }
  };

  return {
    newAdminId,
    setNewAdminId,
    newAdminName,
    setNewAdminName,
    newAdminUsername,
    setNewAdminUsername,
    newAdminRole,
    setNewAdminRole,
    managingPermissionsAdmin,
    setManagingPermissionsAdmin,
    handleAddAdmin,
    handleDeleteAdmin,
    handleTogglePermission,
    handleRoleChange,
  };
}
