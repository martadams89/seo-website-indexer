/**
 * The item a dashboard URL points at, if any: an Ads change or client, a
 * review reply, a Business Profile change or location, or a site. The
 * workspace provider asks the server which workspace holds it, so a link opens
 * in that workspace rather than the one this browser used last.
 */
export interface LinkedItem { kind: 'ads_change' | 'ads_account' | 'reply' | 'business_change' | 'location' | 'site'; id: string }

const APPROVE_KIND: Record<string, LinkedItem['kind']> = { ads: 'ads_change', reply: 'reply', business: 'business_change' };

/** `path` is the path inside the app (without /w/<slug>); `search` its query string. */
export function linkedItem(path: string, search: string): LinkedItem | null {
  const params = new URLSearchParams(search);
  const segments = path.split('/').filter(Boolean).map(s => decodeURIComponent(s));
  const [section, second, third] = segments;
  if (section === 'approve' && second && third && APPROVE_KIND[second]) return { kind: APPROVE_KIND[second], id: third };
  if (section === 'ads') {
    const change = params.get('change');
    if (change) return { kind: 'ads_change', id: change };
    const account = params.get('account');
    if (account) return { kind: 'ads_account', id: account };
  }
  if (section === 'reviews' && params.get('location')) return { kind: 'location', id: params.get('location')! };
  if ((section === 'sites' || section === 'analytics') && second) return { kind: 'site', id: second };
  if (section === 'insights' && second === 'search' && third) return { kind: 'site', id: third };
  const site = params.get('site');
  if (site && site !== 'all') return { kind: 'site', id: site };
  return null;
}
