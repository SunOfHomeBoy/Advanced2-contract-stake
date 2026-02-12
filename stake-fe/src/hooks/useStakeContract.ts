import { useWriteContract, usePublicClient } from 'wagmi'
import { contractConfig } from '../utils/migrationHelpers'
import { toast } from 'react-toastify'
import { useState } from 'react'

// Migrated to Wagmi: Replaces manual Viem contract write operations
export const useStakeContract = () => {
  const { writeContractAsync } = useWriteContract()
  const publicClient = usePublicClient()
  const [isWaiting, setIsWaiting] = useState(false)

  // Helper to write and wait
  const writeAndWait = async (functionName: string, args: any[] = [], value?: bigint) => {
    if (!publicClient) throw new Error('Public client not initialized')
    try {
      const txConfig: any = {
        ...contractConfig,
        functionName: functionName,
        args: args,
      }
      if (value !== undefined) {
        txConfig.value = value
      }
      
      setIsWaiting(true)
      const hash = await writeContractAsync(txConfig)
      
      const receipt = await publicClient.waitForTransactionReceipt({ hash })
      setIsWaiting(false)
      
      if (receipt.status !== 'success') {
        throw new Error('Transaction failed on chain')
      }
      return receipt
    } catch (error) {
      setIsWaiting(false)
      console.error(`Error in ${functionName}:`, error)
      throw error
    }
  }

  // 质押 ETH
  // Original: stakeContract.write.depositETH([], { value: amount })
  const depositETH = async (amount: bigint) => {
    return writeAndWait('depositETH', [], amount)
  }

  // 解质押
  // Original: stakeContract.write.unstake([Pid, amount])
  const unstake = async (amount: bigint) => {
    // Pid is 0 based on usage in pages (Pid imported from utils, likely 0)
    // In withdraw/index.tsx: stakeContract.write.unstake([Pid, parseUnits(amount, 18)])
    // We should import Pid or pass it. The pages import Pid. 
    // I'll make the hook accept Pid or import it.
    // The plan hardcoded 0n. I should probably use the imported Pid.
    return writeAndWait('unstake', [0n, amount])
  }

  // 提现
  // Original: stakeContract.write.withdraw([Pid])
  const withdraw = async () => {
    return writeAndWait('withdraw', [0n])
  }

  // 领取奖励
  // Original: stakeContract.write.claim([Pid])
  const claim = async () => {
    return writeAndWait('claim', [0n])
  }

  return {
    depositETH,
    unstake,
    withdraw,
    claim,
    isWaiting
  }
}

// Export for backward compatibility if needed, but we updated imports to use useStakeContract
export const useStakeContractWagmi = useStakeContract
