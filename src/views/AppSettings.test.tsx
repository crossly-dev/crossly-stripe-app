import {getMockContextProps, render} from '@stripe/ui-extension-sdk/testing';
import {SettingsView} from '@stripe/ui-extension-sdk/ui';

import AppSettings from './AppSettings';

jest.mock('@stripe/ui-extension-sdk/utils', () => ({
  fetchStripeSignature: jest.fn(() => Promise.resolve('test-signature')),
}));

describe('AppSettings', () => {
  beforeEach(() => {
    global.fetch = jest.fn(() => new Promise<Response>(() => undefined));
  });

  it('renders the settings form and the matching note', () => {
    const {wrapper} = render(<AppSettings {...getMockContextProps()} />);

    expect(wrapper).toContainComponent(SettingsView);
    expect(wrapper.find(SettingsView)).toContainText('Record Stripe sales in Crossly');
    expect(wrapper.find(SettingsView)).toContainText('How matching works');
  });
});
