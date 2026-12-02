import { useQuery } from '@tanstack/react-query';
import * as storeApi from '../api/storeApi';

export const CARD_QUERY = ['my-card'];

/** The customer's demo card from GET /store/card (one cache for the Bank page and every payment form). */
export default function useMyCard(enabled = true) {
  return useQuery({
    queryKey: CARD_QUERY,
    enabled,
    queryFn: async () => (await storeApi.getCard()).data,
    refetchOnWindowFocus: false,
  });
}
