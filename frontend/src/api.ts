// api.ts — domain contracts and API operations. Transport/session concerns live
// in api/client.ts so they can be tested and evolved independently.
import { apiFetch, apiUrl, getActiveWorkspaceId } from './api/client';
export { apiBlob, apiUrl, getActiveWorkspaceId, setActiveWorkspaceId } from './api/client';
export type { ApiError } from './api/client';

export interface CurrentUser {
  id: string;
  email: string;
  name: string | null;
  role: string;
  is_super_admin: boolean;
  disabled: boolean;
  totp_enabled: boolean;
  must_change_password: boolean;
  created_at: string;
  last_login_at: string | null;
  impersonation?: { actor: CurrentUser } | null;
}

// ── Types ──────────────────────────────────────────────────────────────────────

export interface GoogleAccount {
  id: string;
  email: string | null;
  client_id: string;
  created_at: string;
  needs_reauth?: number;
  refresh_token_expiry?: string | null;
  last_refreshed_at?: string | null;
  last_refresh_error?: string | null;
  granted_scopes?: string | null;
  /** Cloud project number of the connection's OAuth client. */
  project?: string | null;
  /** Products a limited connection is for; null for a full one. */
  limited_to?: Array<'ads' | 'business'> | null;
  used_for?: { sites: number; ads_clients: number; locations: number };
  owner_email?: string | null;
  is_mine?: boolean;
  can_disconnect?: boolean;
  can_unshare?: boolean;
  available_in_workspace?: boolean;
}

export interface Site {
  id: string;
  name: string;
  domain: string;
  sitemap_url: string;
  gsc_url: string;
  enabled: number;
  created_at: string;
  indexNowKey: string;
  indexNowVerified: boolean;
  google_account_id?: string | null;
  bing_account_id?: string | null;
  robots_txt_status?: string | null;
  llms_txt_status?: string | null;
  deploy_webhook_url?: string | null;
  ftp_host?: string | null;
  geo_manage?: number | null;
  google_indexing_api?: number | null;
  ftp_port?: number | null;
  ftp_user?: string | null;
  ftp_pass?: string | null;
  ftp_path?: string | null;
  llms_txt_content?: string | null;
}

export interface UrlState {
  url: string;
  site_id: string;
  last_submitted: string | null;
  last_seen_lastmod: string | null;
  submission_count: number;
  google_submitted: number;
  indexnow_submitted: number;
  gsc_indexing_state?: string | null;
  gsc_last_inspected?: string | null;
  has_schema?: number | null;
  schema_types?: string | null;
}


export interface AuthStatus {
  authenticated: boolean;
  hasBuiltinCredentials: boolean;
  expiresAt?: string;
  clientId?: string;
  error?: string;
}

export interface AppStatus {
  auth: AuthStatus;
  scheduler: {
    running: boolean;
    currentRunId: string | null;
    cronSchedule: string;
    lock?: { runId: string; acquiredAt: string } | null;
  };
  sites: number;
  accounts?: number;
  version?: string;
  /** The origin the server builds callback and MCP URLs from. */
  publicOrigin?: string;
  /** Google connections that need a reconnect, a permission or an API switched on. */
  googleAttention?: number;
}

export interface QuotaSummary {
  day: string;
  gsc_inspection:  { used: number; perPropertyLimit: number; properties: Array<{ bucket: string; count: number }> };
  indexnow:        { used: number; perSiteLimit: number; sites: Array<{ bucket: string; count: number }> };
  google_indexing?: { used: number; perProjectLimit: number; enabledSites: number; projects: Array<{ bucket: string; count: number }> };
}

export interface UrlFailureRecord {
  url: string;
  site_id: string;
  api: string;
  fail_count: number;
  last_failed_at: string;
  first_failed_at: string;
}
export interface UrlFailureCheck {
  ok: boolean;
  status: number | null;
  statusText?: string;
  finalUrl?: string;
  redirected?: boolean;
  contentType?: string | null;
  error?: string;
  checkedAt: string;
}

export interface BackupInfo {
  name: string;
  bytes: number;
  mtime: string;
}

export interface RunRecord {
  id: string;
  started_at: string;
  finished_at: string | null;
  status: 'running' | 'completed' | 'failed';
  total_submitted: number;
  total_skipped: number;
  total_failed: number;
  trigger: 'manual' | 'scheduled';
}

export interface LogEntry {
  id?: number;
  run_id: string;
  level: 'info' | 'ok' | 'warn' | 'error' | 'dim';
  message: string;
  site_id?: string;
  url?: string;
  created_at?: string;
}

export interface SiteProbe {
  sitemap: { ok: boolean; urlCount: number; hasLastmod: boolean; error?: string };
  indexNowKey: string;
  indexNowVerified: boolean;
}

export interface KeyVerification {
  reachable: boolean;
  keyMatch: boolean;
  url: string;
  error?: string;
}

export interface GSCSite {
  siteUrl: string;
  permissionLevel: string;
  googleAccountId?: string;
}

export type IntegrationProvider = 'ga4' | 'pagespeed' | 'cloudflare' | 'plausible' | 'matomo' | 'wordpress' | 'shopify' | 'webflow' | 'log_ingest' | 'rank_feed';
export interface PlatformIntegration {
  id: string; workspace_id: string; site_id: string | null; provider: IntegrationProvider; name: string;
  config: Record<string, unknown>; configured_secrets: string[]; enabled: boolean;
  status: 'pending' | 'connected' | 'error' | 'disabled'; cadence_minutes: number;
  next_sync_at: string | null; last_sync_at: string | null; last_error: string | null; created_at: string;
}
export interface MetricObservation {
  id: number; workspace_id: string; site_id: string | null; source: string; metric: string;
  dimension: string; value: number; unit: string | null; observed_at: string;
  provenance: Record<string, unknown>; created_at: string;
}
export interface WorkItem {
  id: string; workspace_id: string; site_id: string | null; source: string; source_ref: string | null;
  title: string; description: string | null; evidence: Record<string, unknown>; severity: 'critical' | 'high' | 'medium' | 'low';
  status: 'open' | 'in_progress' | 'done' | 'dismissed'; assignee_user_id: string | null;
  assignee_name?: string | null; assignee_email?: string | null; site_name?: string | null; site_domain?: string | null;
  page_url?: string | null; google_connected?: number; due_at: string | null; snoozed_until: string | null;
  deep_link: string | null; created_at: string; updated_at: string; resolved_at: string | null;
}
export interface WorkItemRemediationResult {
  item: WorkItem; remediation: Record<string, unknown>; verified?: boolean;
  google?: { checked_at: string; page_url: string; verified: boolean; sitemap: { success: boolean; statusCode: number; message?: string };
    inspection: { success: boolean; statusCode: number; verdict: string; indexingState: string; coverageState?: string; pageFetchState?: string;
      robotsTxtState?: string; lastCrawlTime?: string; googleCanonical?: string; userCanonical?: string; message?: string } };
}
export interface ReportTemplate {
  id: string; workspace_id: string; name: string; sections: string[];
  branding: { title?: string; logo_url?: string; accent?: string; footer?: string };
  recipients: string[]; cadence: 'manual' | 'daily' | 'weekly' | 'monthly'; next_run_at: string | null;
  enabled: boolean; created_at: string; updated_at: string;
}
export interface ReportRun { id: string; template_id: string | null; status: string; period_start: string; period_end: string; error: string | null; created_at: string; finished_at: string | null }
export interface UsageRow { id: string; provider: string; operation: string; user_id: string | null; quantity: number; unit: string; estimated_cost: number; metadata: Record<string, unknown>; occurred_at: string }
export interface BudgetStatus { id: string; user_id: string | null; provider: string | null; period: string; limit_value: number; limit_unit: string; warning_pct: number; hard_limit: number; used: number; percentage: number; exceeded: boolean; warning: boolean }
export interface ContentAction {
  id: string; site_id: string | null; integration_id: string | null; kind: string; title: string; rationale: string | null;
  evidence: Record<string, unknown>; payload: Record<string, unknown>; rollback_payload: Record<string, unknown>; remote_id: string | null; preview_url: string | null;
  status: 'proposed' | 'approved' | 'staged' | 'published' | 'verified' | 'failed' | 'rolled_back'; last_error: string | null;
  created_at: string; updated_at: string; published_at: string | null; verified_at: string | null;
}
export interface LocalEntity { id: string; site_id: string | null; name: string; market: string; locale: string; entity_type: string; primary_url: string | null; address: string | null; phone: string | null; identifiers: Record<string,string>; listings: Array<{provider:string;url?:string;status?:string;rating?:number;review_count?:number}>; knowledge: Record<string,unknown>; review_rating: number | null; review_count: number | null; consistency_score: number; created_at: string; updated_at: string }
export interface EntityDiscovery { source_url: string; discovered_at: string; schema_types: string[]; sources: string[]; found_fields: string[]; warnings: string[]; selection: { selected_name: string; selected_type: string; reason: string; candidates: Array<{ name: string; type: string; url: string; selected: boolean; relationship?: string }> }; data: { name: string; market: string; locale: string; entity_type: string; primary_url: string; address: string; phone: string; identifiers: Record<string,string>; listings: LocalEntity['listings']; knowledge: Record<string,unknown>; review_rating: number | null; review_count: number | null } }
export interface PlatformOverview {
  generated_at: string; integrations: Array<{ provider: string; status: string; count: number; last_sync_at: string | null }>;
  work_items: Array<{ status: string; severity: string; count: number }>;
  freshness: Array<{ source: string; observed_at: string; observations: number }>;
  content_actions: Array<{ status: string; count: number }>;
  budgets: BudgetStatus[]; usage: { total_cost: number; rows: Array<Record<string, unknown>> };
  forecasts: Array<{ source: string; metric: string; unit: string | null; history_days: number; horizon_days: number; current: number; forecast: number; lower: number; upper: number; daily_slope: number; method: string; generated_at: string }>;
  scope: { mode: 'all' | 'site' | 'workspace'; site_id: string | null };
}

