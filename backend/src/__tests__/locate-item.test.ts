import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { randomUUID } from 'crypto';

// Dashboard links to one item (an Ads change, a site…) open in the workspace
// that holds it: the dashboard asks locateItemWorkspace, which only ever names
// a workspace the person can open.
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'sei-locate-'));
process.env.DATA_DIR = TMP;
process.env.APP_SECRET = 'locate-test-secret-1234567890';

let db: typeof import('../db/database.js');
let users: typeof import('../auth/users.js');
let ws: typeof import('../auth/workspaces.js');
let ads: typeof import('../ads/store.js');
let locate: typeof import('../auth/locate-item.js');

beforeAll(async () => {
  db = await import('../db/database.js');
  users = await import('../auth/users.js');
  ws = await import('../auth/workspaces.js');
  ads = await import('../ads/store.js');
  locate = await import('../auth/locate-item.js');
});

function owner(label: string) {
  const user = users.createUser({ email: `${label}-${randomUUID()}@x.com`, password: 'password123' });
  return { user, workspaceId: ws.bootstrapUserWorkspace(user, false).id };
}

function seedClient(o: { user: { id: string }; workspaceId: string }) {
  const login = `ads-${randomUUID().slice(0, 6)}@agency.test`;
  db.upsertGoogleAccount({
    id: login, email: login, client_id: '123456789012-abc.apps.googleusercontent.com', client_secret: 'secret',
    access_token: 'x', refresh_token: 'refresh', token_expiry: new Date(Date.now() + 3_600_000).toISOString(),
    granted_scopes: 'https://www.googleapis.com/auth/adwords', workspace_id: o.workspaceId, owner_user_id: o.user.id,
  });
  const account = ads.linkAdsAccount({ workspaceId: o.workspaceId, googleAccountId: login, customerId: String(Math.floor(1e9 + Math.random() * 8e9)), name: 'Acorn' });
  const change = ads.createChange({
    workspaceId: o.workspaceId, adsAccountId: account.id, source: 'mcp', kind: 'update_budget', summary: 'Raise budget',
    operations: [], findings: [], status: 'needs_approval',
  });
  return { account, change };
}

describe('locating a linked item\'s workspace', () => {
  it('names the workspace that holds an Ads change, an Ads client or a site', () => {
    const me = owner('me');
    const other = owner('acorn');
    // I belong to both, like an agency with several client workspaces.
    ws.addWorkspaceMember(other.workspaceId, me.user.id, 'editor');
    const { account, change } = seedClient(other);
    const siteId = randomUUID();
    db.upsertSite({ id: siteId, name: 'Acorn', domain: 'acorn.example', sitemap_url: 'https://acorn.example/sitemap.xml', gsc_url: 'sc-domain:acorn.example', enabled: 1, workspace_id: other.workspaceId });

    expect(locate.locateItemWorkspace(me.user, 'ads_change', change.id)).toBe(other.workspaceId);
    expect(locate.locateItemWorkspace(me.user, 'ads_account', account.id)).toBe(other.workspaceId);
    expect(locate.locateItemWorkspace(me.user, 'site', siteId)).toBe(other.workspaceId);
  });

  it('never names a workspace the person can\'t open, an unknown item or an unknown kind', () => {
    const me = owner('outsider');
    const other = owner('private');
    const { change } = seedClient(other);
    expect(locate.locateItemWorkspace(me.user, 'ads_change', change.id)).toBeNull();
    expect(locate.locateItemWorkspace(other.user, 'ads_change', 'no-such-change')).toBeNull();
    expect(locate.locateItemWorkspace(other.user, 'users', change.id)).toBeNull();
    expect(locate.locateItemWorkspace(other.user, 'ads_change', change.id)).toBe(other.workspaceId);
  });
});
