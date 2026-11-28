export type PricingSectionId = "plans" | "offers" | "history" | "simulator";

export interface OwnerPlan {
  id: number;
  code: string;
  name: string;
  description: string;
  price_monthly: number;
  price_yearly: number;
  price_monthly_uzs: number;
  price_yearly_uzs: number;
  price_promo_uzs?: number;
  price_version?: number;
  price_monthly_formatted: string;
  price_yearly_formatted: string;
  price_monthly_uzs_formatted: string;
  price_yearly_uzs_formatted: string;
  price_promo_uzs_formatted?: string;
  currency: string;
  is_active: boolean;
  is_public: boolean;
  is_featured: boolean;
  display_order: number;
  features: Record<string, unknown>;
  limits: Record<string, unknown>;
  active_subscribers: number;
  active_offers?: number;
  active_offers_count?: number;
}

export interface CustomerOffer {
  id: number;
  customer_id: number;
  plan_id: number;
  plan_code: string;
  plan_name: string;
  billing_interval: string;
  currency: string;
  discount_type: string;
  discount_value: number;
  discount_formatted: string;
  starts_at: string;
  expires_at: string;
  status: string;
  notes?: string | null;
  created_at: string;
}

export interface PriceHistoryEntry {
  id: number;
  plan_id: number;
  plan_code: string | null;
  billing_period?: string;
  price_monthly_cents?: number;
  price_yearly_cents?: number;
  price_monthly_uzs?: number;
  price_yearly_uzs?: number;
  previous_price_uzs?: number;
  new_price_uzs?: number;
  price_version?: number;
  currency: string;
  change_reason: string;
  effective_from: string | null;
  created_at: string | null;
}

export interface PricingAuditEntry {
  id: number;
  action: string;
  resource: string;
  resource_id: string | null;
  organization_id: number | null;
  metadata: Record<string, unknown>;
  created_at: string | null;
}

export interface CbuReference {
  currency: string;
  rate: number;
  rate_uzs_formatted: string;
  rate_date: string;
  source: string;
  is_stale: boolean;
  policy_notice: string;
}

export interface PricingSimulationTraceStep {
  step: number;
  action: string;
  outcome: string;
}

export interface PricingSimulationCalculation {
  catalog_base_price_formatted: string;
  discount_amount_formatted: string;
  effective_price_formatted: string;
  price_source: string;
  renewal_policy?: {
    will_change_on_renewal: boolean;
    explanation: string;
  } | null;
}

export interface PricingSimulationResult {
  currency: string;
  billing_interval: string;
  catalog_base_price?: number;
  discount_amount?: number;
  effective_price_formatted?: string;
  price_source?: string;
  will_change_on_renewal?: boolean;
  calculation?: PricingSimulationCalculation;
  trace?: PricingSimulationTraceStep[];
  calculation_trace?: string[];
}
