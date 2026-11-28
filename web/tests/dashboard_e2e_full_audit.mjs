import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import net from "node:net";
import { createHmac } from "node:crypto";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WEB_DIR = path.resolve(__dirname, "..");
const ARTIFACT_SCREENSHOT_DIR = process.env.AUDIT_SCREENSHOT_DIR || "";

function getLaunchOptions() {
  const opts = { headless: true };
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    opts.executablePath = process.env.CHROME_PATH;
    return opts;
  }
  if (process.platform === "win32") {
    for (const c of [
      "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
      "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    ]) {
      if (fs.existsSync(c)) {
        opts.executablePath = c;
        return opts;
      }
    }
  }
  return opts;
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      const port = typeof addr === "object" && addr ? addr.port : 3199;
      srv.close(() => resolve(port));
    });
  });
}

async function waitForHttpReady(url, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url, { redirect: "manual" });
      if (res.status < 500) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

function createSignedSessionCookie(payload, secret) {
  const data = Buffer.from(
    JSON.stringify({
      ...payload,
      issuedAt: payload.issuedAt || Math.floor(Date.now() / 1000),
    })
  ).toString("base64url");
  const sig = createHmac("sha256", secret).update(`ai-sales:v2:${data}`).digest("hex");
  return `v2.${data}.${sig}`;
}

