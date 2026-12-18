import { act, render, screen, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';

import { AccessControlProvider } from '../access-control-context';
import { Can } from '../Can';
import type { AccessControl } from '../types';

describe('Can', () => {
  it('renders children when allowed', async () => {
    const control: AccessControl = { can: () => true };
    await render(
      <AccessControlProvider control={control}>
        <Can action="create" resource="posts" fallback={<Text>denied</Text>}>
          <Text>allowed</Text>
        </Can>
      </AccessControlProvider>,
    );
    await waitFor(() => expect(screen.getByText('allowed')).toBeTruthy());
    expect(screen.queryByText('denied')).toBeNull();
  });

  it('renders fallback when denied', async () => {
    const control: AccessControl = { can: () => ({ can: false }) };
    await render(
      <AccessControlProvider control={control}>
        <Can action="create" resource="posts" fallback={<Text>denied</Text>}>
          <Text>allowed</Text>
        </Can>
      </AccessControlProvider>,
    );
    await waitFor(() => expect(screen.getByText('denied')).toBeTruthy());
    expect(screen.queryByText('allowed')).toBeNull();
  });

  it('renders children with an async allow control', async () => {
    const control: AccessControl = { can: async () => true };
    await render(
      <AccessControlProvider control={control}>
        <Can action="read" resource="posts">
          <Text>async-allowed</Text>
        </Can>
      </AccessControlProvider>,
    );
    await waitFor(() => expect(screen.getByText('async-allowed')).toBeTruthy());
  });

  it('renders children when no provider is present', async () => {
    await render(
      <Can action="read" resource="posts" fallback={<Text>denied</Text>}>
        <Text>no-provider</Text>
      </Can>,
    );
    expect(screen.getByText('no-provider')).toBeTruthy();
    expect(screen.queryByText('denied')).toBeNull();
  });
});

describe('Can — pending', () => {
  it('shows `pending` instead of the denial message while the check is in flight', async () => {
    let grant: (allowed: boolean) => void = () => {};
    const control: AccessControl = {
      can: () =>
        new Promise<boolean>((resolve) => {
          grant = resolve;
        }),
    };

    await render(
      <AccessControlProvider control={control}>
        <Can
          action="read"
          resource="finance"
          fallback={<Text>denied</Text>}
          pending={<Text>checking</Text>}
        >
          <Text>allowed</Text>
        </Can>
      </AccessControlProvider>,
    );

    expect(screen.getByText('checking')).toBeTruthy();
    expect(screen.queryByText('denied')).toBeNull();

    await act(async () => grant(true));
    await waitFor(() => expect(screen.getByText('allowed')).toBeTruthy());
  });

  it('renders nothing while pending when `pending` is explicitly null', async () => {
    const control: AccessControl = { can: () => new Promise<boolean>(() => {}) };
    const { toJSON } = await render(
      <AccessControlProvider control={control}>
        <Can action="read" resource="finance" fallback={<Text>denied</Text>} pending={null}>
          <Text>allowed</Text>
        </Can>
      </AccessControlProvider>,
    );
    expect(toJSON()).toBeNull();
  });

  it('keeps showing `fallback` while pending when `pending` is not given', async () => {
    const control: AccessControl = { can: () => new Promise<boolean>(() => {}) };
    await render(
      <AccessControlProvider control={control}>
        <Can action="read" resource="finance" fallback={<Text>denied</Text>}>
          <Text>allowed</Text>
        </Can>
      </AccessControlProvider>,
    );
    expect(screen.getByText('denied')).toBeTruthy();
  });
});

describe('Can — no fallback', () => {
  it('renders nothing when denied and no fallback is given', async () => {
    const { toJSON } = await render(
      <AccessControlProvider control={{ can: () => ({ can: false }) }}>
        <Can action="delete" resource="orders">
          <Text>secreto</Text>
        </Can>
      </AccessControlProvider>,
    );
    await waitFor(() => expect(toJSON()).toBeNull());
  });
});
