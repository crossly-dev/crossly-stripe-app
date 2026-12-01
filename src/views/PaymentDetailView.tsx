import {useCallback, useEffect, useState} from 'react';
import type {ExtensionContextValue} from '@stripe/ui-extension-sdk/context';
import {
  Badge,
  Banner,
  Box,
  Button,
  ContextView,
  Divider,
  Inline,
  Link,
  Spinner,
  TextField,
} from '@stripe/ui-extension-sdk/ui';

import BrandIcon from './brand_icon.svg';
import {
  BRAND_COLOR,
  CROSSLY_HOME,
  DelistList,
  ItemCard,
  appSettingsUrl,
} from '../components/shared';
import {CrosslyError, crosslyPost, errorMessage, formatMoney} from '../lib/api';
import type {ItemView, LineView, PaymentStatus, PaymentView, StatusResponse} from '../lib/types';

const SEARCH_DEBOUNCE_MS = 300;

const PAYMENT_BADGE: Partial<
  Record<PaymentStatus, {label: string; type: 'positive' | 'warning' | 'neutral'}>
> = {
  recorded: {label: 'Recorded', type: 'positive'},
  partial: {label: 'Partly recorded', type: 'warning'},
  unmatched: {label: 'Needs a match', type: 'warning'},
};

type LinkState =
  | {kind: 'ok'}
  | {kind: 'not_installed'}
  | {kind: 'not_linked'; linkUrl: string | null};

