// Types for the Crossly backend the views call (POST <API_BASE><verb>).

export type Verb = 'status' | 'settings' | 'payment' | 'search' | 'match';

/** Values a signed payload may carry (fetchStripeSignature accepts JSON; the backend contract keeps it flat). */
export type PayloadValue = string | number | boolean;
export type Payload = Record<string, PayloadValue>;

export type ErrorCode =
  | 'bad_signature'
  | 'not_installed'
  | 'not_linked'
  | 'not_found'
  | 'validation_error'
  | 'not_configured'
  | 'already_recorded'
  | 'network_error'
  | 'unknown';

export type MatchRules = {
  metadataKeys: string[];
  matchProductName: boolean;
  matchTitle: boolean;
};

export type StatusResponse = {
  linked: boolean;
  livemode: boolean;
  store: {name: string} | null;
  enabled: boolean;
  rules: MatchRules;
  /** When !linked: open in a new tab to sign in to Crossly and link this Stripe account to a store. */
  linkUrl: string | null;
  /** Crossly's settings page for this integration. */
  dashboardUrl: string;
  /** Last 30 days. */
  counts: {recorded: number; unmatched: number};
};

export type SettingsResponse = StatusResponse;

export type ItemView = {
  id: string;
  title: string;
  sku: string | null;
  quantityAvailable: number;
  image: string | null;
  /** Opens the item in Crossly. */
  url: string;
};

export type DelistStatus = 'live' | 'delisting' | 'delisted' | 'sold' | 'failed' | 'draft';

export type DelistView = {
  platform: string;
  platformLabel: string;
  status: DelistStatus;
};

export type MatchedBy = 'crossly_item_id' | 'sku' | 'product_name' | 'title' | 'manual';

export type LineView = {
  index: number;
  name: string;
  quantity: number;
  /** Minor units. */
  amount: number;
  sku: string | null;
  matchedBy: MatchedBy | null;
  item: ItemView | null;
  /** Up to 5 candidates when unmatched. */
  suggestions: ItemView[];
  /** null = no Crossly sale recorded for this line. */
  sale: {id: string; orderId: string; url: string} | null;
  delists: DelistView[];
};

export type PaymentStatus =
  | 'recorded'
  | 'partial'
  | 'unmatched'
  | 'not_tracked'
  | 'disabled'
  | 'not_succeeded';

export type PaymentView = {
  /** pi_… (or ch_… for a charge with no PaymentIntent). */
  key: string;
  status: PaymentStatus;
  /** Minor units. */
  amount: number;
  /** Lower-case ISO currency. */
  currency: string;
  channel: 'pos' | 'online';
  source: 'checkout' | 'payment_link' | 'invoice' | 'terminal' | 'payment_intent' | 'charge';
  lines: LineView[];
};

export type PaymentResponse = {linked: boolean; payment: PaymentView};
export type MatchResponse = {linked: true; payment: PaymentView};
export type SearchResponse = {items: ItemView[]};

/** Payload of each verb, without the common `livemode` (added by crosslyPost). */
export type VerbPayloads = {
  status: Record<string, never>;
  settings: {
    enabled: boolean;
    metadata_keys: string;
    match_product_name: boolean;
    match_title: boolean;
  };
  payment: {object_id: string};
  search: {q: string};
  match: {object_id: string; line: number; item_id: string};
};

export type VerbResponses = {
  status: StatusResponse;
  settings: SettingsResponse;
  payment: PaymentResponse;
  search: SearchResponse;
  match: MatchResponse;
};
