import { useQuery } from '@tanstack/react-query'
import { fetchTrendingContracts } from '~/containers/TrendingContracts/api'

export function useTrendingContractsData(chain: string = 'ethereum', timeframe: string = '1d') {
	const activeChain = chain.toLowerCase()

	return useQuery({
		queryKey: ['pro-dashboard', 'trending-contracts', timeframe, activeChain],
		queryFn: () => fetchTrendingContracts(activeChain, timeframe),
		staleTime: 60 * 60 * 1000,
		refetchInterval: 60 * 60 * 1000
	})
}
