import { stakeAbi } from '../assets/abis/stake'
import { StakeContractAddress } from './env'

// Unified contract config
export const contractConfig = {
  address: StakeContractAddress,
  abi: stakeAbi
} as const
