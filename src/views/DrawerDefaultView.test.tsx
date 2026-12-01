import {getMockContextProps, render} from '@stripe/ui-extension-sdk/testing';
import {ContextView, Spinner} from '@stripe/ui-extension-sdk/ui';

import DrawerDefaultView from './DrawerDefaultView';

jest.mock('@stripe/ui-extension-sdk/utils', () => ({
  fetchStripeSignature: jest.fn(() => Promise.resolve('test-signature')),
}));

describe('DrawerDefaultView', () => {
  beforeEach(() => {
    global.fetch = jest.fn(() => new Promise<Response>(() => undefined));
  });

  it('renders the Crossly ContextView while the status loads', () => {
    const {wrapper} = render(<DrawerDefaultView {...getMockContextProps()} />);

    expect(wrapper.find(ContextView)).toHaveProps({title: 'Crossly'});
    expect(wrapper).toContainComponent(Spinner);
  });
});
