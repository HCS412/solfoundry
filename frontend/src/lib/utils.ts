export const LANG_COLORS: Record<string, string> = {
  TypeScript: '#3178C6',
  JavaScript: '#F7DF1E',
  Rust: '#DEA584',
  Python: '#3572A5',
  Go: '#00ADD8',
  Solidity: '#AA6746',
  React: '#61DAFB',
  'Next.js': '#FFFFFF',
  Solana: '#14F195',
};

export function timeAgo(value: string | number | Date | null | undefined): string {
  if (!value) return 'just now';

  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return 'just now';

  const seconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (seconds < 60) return 'just now';

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;

  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;

  const years = Math.floor(months / 12);
  return `${years}y ago`;
}

export function timeLeft(value: string | number | Date | null | undefined): string {
  if (!value) return 'No deadline';

  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return 'No deadline';

  const seconds = Math.floor((timestamp - Date.now()) / 1000);
  if (seconds <= 0) return 'Expired';

  const days = Math.floor(seconds / 86_400);
  if (days > 0) return `${days}d left`;

  const hours = Math.floor(seconds / 3_600);
  if (hours > 0) return `${hours}h left`;

  const minutes = Math.floor(seconds / 60);
  return `${Math.max(1, minutes)}m left`;
}

export function formatCurrency(amount: number | null | undefined, token = 'USDC'): string {
  const value = Number(amount ?? 0);
  const formatter = new Intl.NumberFormat('en-US', {
    notation: Math.abs(value) >= 10_000 ? 'compact' : 'standard',
    maximumFractionDigits: value >= 1_000 ? 1 : 2,
  });

  if (token === 'USDC') return `$${formatter.format(value)}`;
  return `${formatter.format(value)} ${token}`;
}
