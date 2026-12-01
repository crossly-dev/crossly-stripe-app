import {useCallback, useEffect, useState} from 'react';
import type {ExtensionContextValue} from '@stripe/ui-extension-sdk/context';
import {
  Banner,
  Box,
  Button,
  Checkbox,
  Divider,
  Inline,
  Link,
  SettingsView,
  Spinner,
  Switch,
  TextField,
} from '@stripe/ui-extension-sdk/ui';

import {CROSSLY_HOME} from '../components/shared';
import {CrosslyError, crosslyPost, errorMessage} from '../lib/api';
import type {StatusResponse} from '../lib/types';

const DEFAULT_METADATA_KEYS = 'crossly_sku, sku';

type Form = {
  enabled: boolean;
  metadataKeys: string;
  matchProductName: boolean;
  matchTitle: boolean;
};

const formFromStatus = (s: StatusResponse): Form => ({
  enabled: s.enabled,
  metadataKeys: s.rules.metadataKeys.length > 0 ? s.rules.metadataKeys.join(', ') : DEFAULT_METADATA_KEYS,
  matchProductName: s.rules.matchProductName,
  matchTitle: s.rules.matchTitle,
});

const AppSettings = ({userContext, environment}: ExtensionContextValue) => {
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [form, setForm] = useState<Form>({
    enabled: true,
    metadataKeys: DEFAULT_METADATA_KEYS,
    matchProductName: true,
    matchTitle: false,
  });
  const [loading, setLoading] = useState(true);
  const [notInstalled, setNotInstalled] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | undefined>(undefined);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const s = await crosslyPost('status', {}, {userContext, environment});
      setNotInstalled(false);
      setStatus(s);
      setForm(formFromStatus(s));
    } catch (err) {
      if (err instanceof CrosslyError && err.code === 'not_installed') {
        setNotInstalled(true);
      } else {
        setLoadError(errorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  }, [userContext, environment]);

  useEffect(() => {
    void load();
  }, [load]);

  const linked = status?.linked === true;

  const onSave = async (values: {[name: string]: string}) => {
    if (!linked) {
      setStatusMessage('Link to Crossly first');
      return;
    }
    setStatusMessage('Saving…');
    try {
      const s = await crosslyPost(
        'settings',
        {
          enabled: form.enabled,
          metadata_keys: values.metadata_keys ?? form.metadataKeys,
          match_product_name: form.matchProductName,
          match_title: form.matchTitle,
        },
        {userContext, environment},
      );
      setStatus(s);
      setForm(formFromStatus(s));
      setStatusMessage('Saved');
    } catch (err) {
      setStatusMessage(errorMessage(err));
    }
  };

  return (
    <SettingsView onSave={onSave} statusMessage={statusMessage}>
      <Box css={{stack: 'y', gap: 'large'}}>
        {loading ? (
          <Box css={{stack: 'x', alignX: 'center', padding: 'large'}}>
            <Spinner />
          </Box>
        ) : notInstalled ? (
          <Banner
            type="caution"
            title="Finish installing Crossly"
            description="Crossly has not finished connecting to this Stripe account. Reinstall the app, then come back here."
            actions={<Button onPress={() => void load()}>Refresh</Button>}
          />
        ) : loadError ? (
          <Banner
            type="critical"
            title="Could not reach Crossly"
            description={loadError}
            actions={<Button onPress={() => void load()}>Try again</Button>}
          />
        ) : status ? (
          <Box css={{stack: 'y', gap: 'small'}}>
            <Inline css={{font: 'heading'}}>Crossly store</Inline>
            {linked ? (
              <Box css={{stack: 'y', gap: 'xsmall'}}>
                <Inline>Linked to {status.store?.name ?? 'your Crossly store'}</Inline>
                <Link href={status.dashboardUrl || CROSSLY_HOME} target="_blank" external>
                  Open in Crossly
                </Link>
              </Box>
            ) : (
              <Box css={{stack: 'y', gap: 'small'}}>
                <Inline css={{color: 'secondary'}}>Not linked</Inline>
                <Box css={{stack: 'x', gap: 'small'}}>
                  {status.linkUrl ? (
                    <Button type="primary" href={status.linkUrl} target="_blank">
                      Link to Crossly
                    </Button>
                  ) : null}
                  <Button onPress={() => void load()}>Refresh</Button>
                </Box>
              </Box>
            )}
          </Box>
        ) : null}

        <Divider />

        <Box css={{stack: 'y', gap: 'medium'}}>
          <Inline css={{font: 'heading'}}>Sales sync</Inline>
          <Switch
            name="enabled"
            label="Record Stripe sales in Crossly"
            description="Each successful payment is recorded as a Crossly sale, and the item is delisted from your other marketplaces."
            checked={form.enabled}
            disabled={!linked}
            onChange={(e) => setForm((f) => ({...f, enabled: e.target.checked}))}
          />
          <TextField
            name="metadata_keys"
            label="SKU metadata keys"
            description="Comma separated. Checked on the price, the product and the payment."
            value={form.metadataKeys}
            disabled={!linked}
            onChange={(e) => {
              const value = e.target.value;
              setForm((f) => ({...f, metadataKeys: value}));
            }}
          />
          <Checkbox
            name="match_product_name"
            label="Match the product name to a Crossly SKU"
            checked={form.matchProductName}
            disabled={!linked}
            onChange={(e) => setForm((f) => ({...f, matchProductName: e.target.checked}))}
          />
          <Checkbox
            name="match_title"
            label="Also match the product name to a Crossly item title (off by default; only when exactly one item has that title)"
            checked={form.matchTitle}
            disabled={!linked}
            onChange={(e) => setForm((f) => ({...f, matchTitle: e.target.checked}))}
          />
        </Box>

        <Divider />

        <Box css={{stack: 'y', gap: 'small'}}>
          <Inline css={{font: 'heading'}}>How matching works</Inline>
          <Inline css={{color: 'secondary'}}>
            A crossly_item_id in metadata wins. Next, a SKU from the metadata keys above on the price, the
            product or the payment. Then the product name, if turned on. Payments with no match wait for you
            on the payment page.
          </Inline>
        </Box>
      </Box>
    </SettingsView>
  );
};

export default AppSettings;
