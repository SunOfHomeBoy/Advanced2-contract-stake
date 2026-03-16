import { useCallback } from 'react'
import { formatUnits } from 'viem'
import { useReadContract } from 'wagmi'
import { contractConfig } from '../utils/migrationHelpers'
import { Pid } from '../utils'
import { addMetaNodeToMetaMask } from '../utils/metamask'
import { useAccount } from './useAccount'

// Migrated to Wagmi: Replaces manual useRewards hook
export const useRewards = () => {
  const { address, isConnected } = useAccount()

  // 读取用户奖励数据
  // Original: stakeContract.read.user([Pid, address])
  const {
    data: userDataRaw,
    isLoading: userLoading,
    isError: userError,
    refetch: refetchUser
  } = useReadContract({
    ...contractConfig,
    functionName: 'user',
    args: [BigInt(Pid), address!],
    query: {
      enabled: isConnected && !!address,
      refetchInterval: 60000 // 60秒自动刷新
    }
  })

  // 读取质押余额
  // Original: stakeContract.read.stakingBalance([Pid, address])
  const {
    data: stakingBalanceRaw,
    isLoading: balanceLoading,
    refetch: refetchBalance
  } = useReadContract({
    ...contractConfig,
    functionName: 'stakingBalance',
    args: [BigInt(Pid), address!],
    query: {
      enabled: isConnected && !!address,
    }
  })

  // 读取池子数据
  // Original: stakeContract.read.pool([Pid])
  const {
    data: poolDataRaw,
    refetch: refetchPool
  } = useReadContract({
    ...contractConfig,
    functionName: 'pool',
    args: [BigInt(Pid)],
    query: {
      enabled: isConnected,
    }
  })

  // 读取 MetaNode 地址
  // Original: stakeContract.read.MetaNode()
  const {
    data: metaNodeAddress
  } = useReadContract({
    ...contractConfig,
    functionName: 'MetaNode',
    query: {
      enabled: isConnected,
      staleTime: Infinity // Address unlikely to change
    }
  })

  // 统一刷新方法
  const refreshAll = useCallback(() => {
    refetchUser()
    refetchBalance()
    refetchPool()
  }, [refetchUser, refetchBalance, refetchPool])

  // Format Data
  const rewardsData = {
    pendingReward: userDataRaw ? formatUnits((userDataRaw as any)[2], 18) : '0',
    stakedAmount: stakingBalanceRaw ? formatUnits(stakingBalanceRaw as bigint, 18) : '0',
    lastUpdate: Date.now()
  }

  const poolData = {
    poolWeight: poolDataRaw ? formatUnits((poolDataRaw as any)[1], 18) : '0',
    lastRewardBlock: poolDataRaw ? formatUnits((poolDataRaw as any)[2], 18) : '0',
    accMetaNodePerShare: poolDataRaw ? formatUnits((poolDataRaw as any)[3], 18) : '0',
    stTokenAmount: poolDataRaw ? formatUnits((poolDataRaw as any)[4], 18) : '0',
    minDepositAmount: poolDataRaw ? formatUnits((poolDataRaw as any)[5], 18) : '0',
    unstakeLockedBlocks: poolDataRaw ? formatUnits((poolDataRaw as any)[6], 18) : '0',
    stTokenAddress: poolDataRaw ? (poolDataRaw as any)[0] : ''
  }

  // Add MetaNode to Wallet
  const addMetaNodeToWallet = useCallback(async () => {
    if (!metaNodeAddress) {
      console.error('MetaNode地址未获取到')
      return false
    }
    try {
      return await addMetaNodeToMetaMask(metaNodeAddress as string)
    } catch (error) {
      console.error('添加MetaNode到钱包失败:', error)
      return false
    }
  }, [metaNodeAddress])

  return {
    rewardsData,
    loading: userLoading || balanceLoading,
    poolData,
    metaNodeAddress: metaNodeAddress as string,
    refresh: refreshAll,
    addMetaNodeToWallet,
    canClaim: parseFloat(rewardsData.pendingReward) > 0
  }
}

// Export for backward compatibility if needed
export const useRewardsWagmi = useRewards