function buildMockPayload(apiPath, method = "GET", reqUserId = 101) {
  if (apiPath.startsWith("/admin/overview")) {
    return {
      conversations: 24,
      ai_active: 19,
      human_takeover: 5,
      knowledge_posts: 48,
      orders: 12,
    };
  }
  if (apiPath.startsWith("/admin/conversations")) {
    if (apiPath.includes("/messages")) {
      return [
        { id: 1, direction: "customer", text: "Salom, Asus TUF F15 RTX 4060 bormi?", created_at: new Date().toISOString() },
        { id: 2, direction: "assistant", text: "Assalomu alaykum! Ha, Asus TUF F15 RTX 4060 mavjud: $950, 1 yil kafolat.", created_at: new Date().toISOString() },
      ];
    }
    return [
      {
        id: 101,
        customer_name: "Aziz Karimov",
        username: "aziz_k",
        chat_id: 9001122,
        status: "ai_active",
        note: "VIP mijoz",
        last_message_at: new Date().toISOString(),
      },
      {
        id: 102,
        customer_name: "Madina Aliyeva",
        username: "madina_a",
        chat_id: 9001123,
        status: "human_takeover",
        last_message_at: new Date().toISOString(),
      },
    ];
  }
  if (apiPath.startsWith("/admin/knowledge")) {
    return [
      {
        id: 1,
        channel_username: "techhub_uz",
        telegram_message_id: 42,
        text: "Asus TUF Gaming F15 Qora — RTX 4060 / 16GB RAM / 512GB SSD — $950",
        image_description: "Qora rangli o'yin noutbuki",
      },
    ];
  }
  if (apiPath.startsWith("/admin/channels")) {
    return [{ id: 1, channel_username: "techhub_uz", title: "TechHub UZ", is_active: true, posts_count: 48 }];
  }
  if (apiPath.startsWith("/admin/products/reindex")) {
    return { ok: true, products_total: 2, products_embedded: 2, products_pending: 0, posts_total: 1, posts_embedded: 1, posts_pending: 0, products_updated: 1, updated_count: 1, hybrid_search: "hnsw_fts" };
  }
  if (apiPath.startsWith("/admin/knowledge/reindex")) {
    return { ok: true, products_total: 2, products_embedded: 1, products_pending: 1, posts_total: 1, posts_embedded: 1, posts_pending: 0, posts_updated: 0, updated_count: 0, hybrid_search: "hnsw_fts" };
  }
  if (apiPath.startsWith("/admin/search/index-status")) {
    return { products_total: 2, products_embedded: 1, products_pending: 1, posts_total: 1, posts_embedded: 1, posts_pending: 0, hybrid_search: "hnsw_fts" };
  }
  if (apiPath.startsWith("/admin/products")) {
    return [
      { id: "LAP-01", db_id: 1, name: "Asus TUF Gaming F15", category: "Gaming", specs: "RTX 4060, 16GB RAM", price: "$950", stock: "In Stock", warranty: "1 yil", has_embedding: true },
      { id: "PHN-02", db_id: 2, name: "iPhone 16 Pro 256GB", category: "Smartfonlar", specs: "256GB Desert Titanium", price: "$1,199", stock: "Low Stock", warranty: "1 yil", has_embedding: false },
    ];
  }
  if (apiPath.startsWith("/admin/orders")) {
    return [
      {
        id: "ORD-101",
        db_id: 101,
        conversation_id: 101,
        customer: "Aziz Karimov",
        username: "aziz_k",
        phone: "+998901234567",
        product: "Asus TUF Gaming F15",
        address: "Toshkent, Chilonzor",
        amount: "$950",
        status: "Confirmed",
        date: new Date().toISOString(),
        channel: "@techhub_uz",
      },
    ];
  }
  if (apiPath.startsWith("/admin/customers")) {
    return [
      { id: 1, telegram_user_id: 9001122, name: "Aziz Karimov", username: "aziz_k", phone: "+998901234567", total_orders: 3, total_spent: "$2,850", notes: "Tez yetkazish" },
    ];
  }
  if (apiPath.startsWith("/admin/analytics")) {
    return {
      total_conversations: 140,
      conversion_rate: 18.5,
      avg_response_time_sec: 1.8,
      daily_series: [
        { date: "2026-11-24", conversations: 18, orders: 3 },
        { date: "2026-11-25", conversations: 25, orders: 5 },
        { date: "2026-11-26", conversations: 32, orders: 6 },
      ],
    };
  }
  if (apiPath.startsWith("/admin/admins")) {
    return [
      { id: 1, telegram_user_id: 777101, name: "Store Owner", username: "owner_uz", role: "owner", permissions: {}, is_active: true },
    ];
  }
  if (apiPath.startsWith("/admin/team/invites")) {
    return [];
  }
  if (apiPath.startsWith("/admin/team/members") || apiPath.startsWith("/admin/team")) {
    return {
      members: [{ id: 101, email: "store@selloi.uz", full_name: "TechHub Store Owner", role: "owner", is_active: true }],
      invites: [],
    };
  }
  if (apiPath.startsWith("/admin/settings")) {
    return { public_channel: "techhub_uz" };
  }
  if (apiPath.startsWith("/admin/logs")) {
    return { logs: [{ id: 1, action: "order_created", actor: "AI Bot", details: "ORD-101 created", created_at: new Date().toISOString() }] };
  }
  if (apiPath.startsWith("/admin/payments/config")) {
    return { provider: "tezcheck", is_enabled: false, click_enabled: false, payme_enabled: false };
  }
  if (apiPath.startsWith("/admin/followup/config")) {
    return { config: { is_enabled: true, first_delay_minutes: 30, second_delay_minutes: 180 }, history: [], stats: { sent: 12, recovered: 4 } };
  }
  if (apiPath.startsWith("/admin/reports/config")) {
    return { config: { is_enabled: true, send_hour: 21, timezone: "Asia/Tashkent" }, history: [] };
  }
  if (apiPath.startsWith("/api/billing/invoices")) {
    return {
      invoices: [
        { id: "1", bill_id: "TC-DEMO-1001", plan_code: "ultra", billing_cycle: "monthly", amount: 99900000, amount_uzs: 999000, currency: "UZS", status: "paid", created_at: new Date().toISOString() },
      ],
    };
  }
  if (apiPath.startsWith("/api/billing/checkout/quote")) {
    return { plan_code: "ultra", billing_cycle: "monthly", currency: "UZS", amount: 99900000, formatted: "999 000 so'm", is_custom_offer: false };
  }
  if (apiPath.startsWith("/api/subscription")) {
    return {
      organization_id: 1,
      subscription_id: 1,
      plan_code: "ultra",
      plan_name: "ULTRA",
      plan: { code: "ultra", name: "ULTRA", price_usd: 79 },
      status: "subscription_active",
      is_active: true,
      billing_cycle: "monthly",
      mega_discount_used: false,
      mega_discount_eligible: true,
      current_period_start: new Date().toISOString(),
      current_period_end: new Date(Date.now() + 20 * 86400 * 1000).toISOString(),
      days_remaining: 20,
      trial_days_remaining: 0,
      plan_prices: { monthly_uzs: 99900000, yearly_uzs: 999000000, monthly_usd: 79, yearly_usd: 790 },
    };
  }
  if (apiPath.startsWith("/api/usage")) {
    return { items: [{ key: "ai_messages", label: "AI xabarlar", used: 320, limit: 25000, percentage: 1.3 }] };
  }
  if (apiPath.startsWith("/api/plans")) {
    return {
      plans: [
        { id: 1, code: "start", name: "START", description: "Boshlang'ich do'konlar", price_monthly: 19, price_yearly: 190, price_monthly_uzs: 24400000, price_yearly_uzs: 244000000, price_promo_uzs: 1300000, currency: "UZS", is_featured: false, features: {}, limits: {} },
        { id: 2, code: "pro", name: "PRO", description: "O'sayotgan do'konlar", price_monthly: 39, price_yearly: 390, price_monthly_uzs: 49900000, price_yearly_uzs: 499000000, price_promo_uzs: 2600000, currency: "UZS", is_featured: true, features: {}, limits: {} },
        { id: 3, code: "ultra", name: "ULTRA", description: "Katta jamoalar", price_monthly: 79, price_yearly: 790, price_monthly_uzs: 99900000, price_yearly_uzs: 999000000, price_promo_uzs: 3900000, currency: "UZS", is_featured: false, features: {}, limits: {} },
      ],
    };
  }
  if (apiPath.startsWith("/api/organizations/current")) {
    return {
      id: 1,
      name: "TechHub Toshkent",
      slug: "techhub-toshkent",
      bot_username: "techhub_sales_bot",
      custom_system_prompt: "Sotuv konsultanti sifatida javob bering.",
    };
  }
  if (apiPath.startsWith("/api/organizations")) {
    return { organizations: [{ id: 1, name: "TechHub Toshkent", slug: "techhub-toshkent", plan: "ultra", is_owner: true }] };
  }
  if (apiPath.startsWith("/api/v1/auth/me")) {
    const isOwner = Number(reqUserId) === 1;
    return {
      id: isOwner ? 1 : 101,
      email: isOwner ? "owner@selloi.uz" : "store@selloi.uz",
      full_name: isOwner ? "Platform Owner" : "TechHub Store Owner",
      telegram_user_id: isOwner ? 777001 : 777101,
      email_verified: true,
      has_real_email: true,
      fully_verified: true,
      missing_steps: [],
      smtp_configured: true,
      bot_username: "Selloi_ai_bot",
      has_password: true,
      is_platform_owner: isOwner,
      is_platform_admin: isOwner,
      token_version: 1,
    };
  }
  if (apiPath.startsWith("/api/platform/metrics")) {
    return {
      mrr_usd: 1470, arr_usd: 17640, arpu_usd: 49, total_organizations: 12,
      active_subscriptions: 9, trial_organizations: 3, churn_rate_percent: 2.1,
      total_ai_messages_this_month: 24500, total_ai_cost_usd: 38.4, gross_margin_percent: 97.4,
      plan_distribution: { start: 4, pro: 5, ultra: 3 },
    };
  }
  if (apiPath.startsWith("/api/platform/organizations")) {
    return {
      organizations: [
        { id: 1, name: "TechHub Toshkent", slug: "techhub-toshkent", category: "Elektronika", status: "active", plan: "ultra", subscription_status: "active", monthly_revenue_usd: 79, ai_messages_this_month: 320, ai_cost_usd: 0.45, orders_count: 18, owner_email: "store@selloi.uz" },
      ],
    };
  }
  if (apiPath.startsWith("/api/platform/users")) {
    return {
      users: [
        { id: 1, email: "owner@selloi.uz", full_name: "Platform Owner", email_verified: true, has_real_email: true, fully_verified: true, verification_status: "verified", is_platform_owner: true, is_platform_admin: true, is_active: true, organizations_count: 1, organization_names: ["Selloi"] },
      ],
    };
  }
  if (apiPath.startsWith("/api/platform/plans")) {
    return { plans: buildMockPayload("/api/plans").plans };
  }
  if (apiPath.startsWith("/api/platform/pricing/history")) {
    return { history: [] };
  }
  if (apiPath.startsWith("/api/platform/pricing/schedules")) {
    return { schedules: [] };
  }
  if (apiPath.startsWith("/api/platform/payment-testing/stats")) {
    return {
      total_tests: 4,
      pending_tests: 1,
      sandbox: { total_count: 4, simulated_paid_uzs: 45000, simulated_paid_tiyin: 4500000, is_revenue: false },
      live: { total_count: 0, collected_paid_uzs: 0, collected_paid_tiyin: 0, is_revenue: true, settlement_note: "" },
    };
  }
  if (apiPath.startsWith("/api/platform/payment-testing")) {
    return {
      tests: [],
      items: [
        {
          test_id: "pt_mock_1",
          admin_email: "owner@selloi.uz",
          amount_uzs: 1000,
          amount_tiyin: 100000,
          currency: "UZS",
          environment: "test",
          provider: "tezcheck",
          status: "pending",
          external_reference: "ref_mock_1",
          payment_purpose: "diagnostic",
          created_at: "2026-11-28T12:00:00Z",
        },
      ],
    };
  }
  if (apiPath.startsWith("/api/platform/system-health")) {
    return { database: "healthy", latency_ms: 4, status: "ok", version: "2.0.0" };
  }
  if (apiPath.startsWith("/api/platform/audit-logs") || apiPath.startsWith("/api/platform/usage")) {
    return { logs: [], items: [], organizations: [] };
  }
  return method === "GET" ? {} : { ok: true };
}

