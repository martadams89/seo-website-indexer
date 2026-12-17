/**
 * auth/locate-item.ts — which workspace a dashboard link's item belongs to.
 *
 * Links such as /ads?tab=changes&change=<id> may arrive without a workspace
 * in the URL (or with another workspace's), and the browser would otherwise
 * open them in whichever workspace it used last. The dashboard asks here and
 * switches to the item's workspace. Only workspaces the person can open are
 * ever named; anything else reads as not found.
 */
import { getDb } from '../db/database.js';
import { canAccessWorkspace } from './workspaces.js';
import type { User } from './users.js';

const LOOKUPS = {
  ads_change: 'SELECT workspace_id FROM ads_changes WHERE id=?',
  ads_account: 'SELECT workspace_id FROM ads_accounts WHERE id=?',
  reply: 'SELECT workspace_id FROM gbp_replies WHERE id=?',
  business_change: 'SELECT workspace_id FROM gbp_changes WHERE id=?',
  location: 'SELECT workspace_id FROM gbp_locations WHERE id=?',
  site: 'SELECT workspace_id FROM sites WHERE id=?',
} as const;

export type LinkedItemKind = keyof typeof LOOKUPS;
export const LINKED_ITEM_KINDS = Object.keys(LOOKUPS) as LinkedItemKind[];

/** The workspace holding this item, when the person can open it; otherwise null. */
export function locateItemWorkspace(user: User, kind: string, id: string): string | null {
  if (!(kind in LOOKUPS) || !id || id.length > 200) return null;
  const row = getDb().prepare(LOOKUPS[kind as LinkedItemKind]).get(id) as { workspace_id: string | null } | undefined;
  return row?.workspace_id && canAccessWorkspace(user, row.workspace_id) ? row.workspace_id : null;
}