// ── API Functions ──────────────────────────────────────────────────────────────

export const api = {
  // Status
  getStatus: () => apiFetch<AppStatus>('/api/status'),

  // ── App authentication (users, sessions, 2FA) ──
  bootstrapStatus: () => apiFetch<{ needsBootstrap: boolean; emailEnabled: boolean }>('/api/auth/bootstrap-status'),
  forgotPassword: (email: string) =>
    apiFetch<{ ok: boolean; message: string }>('/api/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  resetPassword: (token: string, password: string) =>
    apiFetch<{ ok: boolean }>('/api/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, password }) }),
  me: () => apiFetch<CurrentUser>('/api/auth/me'),
  signup: (email: string, password: string, name?: string) =>
    apiFetch<CurrentUser>('/api/auth/signup', { method: 'POST', body: JSON.stringify({ email, password, name }) }),
  login: (email: string, password: string, totp?: string) =>
    apiFetch<CurrentUser>('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password, totp }) }),
  logout: () => apiFetch<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
  changePassword: (currentPassword: string, newPassword: string) =>
    apiFetch<{ ok: boolean }>('/api/auth/change-password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) }),
  setRequiredPassword: (newPassword: string) =>
    apiFetch<{ ok: boolean }>('/api/auth/set-required-password', { method: 'POST', body: JSON.stringify({ newPassword }) }),
  stopImpersonating: () => apiFetch<CurrentUser>('/api/auth/impersonation/stop', { method: 'POST' }),
  totpSetup: () => apiFetch<{ secret: string; uri: string; qr: string }>('/api/auth/totp/setup', { method: 'POST' }),
  totpEnable: (totp: string) => apiFetch<{ ok: boolean }>('/api/auth/totp/enable', { method: 'POST', body: JSON.stringify({ totp }) }),
  totpDisable: (password: string) => apiFetch<{ ok: boolean }>('/api/auth/totp/disable', { method: 'POST', body: JSON.stringify({ password }) }),

  // Auth
  saveCredentials: (clientId: string, clientSecret: string) =>
    apiFetch<{ ok: boolean }>('/api/auth/save-credentials', {
      method: 'POST', body: JSON.stringify({ clientId, clientSecret }),
    }),
  beginGoogleAuth: (data: { clientId?: string; clientSecret?: string; clientLabel?: string; autoSetup?: boolean; accountId?: string; ads?: boolean; business?: boolean; only?: Array<'ads' | 'business'>; projectFrom?: string; returnTo?: string } = {}) =>
    apiFetch<{ authorizationUrl: string }>('/api/auth/google/start', { method: 'POST', body: JSON.stringify(data) }),
  clearAuth: () => apiFetch<{ ok: boolean }>('/api/auth/clear', { method: 'POST' }),
  listGSCSites: (accountId?: string) => 
    apiFetch<GSCSite[]>(`/api/auth/gsc-sites${accountId ? `?accountId=${encodeURIComponent(accountId)}` : ''}`),
  getAccounts: () => apiFetch<GoogleAccount[]>('/api/auth/accounts'),
  getMyAccounts: () => apiFetch<GoogleAccount[]>('/api/auth/accounts/mine'),
  shareAccountWithWorkspace: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/auth/accounts/${encodeURIComponent(id)}/share`, { method: 'POST' }),
  unshareAccountFromWorkspace: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/auth/accounts/${encodeURIComponent(id)}/workspace`, { method: 'DELETE' }),
  disconnectAccount: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/auth/accounts/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  reconnectAccount: (id: string) =>
    apiFetch<{ ok: boolean; clientId: string }>(`/api/auth/accounts/${encodeURIComponent(id)}/reconnect`, { method: 'POST' }),

  // Sites
  getSites: () => apiFetch<Site[]>('/api/sites'),
  addSite: (data: {
    name: string;
    domain: string;
    sitemapUrl: string;
    gscUrl: string;
    googleAccountId?: string | null;
    deploy_webhook_url?: string | null;
    ftp_host?: string | null;
    ftp_port?: number | null;
    ftp_user?: string | null;
    ftp_pass?: string | null;
    ftp_path?: string | null;
  }) =>
    apiFetch<{ ok: boolean; id: string; indexNowKey: string }>('/api/sites', {
      method: 'POST', body: JSON.stringify(data),
    }),
  updateSite: (id: string, data: Partial<Site & { googleAccountId: string | null; sitemapUrl?: string; gscUrl?: string }>) =>
    apiFetch<{ ok: boolean; site?: Site }>(`/api/sites/${id}`, {
      method: 'PUT', body: JSON.stringify(data),
    }),
  deleteSite: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/sites/${id}`, { method: 'DELETE' }),
  probeSite: (id: string) => apiFetch<SiteProbe>(`/api/sites/${id}/probe`),
  verifyIndexNow: (id: string) =>
    apiFetch<KeyVerification>(`/api/sites/${id}/verify-indexnow`, { method: 'POST' }),
  getSiteUrls: (id: string) =>
    apiFetch<UrlState[]>(`/api/sites/${id}/urls`),
  getRequestIndexing: (id: string, maxPerRun = 10) =>
    apiFetch<{
      property: string;
      capabilities: Array<{ action: string; via: string; support: string; notes: string }>;
      candidates: Array<{ url: string; reason: string; coverage: string | null; last_crawl: string | null; lastmod: string | null; last_requested: string | null; inspect_url: string }>;
      max_per_run: number;
      prompts: { one_off: string; routine: string };
    }>(`/api/sites/${id}/request-indexing?maxPerRun=${maxPerRun}`),
  recordIndexingRequests: (id: string, results: Array<{ url: string; outcome: 'requested' | 'already_indexed' | 'quota_exceeded' | 'not_allowed' | 'error'; note?: string }>) =>
    apiFetch<{ updated: number }>(`/api/sites/${id}/request-indexing/record`, { method: 'POST', body: JSON.stringify({ results }) }),

  // Runs
  getRuns: () => apiFetch<RunRecord[]>('/api/runs'),
  triggerRun: (opts?: { siteIds?: string[]; skipGoogle?: boolean; skipIndexNow?: boolean; skipBing?: boolean; skipSitemaps?: boolean; skipIndexingApi?: boolean; gscLimit?: number }) =>
    apiFetch<{ ok: boolean; runId: string }>('/api/runs', {
      method: 'POST', body: JSON.stringify(opts ?? {}),
    }),
  stopRun: () => apiFetch<{ ok: boolean }>('/api/runs/stop', { method: 'POST' }),
  getRunLogs: (id: string) => apiFetch<LogEntry[]>(`/api/runs/${id}/logs`),

  // Logs
  getRecentLogs: (limit = 200) => apiFetch<LogEntry[]>(`/api/logs?limit=${limit}`),

  // Settings
  getSettings: () => apiFetch<Record<string, string>>('/api/settings'),
  updateSettings: (data: Record<string, string>) =>
    apiFetch<{ ok: boolean }>('/api/settings', {
      method: 'PUT', body: JSON.stringify(data),
    }),

  // Notifications (per-workspace)
  notificationsStatus: () => apiFetch<{ configured: NotifyChannel[] }>('/api/notifications/status'),
  getNotifyConfig: () => apiFetch<Record<string, string>>('/api/notifications/config'),
  saveNotifyConfig: (data: Record<string, string>) =>
    apiFetch<{ ok: boolean }>('/api/notifications/config', { method: 'PUT', body: JSON.stringify(data) }),
  testNotifications: () =>
    apiFetch<{ results: NotifyChannelResult[] }>('/api/notifications/test', { method: 'POST' }),
  getNotificationDeliveries: () => apiFetch<NotificationDelivery[]>('/api/notifications/deliveries'),

  // Per-workspace API-key overrides (layered over platform defaults)
  getWorkspaceKeys: () => apiFetch<{ keys: Record<string, { override: boolean; platform: boolean }> }>('/api/workspace/keys'),
  saveWorkspaceKeys: (data: Record<string, string>) =>
    apiFetch<{ ok: boolean }>('/api/workspace/keys', { method: 'PUT', body: JSON.stringify(data) }),

  // Quota & failures
  getQuotaToday: () => apiFetch<QuotaSummary>('/api/quota/today'),
  getUrlFailures: () => apiFetch<UrlFailureRecord[]>('/api/url-failures'),
  checkUrlFailure: (failure: Pick<UrlFailureRecord, 'site_id' | 'url' | 'api'>) =>
    apiFetch<UrlFailureCheck>('/api/url-failures/check', { method: 'POST', body: JSON.stringify({ siteId: failure.site_id, url: failure.url, api: failure.api }) }),
  clearUrlFailures: (filters: { siteId?: string; url?: string; api?: string } = {}) =>
    apiFetch<{ ok: boolean; cleared: number }>('/api/url-failures', { method: 'DELETE', body: JSON.stringify(filters) }),

  // Backups
  listBackups: () => apiFetch<BackupInfo[]>('/api/backups'),
  triggerBackup: () => apiFetch<{ ok: boolean; created?: string; reason?: string }>('/api/backups', { method: 'POST' }),

  // GEO files
  deployGeo: (siteId: string) =>
    apiFetch<GeoDeployResult>(`/api/sites/${siteId}/deploy-geo`, { method: 'POST' }),

  // Admin: release stuck lock
  releaseLock: () => apiFetch<{ ok: boolean }>('/api/scheduler/release-lock', { method: 'POST' }),

  // ── Analytics ──
  getCommandCenter: () => apiFetch<CommandCenter>('/api/command-center'),
  getAnalyticsOverview: () => apiFetch<AnalyticsOverview>('/api/analytics/overview'),
  getSiteAnalytics: (siteId: string) => apiFetch<SiteAnalytics>(`/api/analytics/site/${siteId}`),
  snapshotStats: () => apiFetch<{ snapshots: number }>('/api/analytics/snapshot', { method: 'POST' }),
  getAlerts: () => apiFetch<AlertRow[]>('/api/analytics/alerts'),
  ackAlert: (id: number) => apiFetch<{ ok: boolean }>(`/api/analytics/alerts/${id}/ack`, { method: 'POST' }),
  getMovers: () => apiFetch<SiteMover[]>('/api/analytics/movers'),

  // ── Organic operations platform ──
  getPlatformOverview: (filters: { site_id?: string; workspace_only?: boolean } = {}) =>
    apiFetch<PlatformOverview>(`/api/platform/overview?${new URLSearchParams(Object.entries(filters).filter(([,v]) => v != null).map(([k,v]) => [k, String(v)]))}`),
  getIntegrations: () => apiFetch<PlatformIntegration[]>('/api/platform/integrations'),
  createIntegration: (data: { provider: IntegrationProvider; site_id?: string | null; name?: string; config?: Record<string, unknown>; cadence_minutes?: number }) =>
    apiFetch<PlatformIntegration>('/api/platform/integrations', { method: 'POST', body: JSON.stringify(data) }),
  updateIntegration: (id: string, data: { site_id?: string | null; name?: string; config?: Record<string, unknown>; enabled?: boolean; cadence_minutes?: number }) =>
    apiFetch<PlatformIntegration>(`/api/platform/integrations/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteIntegration: (id: string) => apiFetch<{ ok: boolean }>(`/api/platform/integrations/${id}`, { method: 'DELETE' }),
  syncIntegration: (id: string) => apiFetch<{ ok: boolean; observations: number; message: string }>(`/api/platform/integrations/${id}/sync`, { method: 'POST' }),
  getMetrics: (filters: { source?: string; metric?: string; site_id?: string; workspace_only?: boolean; from?: string; to?: string; limit?: number } = {}) =>
    apiFetch<MetricObservation[]>(`/api/platform/metrics?${new URLSearchParams(Object.entries(filters).filter(([,v]) => v != null).map(([k,v]) => [k, String(v)]))}`),
  getWorkItems: (filters: { status?: string; assignee?: string; include_snoozed?: boolean; limit?: number } = {}) =>
    apiFetch<WorkItem[]>(`/api/platform/work-items?${new URLSearchParams(Object.entries(filters).filter(([,v]) => v != null).map(([k,v]) => [k, String(v)]))}`),
  createWorkItem: (data: Partial<WorkItem> & { title: string }) => apiFetch<WorkItem>('/api/platform/work-items', { method: 'POST', body: JSON.stringify(data) }),
  updateWorkItem: (id: string, data: { status?: string; assignee_user_id?: string | null; due_at?: string | null; snoozed_until?: string | null; severity?: string }) =>
    apiFetch<WorkItem>(`/api/platform/work-items/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  remediateWorkItem: (id: string, data: { action: 'mark_fixed' | 'google_validate' | 'resolve' | 'reopen'; note?: string; page_url?: string }) =>
    apiFetch<WorkItemRemediationResult>(`/api/platform/work-items/${id}/remediation`, { method: 'POST', body: JSON.stringify(data) }),
  bulkWorkItems: (ids: string[], changes: Record<string, unknown>, preview = false) =>
    apiFetch<{ preview?: boolean; affected?: number; items?: WorkItem[]; updated?: WorkItem[] }>('/api/platform/work-items/bulk', { method: 'POST', body: JSON.stringify({ ids, changes, preview }) }),
  getTimeline: () => apiFetch<Array<{ id: string; site_id: string | null; kind: string; title: string; note: string | null; event_at: string; metadata: Record<string, unknown> }>>('/api/platform/timeline'),
  addAnnotation: (data: { site_id?: string; kind?: string; title: string; note?: string; event_at?: string; metadata?: Record<string, unknown> }) =>
    apiFetch<{ id: string }>('/api/platform/annotations', { method: 'POST', body: JSON.stringify(data) }),
  getSavedViews: () => apiFetch<Array<{ id: string; name: string; config: Record<string, unknown>; is_default: number }>>('/api/platform/views'),
  saveView: (data: { id?: string; name: string; config: Record<string, unknown>; is_default?: boolean }) => apiFetch<{ id: string }>('/api/platform/views', { method: 'POST', body: JSON.stringify(data) }),
  deleteView: (id: string) => apiFetch<{ ok: boolean }>(`/api/platform/views/${id}`, { method: 'DELETE' }),
  getReportTemplates: () => apiFetch<ReportTemplate[]>('/api/platform/reports/templates'),
  createReportTemplate: (data: { name: string; sections?: string[]; branding?: ReportTemplate['branding']; recipients?: string[]; cadence?: string }) => apiFetch<ReportTemplate>('/api/platform/reports/templates', { method: 'POST', body: JSON.stringify(data) }),
  updateReportTemplate: (id: string, data: Partial<ReportTemplate>) => apiFetch<ReportTemplate>(`/api/platform/reports/templates/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteReportTemplate: (id: string) => apiFetch<{ ok: boolean }>(`/api/platform/reports/templates/${id}`, { method: 'DELETE' }),
  getReportRuns: () => apiFetch<ReportRun[]>('/api/platform/reports/runs'),
  generateReport: (data: { template_id?: string; period_start?: string; period_end?: string; email?: boolean }) => apiFetch<{ id: string; snapshot: Record<string, unknown>; emailed: number }>('/api/platform/reports/generate', { method: 'POST', body: JSON.stringify(data) }),
  sendDigest: () => apiFetch<{ sent: boolean }>('/api/platform/digest/send', { method: 'POST' }),
  getUsage: () => apiFetch<{ summary: { total_cost: number; rows: Array<Record<string, unknown>> }; ledger: UsageRow[]; budgets: BudgetStatus[] }>('/api/platform/usage'),
  getBudgets: () => apiFetch<{ policies: Array<Record<string, unknown>>; status: BudgetStatus[] }>('/api/platform/budgets'),
  saveBudget: (data: { id?: string; user_id?: string; provider?: string; period?: string; limit_value: number; limit_unit?: string; warning_pct?: number; hard_limit?: boolean }) => apiFetch<{ id: string }>('/api/platform/budgets', { method: 'POST', body: JSON.stringify(data) }),
  deleteBudget: (id: string) => apiFetch<{ ok: boolean }>(`/api/platform/budgets/${id}`, { method: 'DELETE' }),
  getWebhooks: () => apiFetch<Array<{ id: string; name: string; url: string; events: string[]; enabled: boolean; failure_count: number; last_error: string | null }>>('/api/platform/webhooks'),
  createWebhook: (data: { name: string; url: string; events: string[] }) => apiFetch<{ id: string; signingSecret: string }>('/api/platform/webhooks', { method: 'POST', body: JSON.stringify(data) }),
  deleteWebhook: (id: string) => apiFetch<{ ok: boolean }>(`/api/platform/webhooks/${id}`, { method: 'DELETE' }),
  getServiceTokens: () => apiFetch<Array<{ id: string; name: string; scopes: string[]; expires_at: string | null; last_used_at: string | null; revoked_at: string | null }>>('/api/platform/tokens'),
  createServiceToken: (data: { name: string; scopes: string[]; expires_at?: string }) => apiFetch<{ id: string; token: string }>('/api/platform/tokens', { method: 'POST', body: JSON.stringify(data) }),
  revokeServiceToken: (id: string) => apiFetch<{ ok: boolean }>(`/api/platform/tokens/${id}`, { method: 'DELETE' }),
  // MCP (AI assistant) access — account-wide personal tokens for the MCP server.
  getMcpInfo: () => apiFetch<{ endpoint: string; transport: string; scopes: string[]; oauth?: { issuer: string; authorizationEndpoint: string; tokenEndpoint: string; registrationEndpoint: string } }>('/api/mcp/info'),
  getOAuthClients: () => apiFetch<Array<{ id: string; name: string; redirect_uris: string[]; token_endpoint_auth_method: string; created_at: string; last_used_at: string | null }>>('/api/oauth/clients'),
  createOAuthClient: (data: { name: string; redirect_uris: string[]; confidential: boolean }) => apiFetch<{ client_id: string; client_secret?: string; client_name: string; redirect_uris: string[]; authorization_endpoint: string; token_endpoint: string; issuer: string }>('/api/oauth/clients', { method: 'POST', body: JSON.stringify(data) }),
  deleteOAuthClient: (id: string) => apiFetch<{ ok: boolean }>(`/api/oauth/clients/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  getMcpTokens: () => apiFetch<Array<{ id: string; name: string; scopes: string[]; expires_at: string | null; last_used_at: string | null; revoked_at: string | null; created_at: string }>>('/api/mcp/tokens'),
  createMcpToken: (data: { name: string; scopes: string[]; expiresInDays?: number }) => apiFetch<{ id: string; token: string }>('/api/mcp/tokens', { method: 'POST', body: JSON.stringify(data) }),
  revokeMcpToken: (id: string) => apiFetch<{ ok: boolean }>(`/api/mcp/tokens/${id}`, { method: 'DELETE' }),
  getConnectedApps: () => apiFetch<Array<{ id: string; client_name: string; scopes: string[]; created_at: string; last_used_at: string | null }>>('/api/oauth/apps'),
  revokeConnectedApp: (id: string) => apiFetch<{ ok: boolean }>(`/api/oauth/apps/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  /** Change what a connected app may do; it picks the new access up on its next request (a new chat shows the tools). */
  updateConnectedApp: (id: string, scopes: string[]) => apiFetch<{ ok: boolean; scopes: string[] }>(`/api/oauth/apps/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ scopes }) }),
  getOAuthRequest: (id: string) => apiFetch<{ id: string; client_name: string; client_domain: string | null; redirect_host: string; requested_scopes: string[]; previously_granted: string[] | null; scopes: Array<{ id: string; label: string; description: string }>; user: { email: string; name: string | null }; workspaces: string[] }>(`/api/oauth/requests/${encodeURIComponent(id)}`),
  decideOAuthRequest: (id: string, approve: boolean, scopes: string[]) => apiFetch<{ redirect: string }>(`/api/oauth/requests/${encodeURIComponent(id)}/decision`, { method: 'POST', body: JSON.stringify({ approve, scopes }) }),
  getContentActions: () => apiFetch<ContentAction[]>('/api/platform/content/actions'),
  createContentAction: (data: { site_id?: string; integration_id?: string; kind: string; title: string; rationale?: string; evidence?: Record<string, unknown>; payload: Record<string, unknown> }) => apiFetch<ContentAction>('/api/platform/content/actions', { method: 'POST', body: JSON.stringify(data) }),
  advanceContentAction: (id: string, step: 'approve' | 'stage' | 'publish' | 'verify' | 'rollback') => apiFetch<ContentAction>(`/api/platform/content/actions/${id}/${step}`, { method: 'POST' }),
  auditContent: (site_id?: string) => apiFetch<{ sites: number; pages: number; issues: number }>('/api/platform/content/audit', { method: 'POST', body: JSON.stringify({ site_id, force: true }) }),
  getLocalEntities: () => apiFetch<LocalEntity[]>('/api/platform/entities'),
  discoverLocalEntity: (site_id: string) => apiFetch<EntityDiscovery>('/api/platform/entities/discover', { method: 'POST', body: JSON.stringify({ site_id }) }),
  saveLocalEntity: (data: Partial<LocalEntity> & {name:string;market:string}) => apiFetch<LocalEntity>('/api/platform/entities', { method: 'POST', body: JSON.stringify(data) }),
  deleteLocalEntity: (id:string) => apiFetch<{ok:boolean}>(`/api/platform/entities/${id}`, { method: 'DELETE' }),
  runPlatformAutomation: () => apiFetch<Record<string, number>>('/api/platform/automation/run', { method: 'POST' }),
  getGovernance: () => apiFetch<Record<string, string>>('/api/platform/governance'),
  saveGovernance: (data: Record<string, unknown>) => apiFetch<{ ok: boolean }>('/api/platform/governance', { method: 'PUT', body: JSON.stringify(data) }),

  // ── llms.txt lifecycle ──
  getLlmsAudit: (siteId: string) => apiFetch<LlmsAudit>(`/api/sites/${siteId}/llms-audit`),
  getSiteFileHistory: (siteId: string) => apiFetch<SiteFileSnapshot[]>(`/api/sites/${siteId}/file-history`),
  generateLlms: (siteId: string) =>
    apiFetch<GeneratedLlms>(`/api/sites/${siteId}/llms/generate`, { method: 'POST' }),
  saveLlms: (siteId: string, content: string) =>
    apiFetch<{ ok: boolean }>(`/api/sites/${siteId}/llms`, { method: 'PUT', body: JSON.stringify({ content }) }),

  // ── Bing Webmaster ──
  getBingQuota: (siteId: string) => apiFetch<{ DailyQuota: number; MonthlyQuota: number }>(`/api/bing/quota/${siteId}`),
  bingSubmit: (siteId: string, urls?: string[]) =>
    apiFetch<{ submitted: number }>(`/api/bing/submit/${siteId}`, { method: 'POST', body: JSON.stringify({ urls }) }),

  // ── Unified search performance ──
  getPerformance: (siteId: string, days: number) =>
    apiFetch<PerformanceResponse>(`/api/performance/${siteId}?days=${days}`),
  getCrawlIssues: (siteId: string) =>
    apiFetch<{ available: boolean; reason?: string; issues: Array<{ url: string; code?: number; issues: string[] }> }>(`/api/sites/${siteId}/crawl-issues`),
  submitCombined: (siteId: string, engines: Array<'google' | 'bing'>) =>
    apiFetch<{ google?: { runId?: string; error?: string }; bing?: { submitted?: number; error?: string } }>(
      `/api/submit/${siteId}`, { method: 'POST', body: JSON.stringify({ engines }) }),
  getPerfDimension: (siteId: string, days: number, dimension: 'country' | 'device' | 'searchAppearance') =>
    apiFetch<{ available: boolean; reason?: string; rows: Array<{ key: string; clicks: number; impressions: number; ctr: number; position: number }> }>(
      `/api/performance/${siteId}/dimension?days=${days}&dimension=${dimension}`),
  getPerfDeltas: (siteId: string, engine: 'google' | 'bing') =>
    apiFetch<{ engine: string; deltas: Array<{ metric: string; current: number; previous: number; changePct: number }> }>(
      `/api/performance/${siteId}/deltas?engine=${engine}`),
  snapshotPerf: (siteId: string) =>
    apiFetch<{ ok: boolean }>(`/api/performance/${siteId}/snapshot`, { method: 'POST' }),
  getQueryTrend: (siteId: string, query: string) =>
    apiFetch<{ query: string; points: Array<{ day: string; clicks: number; impressions: number; position: number }> }>(
      `/api/performance/${siteId}/query-trend?query=${encodeURIComponent(query)}`),
  getTrackableQueries: (siteId: string) =>
    apiFetch<Array<{ query: string; clicks: number }>>(`/api/performance/${siteId}/trackable-queries`),
  getTrackedQueries: (siteId: string) =>
    apiFetch<Array<{ id: number; query: string; last_position: number | null }>>(`/api/performance/${siteId}/tracked-queries`),
  addTrackedQuery: (siteId: string, query: string) =>
    apiFetch<{ ok: boolean }>(`/api/performance/${siteId}/tracked-queries`, { method: 'POST', body: JSON.stringify({ query }) }),
  removeTrackedQuery: (id: number) =>
    apiFetch<{ ok: boolean }>(`/api/performance/tracked-queries/${id}`, { method: 'DELETE' }),

  // ── Agent readiness (isitagentready-style) ──
  getAgentReadiness: (siteId: string) => apiFetch<AgentReadiness>(`/api/sites/${siteId}/agent-readiness`),

  // ── Hygiene / CrUX ──
  runHygiene: (siteId: string) => apiFetch<HygieneReport>(`/api/sites/${siteId}/hygiene`),
  refreshCrux: (siteId: string) => apiFetch<CruxResult | { error: string }>(`/api/crux/${siteId}/refresh`, { method: 'POST' }),

  // ── Page priorities ──
  getInternalLinks: (siteId: string) => apiFetch<InternalLinkReport>(`/api/sites/${siteId}/internal-links`),
  getSnippetChanges: (siteId: string) => apiFetch<SnippetChange[]>(`/api/sites/${siteId}/snippet-changes`),
  getPageVitals: (siteId: string) => apiFetch<PageVitalsReport>(`/api/sites/${siteId}/page-vitals`),
  refreshPageVitals: (siteId: string) =>
    apiFetch<PageVitalsReport & { checked: number; failing: number }>(`/api/sites/${siteId}/page-vitals/refresh`, { method: 'POST' }),

  // ── Ranking playbook ──
  getPlaybook: (siteId: string) => apiFetch<PlaybookView>(`/api/sites/${encodeURIComponent(siteId)}/playbook`),
  refreshPlaybook: (siteId: string) => apiFetch<PlaybookView>(`/api/sites/${encodeURIComponent(siteId)}/playbook/refresh`, { method: 'POST' }),
  setPlaybookStatus: (siteId: string, oppId: string, status: PlaybookStatus) =>
    apiFetch<{ opportunity: PlaybookOpportunity }>(`/api/sites/${encodeURIComponent(siteId)}/playbook/${encodeURIComponent(oppId)}/status`, { method: 'POST', body: JSON.stringify({ status }) }),
  draftPlaybookFix: (siteId: string, oppId: string) =>
    apiFetch<{ opportunity: PlaybookOpportunity }>(`/api/sites/${encodeURIComponent(siteId)}/playbook/${encodeURIComponent(oppId)}/draft`, { method: 'POST' }),
  sendPlaybookToWork: (siteId: string, oppId: string) =>
    apiFetch<{ opportunity: PlaybookOpportunity }>(`/api/sites/${encodeURIComponent(siteId)}/playbook/${encodeURIComponent(oppId)}/send-to-work`, { method: 'POST' }),
  bulkPlaybook: (siteId: string, ids: string[], action: PlaybookStatus | 'send-to-work') =>
    apiFetch<{ opportunities: PlaybookOpportunity[]; failed: Array<{ id: string; error: string }> }>(`/api/sites/${encodeURIComponent(siteId)}/playbook/bulk`, { method: 'POST', body: JSON.stringify({ ids, action }) }),
  getPlaybookSummary: () => apiFetch<{ sites: PlaybookSummarySite[] }>('/api/playbook/summary'),

  // ── AI citations ──
  getAiProviders: () => apiFetch<{ all: string[]; configured: string[] }>('/api/ai/providers'),
  getAiPrompts: () => apiFetch<AiPrompt[]>('/api/ai/prompts'),
  getAiMigration: () => apiFetch<AiMigrationPlan>('/api/ai/migration'),
  upgradeAiPrompts: (data: AiMigrationPolicy) => apiFetch<{ prompts_upgraded: number; results_preserved: number }>('/api/ai/migration', { method: 'POST', body: JSON.stringify(data) }),
  addAiPrompt: (prompt: string, site_id?: string | null, category: AiPromptCategory = 'discovery', schedule: Partial<Pick<AiPrompt, 'group_name' | 'locale' | 'device' | 'persona' | 'cadence'>> = {}) =>
    apiFetch<AiPrompt>('/api/ai/prompts', { method: 'POST', body: JSON.stringify({ prompt, site_id, category, ...schedule }) }),
  updateAiPrompt: (id: number, data: Partial<AiPrompt>) => apiFetch<AiPrompt>(`/api/ai/prompts/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteAiPrompt: (id: number) => apiFetch<{ ok: boolean }>(`/api/ai/prompts/${id}`, { method: 'DELETE' }),
  getAiResults: () => apiFetch<AiResult[]>('/api/ai/results'),
  getAiInsights: (scope: { siteId?: string | null; scoped?: boolean; days?: 7 | 30 | 90 } = {}) => {
    const query = new URLSearchParams();
    if (scope.scoped) query.set('scoped', 'true');
    if (scope.siteId) query.set('site_id', scope.siteId);
    if (scope.days) query.set('days', String(scope.days));
    return apiFetch<AiInsights>(`/api/ai/insights${query.size ? `?${query}` : ''}`);
  },
  getAiConfig: () => apiFetch<AiCitationConfig>('/api/ai/config'),
  saveAiConfig: (data: { competitorDomains: string; brandAliases: string }) => apiFetch<{ ok: boolean }>('/api/ai/config', { method: 'PUT', body: JSON.stringify(data) }),
  runAiPrompt: (id: number) => apiFetch<{ results: AiRunResult[] }>(`/api/ai/run/${id}`, { method: 'POST' }),
  runAllAiPrompts: (scope: { siteId?: string | null; scoped?: boolean } = {}) => apiFetch<{ ran: number }>('/api/ai/run-all', {
    method: 'POST', body: JSON.stringify({ site_id: scope.siteId ?? null, scoped: scope.scoped ?? false }),
  }),
  getAiThread: (promptId: number, provider: string) =>
    apiFetch<AiResult[]>(`/api/ai/prompts/${promptId}/thread/${provider}`),
  replyAiThread: (promptId: number, provider: string, message: string) =>
    apiFetch<AiResult>(`/api/ai/prompts/${promptId}/reply`, { method: 'POST', body: JSON.stringify({ provider, message }) }),
  provisionGeminiKey: () =>
    apiFetch<{ ok: boolean; error?: string; needsRelink?: boolean }>('/api/ai/provision/gemini', { method: 'POST', body: JSON.stringify({}) }),

  // AI model probing + selection (per workspace)
  getAiModels: () => apiFetch<{ providers: ProviderModels[] }>('/api/ai/models'),
  saveAiModels: (data: Record<string, string>) =>
    apiFetch<{ ok: boolean }>('/api/ai/models', { method: 'PUT', body: JSON.stringify(data) }),

  // ── Workspaces (tenant / client base) ──
  getWorkspaces: () => apiFetch<Workspace[]>('/api/workspaces'),
  /** Which of my workspaces holds an item a link points at (404 when none). */
  locateWorkspace: (kind: string, id: string) =>
    apiFetch<{ workspace_id: string; slug: string }>(`/api/workspaces/locate?kind=${encodeURIComponent(kind)}&id=${encodeURIComponent(id)}`),
  createWorkspace: (name: string) =>
    apiFetch<Workspace>('/api/workspaces', { method: 'POST', body: JSON.stringify({ name }) }),
  renameWorkspace: (id: string, name: string) =>
    apiFetch<{ ok: boolean }>(`/api/workspaces/${id}`, { method: 'PATCH', body: JSON.stringify({ name }) }),
  deleteWorkspace: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/workspaces/${id}`, { method: 'DELETE' }),
  getWorkspaceMembers: (id: string) =>
    apiFetch<WorkspaceMember[]>(`/api/workspaces/${id}/members`),
  addWorkspaceMember: (id: string, email: string, role?: 'admin' | 'editor' | 'viewer', aiCitations?: boolean) =>
    apiFetch<{ ok: boolean }>(`/api/workspaces/${id}/members`, { method: 'POST', body: JSON.stringify({ email, role, ai_citations: aiCitations }) }),
  removeWorkspaceMember: (id: string, userId: string) =>
    apiFetch<{ ok: boolean }>(`/api/workspaces/${id}/members/${userId}`, { method: 'DELETE' }),
  updateWorkspaceMember: (id: string, userId: string, data: { role?: 'admin' | 'editor' | 'viewer'; ai_citations?: boolean; disabled?: boolean; permissions?: Partial<Record<WorkspaceCapability, boolean>> }) =>
    apiFetch<{ ok: boolean }>(`/api/workspaces/${id}/members/${userId}`, { method: 'PATCH', body: JSON.stringify(data) }),
  resetMemberPassword: (id: string, userId: string) =>
    apiFetch<{ ok: boolean; emailed: boolean; resetPath?: string }>(`/api/workspaces/${id}/members/${userId}/reset-password`, { method: 'POST' }),
  clearMember2fa: (id: string, userId: string) =>
    apiFetch<{ ok: boolean }>(`/api/workspaces/${id}/members/${userId}/clear-2fa`, { method: 'POST' }),

  // ── Workspace invites (email join links) ──
  getWorkspaceInvites: (id: string) => apiFetch<WorkspaceInvite[]>(`/api/workspaces/${id}/invites`),
  createWorkspaceInvite: (id: string, email: string, role: 'admin' | 'editor' | 'viewer', aiCitations = true) =>
    apiFetch<{ ok: boolean; emailed: boolean; inviteLink?: string }>(`/api/workspaces/${id}/invites`, { method: 'POST', body: JSON.stringify({ email, role, ai_citations: aiCitations }) }),
  revokeWorkspaceInvite: (id: string, inviteId: string) =>
    apiFetch<{ ok: boolean }>(`/api/workspaces/${id}/invites/${inviteId}`, { method: 'DELETE' }),
  getInvite: (token: string) => apiFetch<InvitePreview>(`/api/invites/${encodeURIComponent(token)}`),
  acceptInvite: (token: string, data: { password?: string; name?: string }) =>
    apiFetch<CurrentUser>(`/api/invites/${encodeURIComponent(token)}/accept`, { method: 'POST', body: JSON.stringify(data) }),

  // ── Super-admin: all workspaces ──
  getAllWorkspaces: () => apiFetch<AdminWorkspaceSummary[]>('/api/admin/workspaces'),
  reassignWorkspaceOwner: (id: string, ownerUserId: string) =>
    apiFetch<{ ok: boolean }>(`/api/admin/workspaces/${id}/owner`, { method: 'PATCH', body: JSON.stringify({ ownerUserId }) }),

  // ── User management (super-admin) ──
  listUsers: () => apiFetch<CurrentUser[]>('/api/users'),
  createUser: (data: { email: string; password: string; name?: string; role?: string; superAdmin?: boolean; workspaceId?: string; workspaceRole?: 'admin' | 'editor' | 'viewer'; aiCitations?: boolean }) =>
    apiFetch<CurrentUser>('/api/users', { method: 'POST', body: JSON.stringify(data) }),
  updateUser: (id: string, data: { password?: string; superAdmin?: boolean; disabled?: boolean; email?: string; name?: string | null; role?: string }) =>
    apiFetch<{ ok: boolean }>(`/api/users/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteUser: (id: string) => apiFetch<{ ok: boolean }>(`/api/users/${id}`, { method: 'DELETE' }),
  getAdminUser: (id: string) => apiFetch<AdminUserDetail>(`/api/admin/users/${id}`),
  generateUserPassword: (id: string) =>
    apiFetch<{ ok: boolean; temporaryPassword: string; mustChangePassword: boolean }>(`/api/admin/users/${id}/generate-password`, { method: 'POST' }),
  sendUserPasswordReset: (id: string) =>
    apiFetch<{ ok: boolean; emailed: boolean; resetPath?: string }>(`/api/admin/users/${id}/send-password-reset`, { method: 'POST' }),
  clearUser2fa: (id: string) => apiFetch<{ ok: boolean }>(`/api/admin/users/${id}/clear-2fa`, { method: 'POST' }),
  impersonateUser: (id: string) => apiFetch<CurrentUser>(`/api/admin/users/${id}/impersonate`, { method: 'POST' }),
  getAuditEvents: (limit = 100) => apiFetch<AuditEvent[]>(`/api/admin/audit-events?limit=${limit}`),

  // ── Bing accounts (multiple per workspace) ──
  getBingAccounts: () => apiFetch<BingAccount[]>('/api/bing/accounts'),
  startBingOAuth: (name?: string) => apiFetch<{ authorizationUrl: string }>('/api/auth/bing/start', { method: 'POST', body: JSON.stringify({ name }) }),
  addBingAccount: (name: string, apiKey: string) =>
    apiFetch<BingAccount>('/api/bing/accounts', { method: 'POST', body: JSON.stringify({ name, apiKey }) }),
  removeBingAccount: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/bing/accounts/${id}`, { method: 'DELETE' }),

  // ── Passkeys (WebAuthn) ──
  passkeyRegisterStart: () => apiFetch<PublicKeyCredentialCreationOptionsJSON & { challengeId: string }>('/api/auth/passkeys/register/start', { method: 'POST' }),
  passkeyRegisterFinish: (name: string, challengeId: string, credential: unknown) =>
    apiFetch<{ ok: boolean }>('/api/auth/passkeys/register/finish', { method: 'POST', body: JSON.stringify({ name, challengeId, credential }) }),
  passkeyLoginStart: (email?: string) =>
    apiFetch<PublicKeyCredentialRequestOptionsJSON & { challengeId: string }>('/api/auth/passkeys/login/start', { method: 'POST', body: JSON.stringify({ email }) }),
  passkeyLoginFinish: (challengeId: string, credential: unknown) =>
    apiFetch<CurrentUser>('/api/auth/passkeys/login/finish', { method: 'POST', body: JSON.stringify({ challengeId, credential }) }),
  listPasskeys: () => apiFetch<PasskeyInfo[]>('/api/auth/passkeys'),
  deletePasskey: (id: string) => apiFetch<{ ok: boolean }>(`/api/auth/passkeys/${id}`, { method: 'DELETE' }),

  // ── SSO / OIDC ──
  ssoProviders: () => apiFetch<Array<{ id: string; name: string }>>('/api/auth/sso/providers'),
};

// ── Workspace / user / bing / passkey types ─────────────────────────────────

export interface Workspace {
  id: string;
  name: string;
  /** The workspace's part of dashboard URLs: /w/<slug>/… */
  slug?: string;
  created_at?: string;
  is_owner: boolean;
  is_active?: boolean;
  role?: 'owner' | 'admin' | 'editor' | 'viewer' | null;
  can_manage?: boolean;
  permissions?: Record<WorkspaceCapability, boolean>;
}
export interface WorkspaceMember {
  user_id: string; email: string; name: string | null; role: string; is_owner: boolean;
  ai_citations: boolean; disabled: boolean; permissions: Record<WorkspaceCapability, boolean>;
}
export type WorkspaceCapability = 'manage_sites' | 'manage_integrations' | 'manage_notifications' | 'manage_content' | 'manage_reports' | 'manage_governance' | 'manage_ads' | 'manage_reviews';
export const WORKSPACE_CAPABILITIES: Array<{ id: WorkspaceCapability; label: string }> = [
  { id: 'manage_sites', label: 'Manage sites' },
  { id: 'manage_integrations', label: 'Manage integrations & API keys' },
  { id: 'manage_notifications', label: 'Manage notifications' },
  { id: 'manage_content', label: 'Manage work & content' },
  { id: 'manage_reports', label: 'Manage reports' },
  { id: 'manage_governance', label: 'Manage governance & budgets' },
  { id: 'manage_ads', label: 'Manage Google Ads (budgets, guardrails, approvals)' },
  { id: 'manage_reviews', label: 'Manage Google Business Profile (reviews, posts, photos, profile edits and their rules)' },
];
export interface WorkspaceInvite {
  id: string; email: string; role: string; ai_citations: boolean; expires_at: string; created_at: string;
}
export interface InvitePreview {
  email: string; workspaceName: string; workspaceSlug?: string; role: string; hasAccount: boolean;
}
export interface AdminWorkspaceSummary {
  id: string; name: string; owner_user_id: string | null; owner_email: string | null;
  member_count: number; site_count: number; created_at: string;
}
export interface UserWorkspaceAccess {
  workspace_id: string; workspace_name: string; role: 'owner' | 'admin' | 'editor' | 'viewer';
  is_owner: boolean; ai_citations: boolean; disabled: boolean;
  permissions: Record<WorkspaceCapability, boolean>;
}
export interface AuditEvent {
  id: number; actor_user_id: string | null; actor_email?: string | null;
  target_user_id: string | null; target_email?: string | null; workspace_id: string | null;
  action: string; detail: string | null; ip_address: string | null; created_at: string;
}
export interface AdminUserDetail {
  user: CurrentUser;
  workspaces: UserWorkspaceAccess[];
  google_accounts: Array<{ id: string; email: string | null; needs_reauth: boolean; workspace_ids: string[]; created_at?: string }>;
  audit: AuditEvent[];
}
export interface BingAccount { id: string; name: string; auth_type: 'api_key' | 'oauth'; expires_at: string | null; created_at: string }

export type NotifyChannel = 'slack' | 'discord' | 'ntfy' | 'telegram' | 'webhook' | 'email' | 'whatsapp';
export interface NotifyChannelResult { channel: NotifyChannel; configured: boolean; ok: boolean; error?: string }
export interface NotificationDelivery {
  id: number; workspace_id: string; event_type: string; channel: NotifyChannel;
  status: 'sent' | 'failed'; title: string; error: string | null; created_at: string;
}

export interface CommandAction {
  id: string; priority: 'critical' | 'high' | 'medium' | 'low';
  kind: 'indexing' | 'search' | 'ai' | 'integration' | 'experience';
  title: string; description: string; to: string; count?: number;
}
export interface CommandCenter {
  generatedAt: string;
  score: {
    overall: number | null; indexation: number | null; aiVisibility: number | null;
    agentReadiness: number | null; operations: number; completeness: number; explanation: string[];
  };
  metrics: {
    sites: number; urls: number; indexed: number; indexedRate: number | null; stale: number;
    failures: number; openAlerts: number; clicks7d: number; clicksChange: number | null;
    aiPrompts: number; aiChecks: number; aiVisibility: number | null; aiChange: number | null;
  };
  integrations: { google: number; bing: number; aiProviders: number; notifications: number };
  actions: CommandAction[]; movers: SiteMover[]; ai: AiInsights;
}
export interface PasskeyInfo { id: string; name: string | null; created_at: string }

// Minimal shapes of the WebAuthn JSON options the backend returns (subset used
// by the browser's navigator.credentials calls after base64url→ArrayBuffer).
export interface PublicKeyCredentialCreationOptionsJSON { [k: string]: unknown }
export interface PublicKeyCredentialRequestOptionsJSON { [k: string]: unknown }

// ── Analytics types ───────────────────────────────────────────────────────────

export interface SiteSnapshot {
  site_id: string; day: string;
  urls_total: number; urls_submitted: number; urls_google: number; urls_indexnow: number;
  urls_indexed: number; urls_not_indexed: number; urls_with_schema: number; urls_stale: number;
  failures: number;
}
export interface SiteOverviewRow extends SiteSnapshot {
  name: string; domain: string;
  trend: Array<{ day: string; urls_indexed: number; urls_total: number }>;
}
export interface AnalyticsOverview {
  sites: SiteOverviewRow[];
  totals: { sites: number; urls_total: number; urls_indexed: number; urls_stale: number; failures: number; open_alerts: number };
}
export interface SiteAnalytics {
  site: Site;
  snapshot: SiteSnapshot;
  trend: SiteSnapshot[];
  states: Array<{ state: string; count: number }>;
  freshness: Array<{ url: string; last_seen_lastmod: string; gsc_last_inspected: string | null; gsc_indexing_state: string | null }>;
  failures: Array<{ url: string; api: string; fail_count: number; last_failed_at: string }>;
  crux: Array<{ day: string; lcp_ms: number | null; inp_ms: number | null; cls: number | null }>;
}
export interface AlertRow {
  id: number; site_id: string | null; domain?: string | null;
  kind: string; severity: 'info' | 'warn' | 'error'; message: string; detail?: string | null;
  acked: number; created_at: string;
}
export interface SiteMoverMetric { current: number; previous: number; changePct: number }
export interface SiteMover {
  site_id: string; name: string; domain: string;
  clicks: SiteMoverMetric; impressions: SiteMoverMetric; position: SiteMoverMetric;
}
export interface LlmsAudit {
  live: { status: number; text: string };
  liveFull: { status: number } | null;
  generated: string;
  robotsLive: { status: number; text: string };
  robotsGenerated: string;
  lint: { ok: boolean; issues: string[]; stats: { bytes: number; lines: number; links: number; sections: number } };
  drift: boolean;
  custom: string | null;
  aiProvider: string | null;
}
export interface GeoFileDeployResult { target: 'robots' | 'llms' | 'llms-sitemap'; ok: boolean; method: 'webhook' | 'ftp' | 'none'; message: string }
export interface GeoDeployResult { robots: GeoFileDeployResult; llms: GeoFileDeployResult; llmsSitemap: GeoFileDeployResult }
export interface SiteFileSnapshot {
  id: number;
  site_id: string;
  file_kind: 'robots.txt' | 'llms.txt';
  source: 'live' | 'deployment';
  http_status: number | null;
  content_hash: string;
  content: string;
  matches_generated: number | null;
  observed_at: string;
  added_lines: number;
  removed_lines: number;
}
export interface GeneratedLlms { content: string; provider: string; model: string; pagesScanned: number }
export interface HygieneReport {
  checked: number;
  issues: Array<{ url: string; kind: string; detail: string }>;
}
export interface CruxResult { lcp_ms: number | null; inp_ms: number | null; cls: number | null }

export interface LinkSuggestion { source: string; sourceTitle: string | null; sharedTerms: string[]; sourceClicks: number }
export interface LinkTarget {
  url: string; title: string | null; inbound: number; kind: 'orphan' | 'weak'; pageTwo: boolean;
  clicks: number; impressions: number; position: number | null; anchorHint: string | null; suggestions: LinkSuggestion[];
}
export interface InternalLinkReport {
  sitemapPages: number; inventoried: number; coverage: number; orphansConfirmed: boolean;
  targets: LinkTarget[]; weakOrOrphanUrls: string[];
}
export interface PageTotals { clicks: number; impressions: number; ctr: number; position: number; days: number }
export interface SnippetChange {
  id: number; url: string; changed_at: string;
  old_title: string | null; new_title: string | null; old_description: string | null; new_description: string | null;
  before: PageTotals; after: PageTotals; ctrChangePct: number | null; positionChange: number | null;
  verdict: 'improved' | 'worse' | 'no_change' | 'collecting' | 'insufficient_data'; readyOn: string;
}
export interface PageVitalsRow {
  url: string; day: string; has_data: number; lcp_ms: number | null; inp_ms: number | null; cls: number | null;
  rating: 'good' | 'needs_improvement' | 'poor' | null; clicks: number; impressions: number; position: number | null;
}
export interface PageVitalsReport { configured: boolean; pages: PageVitalsRow[] }

// ── Ranking playbook ──
export type PlaybookKind = 'ctr_gap' | 'striking_distance' | 'cannibalisation' | 'content_decay';
export type PlaybookEffort = 'S' | 'M' | 'L';
export type PlaybookConfidence = 'high' | 'medium' | 'low';
export type PlaybookStatus = 'open' | 'dismissed' | 'done';
export interface PlaybookStep { text: string; copy?: string }
export interface PlaybookDraft {
  title: string; title_alternatives: string[]; meta_description: string; h1: string;
  content_additions: Array<{ heading: string; why: string; queries: string[] }>;
  internal_link_anchors: Array<{ anchor: string; from: string }>;
  rationale: string; unsure: string[]; needs_edit: string[]; provider: string; model: string;
}
export interface PlaybookOpportunity {
  id: string; site_id: string; kind: PlaybookKind; subtype: string | null; page: string; secondary_page: string | null;
  headline: string; steps: PlaybookStep[]; evidence: Record<string, unknown>; low: number; high: number; point: number;
  effort: PlaybookEffort; confidence: PlaybookConfidence; counted: number; hidden: number;
  status: 'open' | 'dismissed' | 'done' | 'resolved'; changed: number; first_seen: string; last_seen: string; computed_at: string;
  work_item_id: string | null; draft: PlaybookDraft | null; draft_at: string | null; done_at: string | null;
}
export interface PlaybookBlocker { kind: 'index_blocker' | 'site_wide_decline' | 'vitals'; page: string | null; headline: string; detail: string; atStake: number | null }
export interface PlaybookSummary {
  counted: number; low: number; high: number; capped: boolean; siteMonthlyClicks: number; blockers: number; smallSite: boolean;
  curveLabels: string[]; brandTerms: string[]; quickWins: { count: number; low: number; high: number }; kinds: Record<string, number>; computedAt: string;
}
export interface PlaybookResult { id: string; kind: PlaybookKind; page: string; headline: string; doneAt: string; low: number; high: number; status: 'measuring' | 'measured'; readyOn: string; realised: number | null; withinRange: boolean | null }
export interface PlaybookData {
  searchConsoleDays: number; queryRows: number;
  querySync: { checked_at: string; success_at: string | null; error: string | null; truncated: number; period_start: string | null; period_end: string | null; row_count: number } | null;
  inventoryCoverage: number; inspected: number; sitemapPages: number; cruxConfigured: boolean;
}
export interface PlaybookView {
  site: { id: string; name: string; domain: string; googleConnected: boolean };
  computedAt: string | null; summary: PlaybookSummary | null; blockers: PlaybookBlocker[];
  opportunities: PlaybookOpportunity[]; results: PlaybookResult[]; data: PlaybookData; methodology: string;
}
export interface PlaybookSummarySite {
  id: string; name: string; domain: string; computedAt: string | null; summary: PlaybookSummary | null;
  top: Array<{ id: string; kind: PlaybookKind; page: string; headline: string; low: number; high: number; effort: PlaybookEffort; confidence: PlaybookConfidence }>;
}

export type AgentCheckStatus = 'pass' | 'fail' | 'neutral';
export interface AgentCheck {
  id: string; label: string; category: string;
  status: AgentCheckStatus; detail: string; fix?: string;
}
export interface AgentReadinessResult {
  source: 'isitagentready.com' | 'local';
  level: number | null; levelName: string | null;
  score: number; passed: number; total: number;
  checks: AgentCheck[]; scannedAt: string;
}
export interface AgentReadiness {
  current: AgentReadinessResult;
  history: Array<{ day: string; score: number; passed: number; total: number; level: number | null }>;
}

export interface PerfSeriesPoint { date: string; clicks: number; impressions: number; ctr: number; position: number }
export interface PerfQueryRow { query: string; clicks: number; impressions: number; ctr: number; position: number }
export interface PerfPageRow { page: string; clicks: number; impressions: number; ctr: number; position: number }
export interface EnginePerformance {
  available: boolean;
  reason?: string;
  totals: { clicks: number; impressions: number; ctr: number; position: number };
  series: PerfSeriesPoint[];
  queries: PerfQueryRow[];
  pages: PerfPageRow[];
}
export interface PerformanceResponse { days: number; google: EnginePerformance; bing: EnginePerformance }
export type AiPromptCategory = 'discovery' | 'comparison' | 'commercial' | 'brand' | 'support';
export interface AiPrompt {
  id: number; site_id: string | null; prompt: string; category: AiPromptCategory;
  group_name: string; locale: string; device: string; persona: string | null;
  cadence: 'manual' | 'daily' | 'weekly' | 'monthly'; next_run_at: string | null; last_run_at: string | null;
  enabled: number; schema_version: number; created_at: string;
}
export interface AiMigrationPlan {
  prompts: Array<{
    id: number; prompt: string; result_count: number; suggested_category: AiPromptCategory;
    category: AiPromptCategory; group_name: string; locale: string; device: string; cadence: AiPrompt['cadence'];
  }>;
  prompt_count: number; result_count: number;
}
export interface AiMigrationPolicy {
  group_name: string; locale: string; device: string; persona?: string | null;
  cadence: AiPrompt['cadence']; site_id?: string | null; categories: Record<string, AiPromptCategory>;
}
export interface AiResult {
  id: number; prompt_id: number; prompt?: string; site_id?: string | null;
  provider: string; model: string | null; cited: number; domains: string; excerpt: string | null;
  error: string | null; created_at: string;
  parent_id?: number | null; citations?: string | null; user_prompt?: string | null;
  attributions?: string | null; attribution_version?: number;
}
export type CitationAttributionKind = 'owned_site' | 'third_party_profile' | 'marketplace' | 'brand_mention';
export interface CitationAttribution { kind: CitationAttributionKind; entity: string; matched: string; source: string; url?: string; domain?: string }
export interface AiRunResult { provider: string; model: string | null; cited: boolean; domains: string[]; attributions?: CitationAttribution[]; excerpt?: string; error?: string }
export interface AiCitationConfig {
  competitorDomains: string; brandAliases: string;
  identity: { aliases: string[]; ownedDomains: string[]; profiles: Array<{ entity: string; provider: string; domain: string; url: string }> };
}
export interface AiInsights {
  overview: {
    prompts: number; configuredProviders: number; checks: number; cited: number; visibility: number;
    previousVisibility: number | null; change: number | null; sourceDomains: number;
    directCitations: number; thirdPartyCitations: number; mentionOnlyCitations: number;
  };
  providers: Array<{ provider: string; checks: number; cited: number; visibility: number }>;
  trend: Array<{ day: string; checks: number; cited: number; visibility: number }>;
  sources: Array<{ domain: string; citations: number; owned: boolean; competitor: boolean; attributed: boolean;
    attributionKinds: CitationAttributionKind[]; entities: string[]; providers: string[] }>;
  opportunities: Array<{
    promptId: number; prompt: string; category: AiPromptCategory; siteId: string | null;
    citedProviders: string[]; missingProviders: string[];
  }>;
  movements: Array<{
    promptId: number; prompt: string; provider: string; cited: boolean; previousCited: boolean; createdAt: string;
    addedSources: string[]; removedSources: string[]; answerChanged: boolean;
  }>;
}
export interface ProviderModels {
  provider: string; configured: boolean; models: string[];
  selected: string; recommended: string; isOverride: boolean;
}

// ── SSE Log Stream ────────────────────────────────────────────────────────────

export function createLogStream(onMessage: (entry: LogEntry) => void, onAlive?: () => void): () => void {
  let es: EventSource | null = null;
  let closed = false;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;

  function connect() {
    if (closed) return;
    // EventSource can't set headers, so pass the active workspace as a query
    // param — the stream only sends this workspace's logs.
    const ws = getActiveWorkspaceId();
    es = new EventSource(apiUrl(`/api/logs/stream${ws ? `?workspace=${encodeURIComponent(ws)}` : ''}`), { withCredentials: true });
    es.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data) as { type: string } & LogEntry;
        // 'connected' and 'ping' both prove liveness; pings flow every 15s.
        if (data.type === 'connected' || data.type === 'ping') { onAlive?.(); return; }
        if (data.type === 'log') { onAlive?.(); onMessage(data); }
      } catch { /* ignore */ }
    };
    // EventSource retries transient errors itself, but goes permanently CLOSED
    // when the server restarts or the response ends — recreate it ourselves.
    es.onerror = () => {
      if (closed) return;
      if (es?.readyState === EventSource.CLOSED) {
        es.close();
        retryTimer = setTimeout(connect, 3_000);
      }
    };
  }
  connect();

  return () => {
    closed = true;
    if (retryTimer) clearTimeout(retryTimer);
    es?.close();
  };
}