function extractUserIdFromAuthHeader(authHeader) {
  try {
    const raw = String(authHeader || "");
    const token = raw.startsWith("Bearer ") ? raw.slice(7).trim() : "";
    const parts = token.split(".");
    if (parts.length >= 2) {
      const json = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf-8"));
      return Number(json.sub || json.user_id || 101);
    }
  } catch {
    // ignore
  }
  return 101;
}

async function startMockBackendServer(port) {
  const server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url || "/", `http://127.0.0.1:${port}`);
    const reqUserId = extractUserIdFromAuthHeader(req.headers.authorization);
    const payload = buildMockPayload(reqUrl.pathname, req.method || "GET", reqUserId);
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(payload));
  });
  await new Promise((resolve) => server.listen(port, "127.0.0.1", resolve));
  return server;
}

async function attachBrowserMocks(page, userPayload) {
  let productsReindexed = false;
  await page.route("**/api/proxy**", async (route) => {
    const reqUrl = new URL(route.request().url());
    const targetPath = decodeURIComponent(reqUrl.searchParams.get("path") || "");
    if (targetPath.endsWith("/avatar")) {
      await route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ detail: "Not found" }) });
      return;
    }
    if (targetPath.startsWith("/admin/products/reindex")) {
      productsReindexed = true;
    }
    if (targetPath.startsWith("/api/platform/payment-testing/pt_mock_1/sync")) {
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ detail: "TezCheck timeout simulation" }),
      });
      return;
    }
    let payload = buildMockPayload(targetPath, route.request().method(), userPayload.userId);
    if (productsReindexed && targetPath.startsWith("/admin/search/index-status")) {
      payload = { ...payload, products_embedded: 2, products_pending: 0 };
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(payload),
    });
  });
  await page.route("**/api/events**", async (route) => {
    await route.fulfill({ status: 200, contentType: "text/event-stream", body: "event: ping\ndata: {}\n\n" });
  });
  await page.route("**/api/auth/status**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ authenticated: true, user: userPayload }),
    });
  });
}

