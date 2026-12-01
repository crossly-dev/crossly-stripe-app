import {useCallback, useEffect, useState} from 'react';
import type {ExtensionContextValue} from '@stripe/ui-extension-sdk/context';
import {
  Badge,
  Banner,
  Box,
  Button,
  ContextView,
  Inline,
  Link,
  Spinner,
} from '@stripe/ui-extension-sdk/ui';

import BrandIcon from './brand_icon.svg';
import {BRAND_COLOR, CROSSLY_HOME, appSettingsUrl} from '../components/shared';
import {CrosslyError, crosslyPost, errorMessage} from '../lib/api';
import type {StatusResponse} from '../lib/types';

const DrawerDefaultView = ({userContext, environment}: ExtensionContextValue) => {
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [notInstalled, setNotInstalled] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setStatus(await crosslyPost('status', {}, {userContext, environment}));
      setNotInstalled(false);
    } catch (err) {
      if (err instanceof CrosslyError && err.code === 'not_installed') {
        setNotInstalled(true);
      } else {
        setError(errorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  }, [userContext, environment]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <ContextView
      title="Crossly"
      description="Record your Stripe sales in Crossly"
      brandColor={BRAND_COLOR}
      brandIcon={BrandIcon}
      externalLink={{label: 'Open Crossly', href: status?.dashboardUrl || CROSSLY_HOME}}
    >
      {loading ? (
        <Box css={{stack: 'x', alignX: 'center', padding: 'large'}}>
          <Spinner />
        </Box>
      ) : notInstalled ? (
        <Banner
          type="caution"
          title="Finish installing Crossly"
          description="Open the app settings to finish setting up Crossly."
          actions={<Button href={appSettingsUrl(environment)}>Open settings</Button>}
        />
      ) : error ? (
        <Banner
          type="critical"
          title="Could not reach Crossly"
          description={error}
          actions={<Button onPress={() => void load()}>Try again</Button>}
        />
      ) : status ? (
        <Box css={{stack: 'y', gap: 'medium'}}>
          {!status.linked ? (
            <Banner
              type="caution"
              title="Link Crossly"
              description="Link this Stripe account to your Crossly store to record sales."
              actions={
                <Box css={{stack: 'x', gap: 'small'}}>
                  {status.linkUrl ? (
                    <Button type="primary" href={status.linkUrl} target="_blank">
                      Link to Crossly
                    </Button>
                  ) : null}
                  <Button onPress={() => void load()}>Refresh</Button>
                </Box>
              }
            />
          ) : (
            <Box css={{stack: 'y', gap: 'small'}}>
              <Box css={{stack: 'x', distribute: 'space-between', alignY: 'center'}}>
                <Inline css={{font: 'bodyEmphasized'}}>{status.store?.name ?? 'Crossly store'}</Inline>
                {status.enabled ? <Badge type="positive">Sync on</Badge> : <Badge type="neutral">Sync off</Badge>}
              </Box>
              <Box css={{stack: 'x', distribute: 'space-between'}}>
                <Inline css={{color: 'secondary'}}>Recorded, last 30 days</Inline>
                <Inline>{status.counts.recorded}</Inline>
              </Box>
              <Box css={{stack: 'x', distribute: 'space-between'}}>
                <Inline css={{color: 'secondary'}}>Need a match, last 30 days</Inline>
                <Inline>{status.counts.unmatched}</Inline>
              </Box>
              {!status.enabled ? (
                <Link href={appSettingsUrl(environment)}>Turn on sync in settings</Link>
              ) : null}
            </Box>
          )}

          <Box css={{stack: 'y', gap: 'small'}}>
            <Inline css={{color: 'secondary'}}>Open a payment to see its Crossly item.</Inline>
            <Box css={{stack: 'x', gap: 'small'}}>
              <Button href={{name: 'payments'}}>View payments</Button>
              <Button href={status.dashboardUrl || CROSSLY_HOME} target="_blank">
                Open Crossly
              </Button>
            </Box>
          </Box>
        </Box>
      ) : null}
    </ContextView>
  );
};

export default DrawerDefaultView;
