import type {ExtensionContextValue} from '@stripe/ui-extension-sdk/context';
import {Badge, Box, Button, Img, Inline, Link} from '@stripe/ui-extension-sdk/ui';

import type {DelistStatus, DelistView, ItemView} from '../lib/types';

export const BRAND_COLOR = '#0a0a0b';
export const CROSSLY_HOME = 'https://crossly.net/';
export const APP_ID = 'net.crossly.sales-sync';

/** The app's settings page in the Stripe Dashboard. */
export const appSettingsUrl = (environment: ExtensionContextValue['environment']): string =>
  `https://dashboard.stripe.com/${environment.mode === 'test' ? 'test/' : ''}settings/apps/${APP_ID}`;

const DELIST_BADGE: Record<
  DelistStatus,
  {label: string; type: 'neutral' | 'warning' | 'negative' | 'positive' | 'info'}
> = {
  live: {label: 'Live', type: 'info'},
  delisting: {label: 'Delisting', type: 'warning'},
  delisted: {label: 'Delisted', type: 'positive'},
  sold: {label: 'Sold', type: 'positive'},
  failed: {label: 'Failed', type: 'negative'},
  draft: {label: 'Draft', type: 'neutral'},
};

export const DelistList = ({delists}: {delists: DelistView[]}) => {
  if (delists.length === 0) return null;
  return (
    <Box css={{stack: 'y', gap: 'xsmall'}}>
      <Inline css={{font: 'caption', color: 'secondary'}}>Other marketplaces</Inline>
      {delists.map((d) => (
        <Box key={d.platform} css={{stack: 'x', distribute: 'space-between', alignY: 'center'}}>
          <Inline css={{font: 'caption'}}>{d.platformLabel}</Inline>
          <Badge type={DELIST_BADGE[d.status].type}>{DELIST_BADGE[d.status].label}</Badge>
        </Box>
      ))}
    </Box>
  );
};

type ItemCardProps = {
  item: ItemView;
  /** Optional action rendered under the item details (e.g. "Record sale"). */
  action?: {label: string; onPress: () => void; pending?: boolean; disabled?: boolean};
};

export const ItemCard = ({item, action}: ItemCardProps) => (
  <Box
    css={{
      stack: 'x',
      gap: 'small',
      padding: 'small',
      keyline: 'neutral',
      borderRadius: 'medium',
      alignY: 'top',
    }}
  >
    {item.image ? <Img src={item.image} alt={item.title} width={48} height={48} /> : null}
    <Box css={{stack: 'y', gap: 'xxsmall', width: 'fill'}}>
      <Inline css={{font: 'bodyEmphasized'}}>{item.title}</Inline>
      <Inline css={{font: 'caption', color: 'secondary'}}>
        {item.sku ? `SKU ${item.sku} · ` : ''}
        {item.quantityAvailable} left
      </Inline>
      <Box css={{stack: 'x', gap: 'small', alignY: 'center'}}>
        {action ? (
          <Button
            size="small"
            type="primary"
            onPress={action.onPress}
            pending={action.pending}
            disabled={action.disabled}
          >
            {action.label}
          </Button>
        ) : null}
        <Link href={item.url} target="_blank" external>
          Open in Crossly
        </Link>
      </Box>
    </Box>
  </Box>
);
