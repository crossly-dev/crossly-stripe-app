import type {ExtensionContextValue} from '@stripe/ui-extension-sdk/context';
import {fetchStripeSignature} from '@stripe/ui-extension-sdk/utils';

import type {ErrorCode, Payload, Verb, VerbPayloads, VerbResponses} from './types';

const DEFAULT_API_BASE = 'https://crossly.net/api/stripe-app/ui/';

export type CrosslyContext = Pick<ExtensionContextValue, 'userContext' | 'environment'>;

export class CrosslyError extends Error {
  readonly code: ErrorCode;
  readonly status: number;

  constructor(code: ErrorCode, message: string, status: number) {
    super(message);
    this.name = 'CrosslyError';
    this.code = code;
    this.status = status;
  }
}

const KNOWN_CODES: ErrorCode[] = [
  'bad_signature',
  'not_installed',
  'not_linked',
  'not_found',
  'validation_error',
  'not_configured',
  'already_recorded',
];

/** Short, plain copy for each error code. */
export const errorMessage = (err: unknown): string => {
  if (!(err instanceof CrosslyError)) return 'Something went wrong. Try again.';
  switch (err.code) {
    case 'bad_signature':
      return 'Crossly could not verify this request. Reload the page and try again.';
    case 'not_installed':
      return 'Finish installing Crossly to use it here.';
    case 'not_linked':
      return 'Link this Stripe account to a Crossly store first.';
    case 'not_found':
      return 'Not found in Crossly.';
    case 'validation_error':
      return err.message || 'Check the values and try again.';
    case 'not_configured':
      return 'Crossly is temporarily unavailable. Try again later.';
    case 'already_recorded':
      return 'This line is already recorded in Crossly.';
    case 'network_error':
      return 'Could not reach Crossly. Check your connection and try again.';
    default:
      return err.message || 'Something went wrong. Try again.';
  }
};

const apiBase = (environment: ExtensionContextValue['environment']): string => {
  const constants = environment.constants;
  const fromManifest =
    constants && typeof constants === 'object' && !Array.isArray(constants)
      ? (constants as Record<string, unknown>).API_BASE
      : undefined;
  const base = typeof fromManifest === 'string' && fromManifest ? fromManifest : DEFAULT_API_BASE;
  return base.endsWith('/') ? base : `${base}/`;
};

/**
 * POST <API_BASE><verb> as a Stripe-signed request.
 *
 * The signed payload is `{livemode, ...payload}`; Stripe signs
 * `JSON.stringify({...signedPayload, user_id, account_id})`, so the body is built
 * with exactly those keys in exactly that order.
 */
export async function crosslyPost<V extends Verb>(
  verb: V,
  payload: VerbPayloads[V],
  ctx: CrosslyContext,
): Promise<VerbResponses[V]> {
  const {userContext, environment} = ctx;
  const signed: Payload = {
    livemode: environment.mode === 'live',
    ...(payload as Payload),
  };

  let response: Response;
  try {
    const signature = await fetchStripeSignature(signed);
    const body = JSON.stringify({
      ...signed,
      user_id: userContext.id,
      account_id: userContext.account.id,
    });
    response = await fetch(`${apiBase(environment)}${verb}`, {
      method: 'POST',
      headers: {
        'Stripe-Signature': signature,
        'Content-Type': 'application/json',
      },
      body,
    });
  } catch (err) {
    throw new CrosslyError(
      'network_error',
      err instanceof Error ? err.message : 'Network error',
      0,
    );
  }

  let json: unknown = null;
  try {
    json = await response.json();
  } catch {
    json = null;
  }

  if (!response.ok) {
    const error =
      json && typeof json === 'object' && 'error' in json
        ? ((json as {error?: {code?: string; message?: string}}).error ?? {})
        : {};
    const code = KNOWN_CODES.includes(error.code as ErrorCode)
      ? (error.code as ErrorCode)
      : 'unknown';
    throw new CrosslyError(code, error.message ?? `Request failed (${response.status})`, response.status);
  }

  return json as VerbResponses[V];
}

/** Format minor units as a currency amount. */
export const formatMoney = (amount: number, currency: string, locale?: string): string => {
  const code = currency.toUpperCase();
  try {
    const digits =
      new Intl.NumberFormat('en', {style: 'currency', currency: code}).resolvedOptions()
        .maximumFractionDigits ?? 2;
    return new Intl.NumberFormat(locale || undefined, {style: 'currency', currency: code}).format(
      amount / Math.pow(10, digits),
    );
  } catch {
    return `${(amount / 100).toFixed(2)} ${code}`;
  }
};
