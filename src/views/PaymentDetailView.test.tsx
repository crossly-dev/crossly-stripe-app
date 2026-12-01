import {getMockContextProps, render} from '@stripe/ui-extension-sdk/testing';
import {ContextView, Spinner} from '@stripe/ui-extension-sdk/ui';

import PaymentDetailView from './PaymentDetailView';

jest.mock('@stripe/ui-extension-sdk/utils', () => ({
  fetchStripeSignature: jest.fn(() => Promise.resolve('test-signature')),
}));

describe('PaymentDetailView', () => {
  beforeEach(() => {
    // Keep the request pending so the view stays in its loading state.
    global.fetch = jest.fn(() => new Promise<Response>(() => undefined));
  });

  it('renders the Crossly ContextView while the payment loads', () => {
    const {wrapper} = render(
      <PaymentDetailView
        {...getMockContextProps({
          environment: {objectContext: {id: 'pi_123', object: 'payment_intent'}},
        })}
      />,
    );

    expect(wrapper.find(ContextView)).toHaveProps({title: 'Crossly'});
    expect(wrapper).toContainComponent(Spinner);
  });
});
