import { apiClient } from '../services/apiClient';

export type ActivityEventType = 'completed' | 'submitted' | 'posted' | 'review' | 'payout';

export interface ActivityEvent {
  id: string;
  type: ActivityEventType;
  username: string;
  avatar_url?: string | null;
  detail: string;
  timestamp: string;
}

type RawActivityEvent = Record<string, unknown>;

type ActivityResponse =
  | unknown[]
  | {
      items?: unknown[];
      events?: unknown[];
      activity?: unknown[];
      data?: unknown[];
    };

function isRecord(value: unknown): value is RawActivityEvent {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function getString(source: RawActivityEvent, keys: string[]): string | undefined {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  }
  return undefined;
}

function getNumber(source: RawActivityEvent, keys: string[]): number | undefined {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) {
      return Number(value);
    }
  }
  return undefined;
}

function normalizeType(rawType: string | undefined): ActivityEventType {
  const value = rawType?.toLowerCase() ?? '';
  if (value.includes('payout') || value.includes('escrow_released') || value.includes('paid')) return 'payout';
  if (value.includes('submit') || value.includes('submission') || value.includes('pull_request') || value.includes('pr_')) {
    return 'submitted';
  }
  if (value.includes('review') || value.includes('score')) return 'review';
  if (value.includes('complete') || value.includes('approve') || value.includes('merge')) return 'completed';
  if (value.includes('post') || value.includes('create') || value.includes('open')) return 'posted';
  return 'posted';
}

function normalizeTimestamp(value: string | undefined): string {
  if (!value) return new Date().toISOString();
  const timestamp = new Date(value);
  if (Number.isNaN(timestamp.getTime())) return new Date().toISOString();
  return timestamp.toISOString();
}

function shortenWallet(value: string): string {
  if (value.length <= 12) return value;
  return `${value.slice(0, 4)}...${value.slice(-4)}`;
}

function buildReward(source: RawActivityEvent): string | undefined {
  const amount = getNumber(source, ['amount', 'reward_amount', 'reward', 'payout_amount']);
  if (amount === undefined) return undefined;
  const token = getString(source, ['token', 'reward_token', 'currency']) ?? 'FNDRY';
  return `${new Intl.NumberFormat('en-US').format(amount)} ${token}`;
}

function buildDetail(source: RawActivityEvent, type: ActivityEventType): string {
  const explicit = getString(source, ['detail', 'message', 'description']);
  if (explicit) return explicit;

  const bountyTitle = getString(source, ['bounty_title', 'title', 'issue_title']);
  const bountyId = getString(source, ['bounty_id', 'issue_number', 'issue_id']);
  const bounty = bountyTitle ?? (bountyId ? `Bounty #${bountyId}` : 'a bounty');
  const reward = buildReward(source);
  const score = getNumber(source, ['review_score', 'score']);

  switch (type) {
    case 'payout':
    case 'completed':
      return reward ? `${reward} from ${bounty}` : bounty;
    case 'submitted':
      return `PR to ${bounty}`;
    case 'review':
      return score !== undefined ? `${bounty} - ${score}/10` : bounty;
    case 'posted':
    default:
      return reward ? `${bounty} - ${reward}` : bounty;
  }
}

export function normalizeActivityEvent(value: unknown, index: number): ActivityEvent | null {
  if (!isRecord(value)) return null;

  const type = normalizeType(getString(value, ['type', 'event_type', 'action', 'status']));
  const username =
    getString(value, ['username', 'actor', 'actor_login', 'contributor_username', 'creator_username', 'org_name']) ??
    shortenWallet(getString(value, ['wallet', 'user_wallet', 'wallet_address']) ?? 'SolFoundry');
  const timestamp = normalizeTimestamp(
    getString(value, ['timestamp', 'created_at', 'updated_at', 'block_time', 'indexed_at']),
  );

  return {
    id: getString(value, ['id', 'event_id', 'transaction_signature']) ?? `${timestamp}-${index}`,
    type,
    username,
    avatar_url: getString(value, ['avatar_url', 'avatar', 'contributor_avatar', 'org_avatar_url']) ?? null,
    detail: buildDetail(value, type),
    timestamp,
  };
}

function unwrapActivityResponse(response: ActivityResponse): unknown[] {
  if (Array.isArray(response)) return response;
  return response.items ?? response.events ?? response.activity ?? response.data ?? [];
}

export async function listActivityEvents(limit = 4): Promise<ActivityEvent[]> {
  const response = await apiClient<ActivityResponse>('/api/activity', {
    params: { limit },
    retries: 0,
  });

  return unwrapActivityResponse(response)
    .map(normalizeActivityEvent)
    .filter((event): event is ActivityEvent => event !== null)
    .slice(0, limit);
}
