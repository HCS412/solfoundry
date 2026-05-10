import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ActivityFeed } from '../components/home/ActivityFeed';
import { normalizeActivityEvent } from '../api/activity';

const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

function okJson(data: unknown): Response {
  return {
    ok: true,
    status: 200,
    statusText: 'OK',
    json: () => Promise.resolve(data),
    headers: new Headers({ 'content-type': 'application/json' }),
    redirected: false,
    type: 'basic' as ResponseType,
    url: '',
    clone: function () { return this; },
    body: null,
    bodyUsed: false,
    arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
    blob: () => Promise.resolve(new Blob()),
    formData: () => Promise.resolve(new FormData()),
    text: () => Promise.resolve(JSON.stringify(data)),
    bytes: () => Promise.resolve(new Uint8Array()),
  } as Response;
}

function failJson(status: number): Response {
  return {
    ...okJson({ message: 'error' }),
    ok: false,
    status,
    statusText: 'Error',
  } as Response;
}

function renderWithQueryClient(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 0 } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      {ui}
    </QueryClientProvider>,
  );
}

describe('ActivityFeed', () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  it('fetches and renders recent activity from the API', async () => {
    mockFetch.mockResolvedValueOnce(okJson({
      events: [
        {
          id: 'activity-1',
          type: 'submission_created',
          contributor_username: 'shipper',
          bounty_title: 'Wire activity feed',
          created_at: '2026-05-10T12:00:00Z',
        },
      ],
    }));

    renderWithQueryClient(<ActivityFeed />);

    await waitFor(() => expect(screen.getByText('shipper')).toBeInTheDocument());
    expect(screen.getByText('PR to Wire activity feed')).toBeInTheDocument();
    expect(String(mockFetch.mock.calls[0][0])).toContain('/api/activity?limit=4');
  });

  it('shows an empty state when the API returns no activity', async () => {
    mockFetch.mockResolvedValueOnce(okJson({ events: [] }));

    renderWithQueryClient(<ActivityFeed />);

    await waitFor(() => expect(screen.getByText('No recent activity')).toBeInTheDocument());
  });

  it('falls back to demo events when the activity API is unavailable', async () => {
    mockFetch.mockResolvedValueOnce(failJson(500));

    renderWithQueryClient(<ActivityFeed />);

    await waitFor(() => expect(screen.getByText('devbuilder')).toBeInTheDocument());
  });
});

describe('normalizeActivityEvent', () => {
  it('normalizes payout-shaped API events', () => {
    const event = normalizeActivityEvent({
      event_type: 'payout_sent',
      user_wallet: '1234567890abcdef',
      bounty_id: 42,
      amount: 150000,
      token: 'FNDRY',
      timestamp: '2026-05-10T12:00:00Z',
    }, 0);

    expect(event).toMatchObject({
      type: 'payout',
      username: '1234...cdef',
      detail: '150,000 FNDRY from Bounty #42',
      timestamp: '2026-05-10T12:00:00.000Z',
    });
  });
});