async function runAudit() {
  const sessionSecret = "selloi-dashboard-audit-secret-2026";
  const mockBackendPort = await getFreePort();
  const nextPort = await getFreePort();
  const mockBackend = await startMockBackendServer(mockBackendPort);
  const nextBin = path.join(WEB_DIR, "node_modules", "next", "dist", "bin", "next");

  const nextProc = spawn(process.execPath, [nextBin, "start", "-p", String(nextPort), "-H", "127.0.0.1"], {
    cwd: WEB_DIR,
    env: {
      ...process.env,
      SESSION_SECRET: sessionSecret,
      JWT_SECRET: "selloi-audit-jwt-secret-2026",
      BACKEND_URL: `http://127.0.0.1:${mockBackendPort}`,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  const baseUrl = `http://127.0.0.1:${nextPort}`;
  let browser;
  const findings = {
    overflows: [],
    violations: [],
    jsErrors: [],
    interactions: [],
    checkedTabs: 0,
  };

  try {
    await waitForHttpReady(baseUrl, 30000);
    browser = await chromium.launch(getLaunchOptions());
    const originUrl = new URL(baseUrl);

    const storeUser = {
      userId: 101,
      telegramUserId: 777101,
      email: "store@selloi.uz",
      fullName: "TechHub Store Owner",
      role: "owner",
      emailVerified: true,
      hasRealEmail: true,
      fullyVerified: true,
      missingSteps: [],
      organizationId: 1,
      isPlatformOwner: false,
      isPlatformAdmin: false,
    };

    const cookieVal = createSignedSessionCookie(storeUser, sessionSecret);

    // 1. Audit ALL 15 Tenant Tabs on Desktop (1440x900) & Mobile (375x812) across Classic/Dark + scan iOS/Light & Premium/Dark on representative tabs
    const ALL_TENANT_TABS = [
      "overview", "inbox", "knowledge", "products", "orders",
      "customers", "analytics", "settings", "admins", "team",
      "logs", "profile", "usage", "billing", "pricing",
    ];

    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await ctx.addCookies([{ name: "sales_session", value: cookieVal, domain: originUrl.hostname, path: "/", httpOnly: true, sameSite: "Lax" }]);
      const page = await ctx.newPage();
      page.on("pageerror", (e) => findings.jsErrors.push(`${page.url()}: ${e.message}`));
      await attachBrowserMocks(page, storeUser);

      // Navigate once to /dashboard
      await page.goto(`${baseUrl}/dashboard`, { waitUntil: "domcontentloaded" });
      await page.getByText("TechHub Toshkent").first().waitFor({ timeout: 10000 });

      for (const tab of ALL_TENANT_TABS) {
        await page.goto(`${baseUrl}/dashboard#${tab}`, { waitUntil: "domcontentloaded" });
        await page.waitForTimeout(300);
        findings.checkedTabs++;

        // Desktop overflow
        const deskOv = await page.evaluate(() => ({ w: document.documentElement.scrollWidth, iw: window.innerWidth }));
        if (deskOv.w > deskOv.iw + 2) {
          findings.overflows.push({ scope: `desktop#${tab}`, scrollWidth: deskOv.w, innerWidth: deskOv.iw });
        }

        // Desktop Axe
        const axeDesk = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
        for (const v of axeDesk.violations) {
          if (v.impact === "critical" || v.impact === "serious" || v.impact === "moderate") {
            findings.violations.push({
              scope: `desktop#${tab}`,
              impact: v.impact,
              id: v.id,
              help: v.help,
              count: v.nodes.length,
              sample: v.nodes.slice(0, 2).map((n) => n.target.join(" ")),
            });
          }
        }
      }

      // Check /products renders HNSW vector status badge and Reindex action button cleanly
      await page.goto(`${baseUrl}/dashboard#products`, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(300);
      const hnswBadgeVisible = await page.getByText("HNSW: 1/2").first().isVisible().catch(() => false);
      if (!hnswBadgeVisible) {
        findings.interactions.push("Expected HNSW: 1/2 index status badge visible on #products");
      } else {
        await page.getByRole("button", { name: /Vektor indeksni yangilash/i }).click();
        await page.waitForTimeout(250);
        const hnswUpdatedVisible = await page.getByText("HNSW: 2/2").first().isVisible().catch(() => false);
        if (!hnswUpdatedVisible) {
          findings.interactions.push("Expected HNSW: 2/2 after clicking Reindex button on #products");
        }
      }

      // Check Command Palette keyboard open/filter/Esc & Axe
      await page.goto(`${baseUrl}/dashboard#overview`, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(250);
      await page.keyboard.press("Control+k");
      const paletteVisible = await page.locator('[role="dialog"][aria-label*="Command Palette"]').isVisible().catch(() => false);
      if (!paletteVisible) {
        findings.interactions.push("Command Palette did not open on Control+k");
      } else {
        const axePal = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
        for (const v of axePal.violations) {
          findings.violations.push({
            scope: `command_palette`,
            impact: v.impact,
            id: v.id,
            help: v.help,
            count: v.nodes.length,
            sample: v.nodes.slice(0, 2).map((n) => n.target.join(" ")),
          });
        }
        await page.keyboard.press("Escape");
      }

      // Check /settings/billing?plan=pro&cycle=yearly preserves yearly button active
      await page.goto(`${baseUrl}/settings/billing?plan=pro&cycle=yearly`, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(450);
      const yearlyBtnClass = await page.getByRole("button", { name: /Yillik \(365 kun/i }).getAttribute("class").catch(() => "");
      if (!yearlyBtnClass || !yearlyBtnClass.includes("btn-primary")) {
        findings.interactions.push(`Expected yearly cycle active on /settings/billing?plan=pro&cycle=yearly, got class='${yearlyBtnClass}'`);
      }

      // Check Design Systems (ios/light, premium/dark) on key tabs (overview, inbox, products, billing)
      for (const combo of [{ design: "ios", theme: "light" }, { design: "premium", theme: "dark" }]) {
        await page.evaluate(({ design, theme }) => {
          localStorage.setItem("ai_sales_design_system", design);
          localStorage.setItem("ai_sales_theme", theme);
          document.documentElement.setAttribute("data-design", design);
          document.documentElement.setAttribute("data-theme", theme);
          document.documentElement.setAttribute("data-bs-theme", theme);
          document.documentElement.classList.remove("theme-dark", "theme-light");
          document.documentElement.classList.add(theme === "light" ? "theme-light" : "theme-dark");
        }, combo);
        for (const tab of ["overview", "inbox", "products", "billing"]) {
          await page.goto(`${baseUrl}/dashboard#${tab}`, { waitUntil: "domcontentloaded" });
          await page.waitForTimeout(250);
          const axeTheme = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
          for (const v of axeTheme.violations) {
            if (v.impact === "critical" || v.impact === "serious") {
              findings.violations.push({
                scope: `${combo.design}_${combo.theme}#${tab}`,
                impact: v.impact,
                id: v.id,
                help: v.help,
                count: v.nodes.length,
                sample: v.nodes.slice(0, 2).map((n) => n.target.join(" ")),
              });
            }
          }
        }
      }

      // Reset to dark classic & test ALL 15 tabs on Mobile 375x812
      await page.evaluate(() => {
        localStorage.setItem("ai_sales_design_system", "classic");
        localStorage.setItem("ai_sales_theme", "dark");
        document.documentElement.setAttribute("data-design", "classic");
        document.documentElement.setAttribute("data-theme", "dark");
        document.documentElement.setAttribute("data-bs-theme", "dark");
        document.documentElement.classList.remove("theme-light");
        document.documentElement.classList.add("theme-dark");
      });
      await page.setViewportSize({ width: 375, height: 812 });

      for (const tab of ALL_TENANT_TABS) {
        await page.goto(`${baseUrl}/dashboard#${tab}`, { waitUntil: "domcontentloaded" });
        await page.waitForTimeout(250);
        const mobOv = await page.evaluate(() => ({ w: document.documentElement.scrollWidth, iw: window.innerWidth }));
        if (mobOv.w > mobOv.iw + 2) {
          findings.overflows.push({ scope: `mobile_375#${tab}`, scrollWidth: mobOv.w, innerWidth: mobOv.iw });
        }
        if (ARTIFACT_SCREENSHOT_DIR && ["overview", "inbox", "products", "orders", "billing", "settings"].includes(tab)) {
          fs.mkdirSync(ARTIFACT_SCREENSHOT_DIR, { recursive: true });
          await page.screenshot({ path: path.join(ARTIFACT_SCREENSHOT_DIR, `mobile_${tab}.png`) });
        }
      }

      // Mobile drawer open + Escape test
      await page.goto(`${baseUrl}/dashboard#overview`, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(250);
      await page.getByRole("button", { name: "Menyuni ochish" }).click();
      await page.waitForTimeout(200);
      const closeBtnVisible = await page.getByRole("button", { name: "Menyuni yopish" }).isVisible().catch(() => false);
      if (!closeBtnVisible) {
        findings.interactions.push("Mobile sidebar drawer did not open");
      } else {
        await page.keyboard.press("Escape");
        await page.waitForTimeout(200);
        const stillOpen = await page.getByRole("button", { name: "Menyuni yopish" }).isVisible().catch(() => false);
        if (stillOpen) {
          findings.interactions.push("Mobile sidebar drawer did not close on Escape key");
        }
      }

      await ctx.close();
    }

    // 2. Audit Platform Owner Portal (/admin) across Desktop & Mobile
    {
      const ownerUser = {
        userId: 1,
        telegramUserId: 777001,
        email: "owner@selloi.uz",
        fullName: "Platform Owner",
        role: "owner",
        emailVerified: true,
        hasRealEmail: true,
        fullyVerified: true,
        missingSteps: [],
        organizationId: 1,
        isPlatformOwner: true,
        isPlatformAdmin: true,
      };
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await ctx.addCookies([{ name: "sales_session", value: createSignedSessionCookie(ownerUser, sessionSecret), domain: originUrl.hostname, path: "/", httpOnly: true, sameSite: "Lax" }]);
      const page = await ctx.newPage();
      page.on("pageerror", (e) => findings.jsErrors.push(`${page.url()}: ${e.message}`));
      page.on("dialog", async (dialog) => {
        findings.interactions.push(`Unexpected browser dialog on /admin: ${dialog.type()} - ${dialog.message()}`);
        await dialog.dismiss();
      });
      await attachBrowserMocks(page, ownerUser);

      await page.goto(`${baseUrl}/admin`, { waitUntil: "domcontentloaded" });
      await page.getByText("MRR").first().waitFor({ timeout: 10000 });
      const axeAdmin = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
      for (const v of axeAdmin.violations) {
        if (v.impact === "critical" || v.impact === "serious" || v.impact === "moderate") {
          findings.violations.push({
            scope: `desktop#/admin`,
            impact: v.impact,
            id: v.id,
            help: v.help,
            count: v.nodes.length,
            sample: v.nodes.slice(0, 2).map((n) => n.target.join(" ")),
          });
        }
      }

      // Payment Testing subtab: assert error shows Toast instead of native alert() and passes Axe
      await page.getByRole("button", { name: "Payment Testing" }).click();
      await page.getByText("pt_mock_1").first().waitFor({ timeout: 5000 });
      const syncBtn = page.getByRole("button", { name: "Provayderdan holatni yangilash" }).first();
      await syncBtn.click();
      const toastVisible = await page
        .locator('[role="alert"]')
        .filter({ hasText: /Sinxronizatsiya xatosi/i })
        .first()
        .isVisible()
        .catch(() => false);
      if (!toastVisible) {
        await page
          .locator('[role="alert"]')
          .filter({ hasText: /Sinxronizatsiya xatosi/i })
          .first()
          .waitFor({ timeout: 4000 })
          .catch(() => {
            findings.interactions.push("Expected Toast error alert on PaymentTestingStudio sync failure");
          });
      }

      await page.setViewportSize({ width: 375, height: 812 });
      await page.waitForTimeout(250);
      const mobAdminOv = await page.evaluate(() => ({ w: document.documentElement.scrollWidth, iw: window.innerWidth }));
      if (mobAdminOv.w > mobAdminOv.iw + 2) {
        findings.overflows.push({ scope: `mobile_375#/admin`, scrollWidth: mobAdminOv.w, innerWidth: mobAdminOv.iw });
      }
      await ctx.close();
    }

    // 3. Verify Dashboard 30s fallback polling pauses when document.hidden is true
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await ctx.addCookies([{ name: "sales_session", value: createSignedSessionCookie(storeUser, sessionSecret), domain: originUrl.hostname, path: "/", httpOnly: true, sameSite: "Lax" }]);
      const page = await ctx.newPage();
      await page.addInitScript(() => {
        const origSetInterval = window.setInterval.bind(window);
        window.__selloiPollCallbacks = [];
        window.setInterval = function (fn, delay, ...args) {
          if (delay === 30000 && typeof fn === "function") {
            window.__selloiPollCallbacks.push(() => fn(...args));
          }
          return origSetInterval(fn, delay, ...args);
        };
        let mockHidden = false;
        window.__setMockHidden = (val) => {
          mockHidden = Boolean(val);
        };
        Object.defineProperty(document, "hidden", {
          configurable: true,
          get: () => mockHidden,
        });
      });

      let overviewCalls = 0;
      await attachBrowserMocks(page, storeUser);
      // Force SSE disconnected so fallback 30s polling registers
      await page.route("**/api/events**", async (route) => {
        await route.fulfill({ status: 500, contentType: "text/plain", body: "offline" });
      });
      page.on("request", (req) => {
        if (req.url().includes("/api/proxy") && req.url().includes("overview")) {
          overviewCalls++;
        }
      });

      await page.goto(`${baseUrl}/dashboard#overview`, { waitUntil: "domcontentloaded" });
      await page.getByText("TechHub Toshkent").first().waitFor({ timeout: 10000 });
      await page.waitForTimeout(500);

      const registeredPolls = await page.evaluate(() => window.__selloiPollCallbacks.length);
      if (registeredPolls === 0) {
        findings.interactions.push("Expected 30s fallback polling interval to register when SSE is disconnected");
      } else {
        const beforeHidden = overviewCalls;
        await page.evaluate(() => {
          window.__setMockHidden(true);
          window.__selloiPollCallbacks.forEach((cb) => cb());
        });
        await page.waitForTimeout(250);
        if (overviewCalls !== beforeHidden) {
          findings.interactions.push(`Expected no fallback poll while document.hidden=true, saw ${overviewCalls - beforeHidden} extra calls`);
        }

        await page.evaluate(() => {
          window.__setMockHidden(false);
          window.__selloiPollCallbacks.forEach((cb) => cb());
        });
        await page.waitForTimeout(300);
        if (overviewCalls <= beforeHidden) {
          findings.interactions.push("Expected fallback poll to resume when document.hidden returns to false");
        }
      }
      await ctx.close();
    }

    console.log(JSON.stringify(findings, null, 2));
    if (
      findings.overflows.length > 0 ||
      findings.violations.length > 0 ||
      findings.jsErrors.length > 0 ||
      findings.interactions.length > 0
    ) {
      process.exitCode = 1;
    }
  } finally {
    if (browser) await browser.close();
    nextProc.kill("SIGTERM");
    mockBackend.close();
  }
}

runAudit().catch((err) => {
  console.error("[AUDIT ERROR]", err);
  process.exit(1);
});
