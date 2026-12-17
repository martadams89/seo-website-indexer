import { render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { WorkspaceProvider } from './WorkspaceContext';
import { linkedItem } from './linkedItem';
import { api } from '../api';

// A link to one item opens in the workspace that holds it, not the one this
// browser used last.
vi.mock('../api', () => ({
  api: { getWorkspaces: vi.fn(), locateWorkspace: vi.fn() },
  getActiveWorkspaceId: () => 'ww',
  setActiveWorkspaceId: vi.fn(),
}));
vi.mock('../api/client', async (original) => ({
  ...(await original<typeof import('../api/client')>()),
  URL_WORKSPACE: null,
  ROUTER_BASENAME: undefined,
}));

const workspaces = [
  { id: 'ww', name: 'WeatherWise', slug: 'weather-wise', is_active: true },
  { id: 'ac', name: 'Acorn', slug: 'acorn', is_active: false },
];
const replace = vi.fn();
const visit = (pathname: string, search = '') => vi.stubGlobal('location', { ...window.location, pathname, search, hash: '', replace });

beforeEach(() => {
  replace.mockReset();
  vi.mocked(api.getWorkspaces).mockResolvedValue(workspaces as never);
  vi.mocked(api.locateWorkspace).mockReset();
});
afterEach(() => vi.unstubAllGlobals());

it('opens a link to another workspace\'s Ads change in that workspace', async () => {
  vi.mocked(api.locateWorkspace).mockResolvedValue({ workspace_id: 'ac', slug: 'acorn' });
  visit('/ads', '?tab=changes&change=c1');
  render(<WorkspaceProvider><p>app</p></WorkspaceProvider>);
  await waitFor(() => expect(replace).toHaveBeenCalledWith('/w/acorn/ads?tab=changes&change=c1'));
  expect(api.locateWorkspace).toHaveBeenCalledWith('ads_change', 'c1');
});

it('falls back to the workspace used last when the link names no item, or one it can\'t find', async () => {
  visit('/reviews', '?tab=approvals');
  render(<WorkspaceProvider><p>app</p></WorkspaceProvider>);
  await waitFor(() => expect(replace).toHaveBeenCalledWith('/w/weather-wise/reviews?tab=approvals'));
  expect(api.locateWorkspace).not.toHaveBeenCalled();

  replace.mockReset();
  vi.mocked(api.locateWorkspace).mockRejectedValue(new Error('Not found.'));
  visit('/approve/ads/gone');
  render(<WorkspaceProvider><p>app</p></WorkspaceProvider>);
  await waitFor(() => expect(replace).toHaveBeenCalledWith('/w/weather-wise/approve/ads/gone'));
});

it('reads the item from every kind of dashboard link', () => {
  expect(linkedItem('/ads', '?tab=changes&change=c1')).toEqual({ kind: 'ads_change', id: 'c1' });
  expect(linkedItem('/ads', '?account=a1')).toEqual({ kind: 'ads_account', id: 'a1' });
  expect(linkedItem('/approve/reply/r1', '')).toEqual({ kind: 'reply', id: 'r1' });
  expect(linkedItem('/approve/business/b1', '')).toEqual({ kind: 'business_change', id: 'b1' });
  expect(linkedItem('/approve/ads/c2', '')).toEqual({ kind: 'ads_change', id: 'c2' });
  expect(linkedItem('/reviews', '?tab=locations&location=l1')).toEqual({ kind: 'location', id: 'l1' });
  expect(linkedItem('/sites/s1', '')).toEqual({ kind: 'site', id: 's1' });
  expect(linkedItem('/insights/search/s2', '')).toEqual({ kind: 'site', id: 's2' });
  expect(linkedItem('/actions', '?site=s3')).toEqual({ kind: 'site', id: 's3' });
  expect(linkedItem('/actions', '?site=all')).toBeNull();
  expect(linkedItem('/ads', '?tab=changes')).toBeNull();
  expect(linkedItem('/', '')).toBeNull();
});
