import { fetchJson } from '~/utils/async'

const valueToFilter = {
	'1d': 'day',
	'7d': 'week',
	'30d': 'month'
} as const

type TrendingContractsTimeframe = keyof typeof valueToFilter

interface TrendingContractApiRow {
	accounts_percentage_growth: number
	active_accounts: number
	contract: string
	gas_spend: number
	gas_spend_percentage_growth: number
	name?: string
	txns: number
	txns_percentage_growth: number
}

export interface TrendingContract extends TrendingContractApiRow {
	name?: string
}

interface ContractNameResponse {
	name?: string
}

export async function fetchTrendingContracts(chain: string, time: string): Promise<{ results: TrendingContract[] }> {
	const timeframe = valueToFilter[(time as TrendingContractsTimeframe) || '1d'] || valueToFilter['1d']
	const response = await fetchJson<unknown>(`https://trending-contracts-api.onrender.com/${chain}_tc/${timeframe}`)
	const contracts = Array.isArray(response) ? response.filter(isTrendingContractApiRow) : []

	return {
		results: await Promise.all(
			contracts.map(async (contract) => {
				const normalizedAddress = contract.contract.toLowerCase()
				const name = contract.name || (await getContractName(chain, normalizedAddress))

				return {
					...contract,
					name
				}
			})
		)
	}
}

async function getContractName(chain: string, contract: string): Promise<string | undefined> {
	try {
		const rolodEth = await fetchJson<ContractNameResponse>(
			`https://raw.githubusercontent.com/verynifty/RolodETH/main/data/${contract}`
		)

		if (typeof rolodEth.name === 'string' && rolodEth.name.length > 0) {
			return rolodEth.name
		}
	} catch {}

	try {
		const contractName = await fetchJson<ContractNameResponse>(
			`https://api.llama.fi/contractName2/${chain}/${contract}`
		)

		if (typeof contractName.name === 'string' && contractName.name.length > 0) {
			return contractName.name
		}
	} catch {}

	return undefined
}

function isTrendingContractApiRow(value: unknown): value is TrendingContractApiRow {
	if (!value || typeof value !== 'object' || Array.isArray(value)) return false

	const candidate = value as Record<string, unknown>

	return typeof candidate.contract === 'string' && candidate.contract.length > 0
}
