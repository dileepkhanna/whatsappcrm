/**
 * usePlan — fetches the current user (get_me) and exposes their active plan
 * feature flags in a convenient shape for gating UI.
 *
 * The plan is stored as a JSON snapshot on the user (user.plan), so all
 * feature flags are read directly from there — no extra endpoint needed.
 */

import { useQuery } from '@tanstack/react-query';
import { client } from '../api/client';

export interface ParsedPlan {
  id?: number;
  title?: string;
  [flag: string]: any;
}

interface UsePlanResult {
  plan: ParsedPlan | null;
  isLoading: boolean;
  /** true if the user has an active, non-expired plan */
  hasPlan: boolean;
  planExpired: boolean;
  /** returns true if the given flag is present and > 0 on the plan */
  hasFeature: (flag: string) => boolean;
  refetch: () => void;
}

function parsePlan(raw: any): ParsedPlan | null {
  if (!raw) return null;
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function usePlan(): UsePlanResult {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['me-plan'],
    queryFn: async () => {
      const res = await client.get('/api/user/get_me?userOnly=true');
      return res.data;
    },
    // Always re-check the plan on navigation so admin permission changes
    // reflect immediately without needing a hard refresh.
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  });

  const user = data?.data;
  const plan = parsePlan(user?.plan);

  // Expiry check (plan_expire is a MySQL datetime string)
  let planExpired = false;
  if (user?.plan_expire) {
    const expire = new Date(user.plan_expire).getTime();
    planExpired = !Number.isNaN(expire) && expire < Date.now();
  }

  const hasPlan = !!plan && !planExpired;

  const hasFeature = (flag: string): boolean => {
    if (!plan) return false;
    if (planExpired) return false;
    return Number(plan[flag]) > 0;
  };

  return { plan, isLoading, hasPlan, planExpired, hasFeature, refetch };
}
