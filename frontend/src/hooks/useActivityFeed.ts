import { useQuery } from '@tanstack/react-query';
import { listActivityEvents } from '../api/activity';

export function useActivityFeed(limit = 4, enabled = true) {
  return useQuery({
    queryKey: ['activity-feed', limit],
    queryFn: () => listActivityEvents(limit),
    enabled,
    staleTime: 30_000,
    refetchInterval: 30_000,
  });
}
