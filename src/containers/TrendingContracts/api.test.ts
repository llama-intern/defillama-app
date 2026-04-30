import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { fetchJsonMock } = vi.hoisted(() => ({
	fetchJsonMock: vi.fn()
}))

vi.mock('~/utils/async', () => ({
	fetchJson: fetchJsonMock
}))

import { fetchTrendingContracts } from './api'

describe('fetchTrendingContracts', () => {
	beforeEach(() => {
		fetchJsonMock.mockReset()
	})

	afterEach(() => {
		vi.restoreAllMocks()
	})

	it('returns an empty result set when the upstream response is not an array', async () => {
		fetchJsonMock.mockResolvedValueOnce({ error: 'upstream failure' })

		await expect(fetchTrendingContracts('ethereum', '1d')).resolves.toEqual({ results: [] })
		expect(fetchJsonMock).toHaveBeenCalledTimes(1)
		expect(fetchJsonMock).toHaveBeenCalledWith('https://trending-contracts-api.onrender.com/ethereum_tc/day')
	})

	it('skips malformed rows and keeps valid rows', async () => {
		fetchJsonMock.mockResolvedValueOnce([
			{
				contract: '0xabc',
				active_accounts: 1,
				accounts_percentage_growth: 2,
				txns: 3,
				txns_percentage_growth: 4,
				gas_spend: 5,
				gas_spend_percentage_growth: 6
			},
			{ contract: '', active_accounts: 1 },
			null,
			{ txns: 10 }
		])
		fetchJsonMock.mockRejectedValueOnce(new Error('missing'))
		fetchJsonMock.mockResolvedValueOnce({ name: 'Fallback Name' })

		await expect(fetchTrendingContracts('ethereum', '1d')).resolves.toEqual({
			results: [
				{
					contract: '0xabc',
					active_accounts: 1,
					accounts_percentage_growth: 2,
					txns: 3,
					txns_percentage_growth: 4,
					gas_spend: 5,
					gas_spend_percentage_growth: 6,
					name: 'Fallback Name'
				}
			]
		})
		expect(fetchJsonMock).toHaveBeenNthCalledWith(
			2,
			'https://raw.githubusercontent.com/verynifty/RolodETH/main/data/0xabc'
		)
		expect(fetchJsonMock).toHaveBeenNthCalledWith(3, 'https://api.llama.fi/contractName2/ethereum/0xabc')
	})
})
