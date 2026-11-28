"use client";

import type React from "react";
import { useEffect, useState } from "react";
import { playNotificationChime, showBrowserNotification } from "../../lib/sound";
import {
  api,
  type Conversation,
  type OrderItem,
  type Overview,
} from "../lib/dashboardApi";

interface SseEventPayload {
  conversation_id?: number;
  direction?: string;
  customer_name?: string;
  text?: string;
  reason?: string;
  product_summary?: string;
}

interface UseDashboardRealtimeParams {
  authenticated: boolean;
  zone: "platform" | "tenant";
  activeOrgId: number;
  fallbackOrgId?: number;
  selectedRef: React.MutableRefObject<number | null>;
  tabRef: React.MutableRefObject<string>;
  soundEnabledRef: React.MutableRefObject<boolean>;
  loadMessages: (id: number) => Promise<void>;
  setOverview: React.Dispatch<React.SetStateAction<Overview | null>>;
  setConversations: React.Dispatch<React.SetStateAction<Conversation[]>>;
  setOrders: React.Dispatch<React.SetStateAction<OrderItem[]>>;
  setSuccess: (msg: string) => void;
  setInfoToast: (msg: string) => void;
}

/**
 * Connects Server-Sent Events for the active tenant and manages a visibility-aware
 * 30-second fallback polling loop when SSE is unavailable.
 */
export function useDashboardRealtime({
  authenticated,
  zone,
  activeOrgId,
  fallbackOrgId,
  selectedRef,
  tabRef,
  soundEnabledRef,
  loadMessages,
  setOverview,
  setConversations,
  setOrders,
  setSuccess,
  setInfoToast,
}: UseDashboardRealtimeParams) {
  const [sseConnected, setSseConnected] = useState(false);

  useEffect(() => {
    if (!authenticated || zone === "platform" || typeof EventSource === "undefined") {
      setSseConnected(false);
      return;
    }

    const orgIdParam = activeOrgId || fallbackOrgId || 1;
    const streamUrl = `/api/events?organization_id=${encodeURIComponent(String(orgIdParam))}`;
    const source = new EventSource(streamUrl);

    const refreshInboxSummary = () => {
      api<Overview>("/admin/overview").then(setOverview).catch(() => {});
      api<Conversation[]>("/admin/conversations").then(setConversations).catch(() => {});
    };

    const parsePayload = (ev: MessageEvent): SseEventPayload => {
      try {
        return JSON.parse(ev.data || "{}") as SseEventPayload;
      } catch {
        return {};
      }
    };

    source.onopen = () => {
      setSseConnected(true);
    };

    source.addEventListener("connected", () => {
      setSseConnected(true);
    });

    source.addEventListener("message.created", (ev) => {
      const data = parsePayload(ev as MessageEvent);
      refreshInboxSummary();
      const targetConvId = Number(data.conversation_id || 0);
      if (targetConvId > 0 && selectedRef.current === targetConvId) {
        void loadMessages(targetConvId);
      }
      if (data.direction === "customer") {
        if (soundEnabledRef.current) {
          playNotificationChime("message");
        }
        const customerLabel = String(data.customer_name || "Mijoz");
        const snippet = String(data.text || "").slice(0, 75);
        if (tabRef.current !== "inbox" || selectedRef.current !== targetConvId) {
          setInfoToast(`${customerLabel}: ${snippet}`);
        }
        showBrowserNotification(`Yangi xabar: ${customerLabel}`, snippet);
      }
    });

    source.addEventListener("conversation.updated", () => {
      refreshInboxSummary();
    });

    source.addEventListener("handoff.required", (ev) => {
      const data = parsePayload(ev as MessageEvent);
      refreshInboxSummary();
      if (soundEnabledRef.current) {
        playNotificationChime("handoff");
      }
      const customerLabel = String(data.customer_name || "Mijoz");
      const reason = data.reason ? ` (${String(data.reason).slice(0, 60)})` : "";
      setInfoToast(`Operator kerak: ${customerLabel}${reason}`);
      showBrowserNotification("Operator yordami kerak", `${customerLabel}${reason}`);
    });

    source.addEventListener("order.created", (ev) => {
      const data = parsePayload(ev as MessageEvent);
      refreshInboxSummary();
      api<OrderItem[]>("/admin/orders").then(setOrders).catch(() => {});
      if (soundEnabledRef.current) {
        playNotificationChime("order");
      }
      const customerLabel = String(data.customer_name || "Mijoz");
      const prod = data.product_summary ? ` - ${String(data.product_summary).slice(0, 50)}` : "";
      setSuccess(`Yangi buyurtma: ${customerLabel}${prod}`);
      showBrowserNotification("Yangi buyurtma!", `${customerLabel}${prod}`);
    });

    source.onerror = () => {
      setSseConnected(false);
    };

    return () => {
      setSseConnected(false);
      source.close();
    };
  }, [
    authenticated,
    zone,
    activeOrgId,
    fallbackOrgId,
    loadMessages,
    selectedRef,
    tabRef,
    soundEnabledRef,
    setOverview,
    setConversations,
    setOrders,
    setSuccess,
    setInfoToast,
  ]);

  useEffect(() => {
    if (!authenticated || zone === "platform" || sseConnected) return;

    let lastPollAt = Date.now();
    const pollTick = () => {
      if (typeof document !== "undefined" && document.hidden) return;
      lastPollAt = Date.now();
      api<Overview>("/admin/overview").then(setOverview).catch(() => {});
      api<Conversation[]>("/admin/conversations").then(setConversations).catch(() => {});
      if (selectedRef.current !== null) {
        void loadMessages(selectedRef.current);
      }
    };

    const handleVisibilityChange = () => {
      if (typeof document !== "undefined" && !document.hidden && Date.now() - lastPollAt >= 5000) {
        pollTick();
      }
    };

    const interval = setInterval(pollTick, 30000);
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", handleVisibilityChange);
    }
    return () => {
      clearInterval(interval);
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", handleVisibilityChange);
      }
    };
  }, [authenticated, zone, sseConnected, loadMessages, selectedRef, setOverview, setConversations]);

  return { sseConnected };
}