const PaymentDetailView = ({userContext, environment}: ExtensionContextValue) => {
  const objectId = environment.objectContext?.id ?? null;
  const ctx = {userContext, environment};

  const [loading, setLoading] = useState(true);
  const [payment, setPayment] = useState<PaymentView | null>(null);
  const [linkState, setLinkState] = useState<LinkState>({kind: 'ok'});
  const [dashboardUrl, setDashboardUrl] = useState<string>(CROSSLY_HOME);
  const [error, setError] = useState<string | null>(null);

  const loadLinkState = useCallback(async () => {
    try {
      const status: StatusResponse = await crosslyPost('status', {}, {userContext, environment});
      setDashboardUrl(status.dashboardUrl || CROSSLY_HOME);
      setLinkState(status.linked ? {kind: 'ok'} : {kind: 'not_linked', linkUrl: status.linkUrl});
    } catch (err) {
      if (err instanceof CrosslyError && err.code === 'not_installed') {
        setLinkState({kind: 'not_installed'});
      } else {
        setLinkState({kind: 'not_linked', linkUrl: null});
      }
    }
  }, [userContext, environment]);

  const loadPayment = useCallback(async () => {
    if (!objectId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await crosslyPost('payment', {object_id: objectId}, {userContext, environment});
      if (!res.linked) {
        setPayment(null);
        await loadLinkState();
      } else {
        setLinkState({kind: 'ok'});
        setPayment(res.payment);
        // Point the header link at the Crossly integration page.
        crosslyPost('status', {}, {userContext, environment})
          .then((s) => setDashboardUrl(s.dashboardUrl || CROSSLY_HOME))
          .catch(() => undefined);
      }
    } catch (err) {
      if (err instanceof CrosslyError && err.code === 'not_installed') {
        setLinkState({kind: 'not_installed'});
      } else if (err instanceof CrosslyError && err.code === 'not_linked') {
        await loadLinkState();
      } else {
        setError(errorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  }, [objectId, userContext, environment, loadLinkState]);

  useEffect(() => {
    void loadPayment();
  }, [loadPayment]);

  return (
    <ContextView
      title="Crossly"
      description="The Crossly item sold in this payment"
      brandColor={BRAND_COLOR}
      brandIcon={BrandIcon}
      externalLink={{label: 'Open Crossly', href: dashboardUrl}}
    >
      {loading ? (
        <Box css={{stack: 'x', alignX: 'center', padding: 'large'}}>
          <Spinner />
        </Box>
      ) : !objectId ? (
        <Inline css={{color: 'secondary'}}>Open a payment to see its Crossly item.</Inline>
      ) : linkState.kind === 'not_installed' ? (
        <Banner
          type="caution"
          title="Finish installing Crossly"
          description="Open the app settings to finish setting up Crossly."
          actions={
            <Button href={appSettingsUrl(environment)}>
              Open settings
            </Button>
          }
        />
      ) : linkState.kind === 'not_linked' ? (
        <NotLinkedBanner linkUrl={linkState.linkUrl} onRetry={loadPayment} />
      ) : error ? (
        <Banner
          type="critical"
          title="Could not load this payment"
          description={error}
          actions={<Button onPress={() => void loadPayment()}>Try again</Button>}
        />
      ) : payment ? (
        <PaymentBody
          payment={payment}
          ctx={ctx}
          objectId={objectId}
          onPayment={setPayment}
          onReload={loadPayment}
        />
      ) : null}
    </ContextView>
  );
};

const NotLinkedBanner = ({
  linkUrl,
  onRetry,
}: {
  linkUrl: string | null;
  onRetry: () => Promise<void>;
}) => (
  <Banner
    type="caution"
    title="Link Crossly"
    description="Link this Stripe account to your Crossly store to record sales."
    actions={
      <Box css={{stack: 'x', gap: 'small'}}>
        {linkUrl ? (
          <Button type="primary" href={linkUrl} target="_blank">
            Link to Crossly
          </Button>
        ) : null}
        <Button onPress={() => void onRetry()}>Refresh</Button>
      </Box>
    }
  />
);

type Ctx = Pick<ExtensionContextValue, 'userContext' | 'environment'>;

const PaymentBody = ({
  payment,
  ctx,
  objectId,
  onPayment,
  onReload,
}: {
  payment: PaymentView;
  ctx: Ctx;
  objectId: string;
  onPayment: (p: PaymentView) => void;
  onReload: () => Promise<void>;
}) => {
  const badge = PAYMENT_BADGE[payment.status];
  const canMatch = payment.status !== 'not_succeeded' && payment.status !== 'disabled';

  return (
    <Box css={{stack: 'y', gap: 'medium'}}>
      <Box css={{stack: 'x', distribute: 'space-between', alignY: 'center'}}>
        <Inline css={{font: 'heading'}}>{formatMoney(payment.amount, payment.currency)}</Inline>
        {badge ? <Badge type={badge.type}>{badge.label}</Badge> : null}
      </Box>

      {payment.status === 'not_succeeded' ? (
        <Banner title="Not paid yet" description="Crossly records the sale once this payment succeeds." />
      ) : null}

      {payment.status === 'disabled' ? (
        <Banner
          title="Sync is off"
          description="Turn on sync to record Stripe sales in Crossly."
          actions={
            <Button href={appSettingsUrl(ctx.environment)}>
              Open settings
            </Button>
          }
        />
      ) : null}

      {payment.status === 'not_tracked' ? (
        <Banner
          title="Not recorded"
          description="Paid before Crossly was connected (or while sync was off). Record it by hand."
        />
      ) : null}

      {payment.lines.length === 0 ? (
        <Inline css={{color: 'secondary'}}>No line items on this payment.</Inline>
      ) : (
        payment.lines.map((line, i) => (
          <Box key={line.index} css={{stack: 'y', gap: 'medium'}}>
            {i > 0 ? <Divider /> : null}
            <LineBlock
              line={line}
              currency={payment.currency}
              canMatch={canMatch}
              ctx={ctx}
              objectId={objectId}
              onPayment={onPayment}
              onReload={onReload}
            />
          </Box>
        ))
      )}
    </Box>
  );
};

const LineBlock = ({
  line,
  currency,
  canMatch,
  ctx,
  objectId,
  onPayment,
  onReload,
}: {
  line: LineView;
  currency: string;
  canMatch: boolean;
  ctx: Ctx;
  objectId: string;
  onPayment: (p: PaymentView) => void;
  onReload: () => Promise<void>;
}) => (
  <Box css={{stack: 'y', gap: 'small'}}>
    <Box css={{stack: 'x', distribute: 'space-between', alignY: 'top', gap: 'small'}}>
      <Box css={{stack: 'y', gap: 'xxsmall'}}>
        <Inline css={{font: 'bodyEmphasized'}}>
          {line.name} × {line.quantity}
        </Inline>
        {line.sku ? (
          <Inline css={{font: 'caption', color: 'secondary'}}>SKU {line.sku}</Inline>
        ) : null}
      </Box>
      <Box css={{stack: 'y', gap: 'xxsmall', alignX: 'end'}}>
        <Inline>{formatMoney(line.amount, currency)}</Inline>
        {line.sale ? (
          <Badge type="positive">Recorded</Badge>
        ) : (
          <Badge type="neutral">Not recorded</Badge>
        )}
      </Box>
    </Box>

    {canMatch && !line.sale ? (
      <ManualMatch line={line} ctx={ctx} objectId={objectId} onPayment={onPayment} onReload={onReload} />
    ) : line.item ? (
      <ItemCard item={line.item} />
    ) : null}

    {line.sale ? (
      <Link href={line.sale.url} target="_blank" external>
        View sale in Crossly
      </Link>
    ) : null}

    <DelistList delists={line.delists} />
  </Box>
);

const ManualMatch = ({
  line,
  ctx,
  objectId,
  onPayment,
  onReload,
}: {
  line: LineView;
  ctx: Ctx;
  objectId: string;
  onPayment: (p: PaymentView) => void;
  onReload: () => Promise<void>;
}) => {
  const {userContext, environment} = ctx;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ItemView[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [recordingId, setRecordingId] = useState<string | null>(null);
  const [matchError, setMatchError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      setSearching(true);
      setSearchError(null);
      crosslyPost('search', {q: query.trim()}, {userContext, environment})
        .then((res) => {
          if (!cancelled) setResults(res.items);
        })
        .catch((err) => {
          if (!cancelled) setSearchError(errorMessage(err));
        })
        .finally(() => {
          if (!cancelled) setSearching(false);
        });
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, query, userContext, environment]);

  const record = async (item: ItemView) => {
    setRecordingId(item.id);
    setMatchError(null);
    try {
      const res = await crosslyPost(
        'match',
        {object_id: objectId, line: line.index, item_id: item.id},
        {userContext, environment},
      );
      onPayment(res.payment);
    } catch (err) {
      if (err instanceof CrosslyError && err.code === 'already_recorded') {
        await onReload();
      } else {
        setMatchError(errorMessage(err));
      }
    } finally {
      setRecordingId(null);
    }
  };

  const suggestions = line.suggestions.filter((s) => s.id !== line.item?.id);
  const shownIds = new Set([...suggestions.map((s) => s.id), ...(line.item ? [line.item.id] : [])]);
  const searchResults = results.filter((r) => !shownIds.has(r.id));

  const renderItem = (item: ItemView) => (
    <ItemCard
      key={item.id}
      item={item}
      action={{
        label: 'Record sale',
        onPress: () => void record(item),
        pending: recordingId === item.id,
        disabled: recordingId !== null && recordingId !== item.id,
      }}
    />
  );

  return (
    <Box css={{stack: 'y', gap: 'small'}}>
      {line.item ? (
        <Box css={{stack: 'y', gap: 'small'}}>
          <Inline css={{font: 'caption', color: 'secondary'}}>Matched item</Inline>
          {renderItem(line.item)}
        </Box>
      ) : (
        <Inline css={{color: 'secondary', font: 'caption'}}>No Crossly item matched this line.</Inline>
      )}

      {matchError ? <Banner type="critical" title="Could not record the sale" description={matchError} /> : null}

      {suggestions.length > 0 ? (
        <Box css={{stack: 'y', gap: 'small'}}>
          <Inline css={{font: 'caption', color: 'secondary'}}>Suggestions</Inline>
          {suggestions.map(renderItem)}
        </Box>
      ) : null}

      {!open ? (
        <Button onPress={() => setOpen(true)}>{line.item ? 'Pick another item' : 'Match manually'}</Button>
      ) : (
        <Box css={{stack: 'y', gap: 'small'}}>
          <TextField
            label="Search Crossly"
            placeholder="Title or SKU"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {searching ? (
            <Box css={{stack: 'x', alignX: 'center', padding: 'small'}}>
              <Spinner size="small" />
            </Box>
          ) : searchError ? (
            <Inline css={{color: 'critical', font: 'caption'}}>{searchError}</Inline>
          ) : searchResults.length === 0 ? (
            <Inline css={{color: 'secondary', font: 'caption'}}>No items found.</Inline>
          ) : (
            searchResults.map(renderItem)
          )}
        </Box>
      )}
    </Box>
  );
};

export default PaymentDetailView;
