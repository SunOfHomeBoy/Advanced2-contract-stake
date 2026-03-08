import { Contract } from 'ethers'
import { useState, useEffect, useCallback } from 'react'
import { useAccount } from 'wagmi'
import { useEthersProvider } from '../utils/ethersAdapter'
import { stakeAbi } from '../assets/abis/stake'
import { StakeContractAddress } from '../utils/env'
import { Pid } from '../utils'
import { addMetaNodeToMetaMask } from '../utils/metamask'

/**
 * 使用 ethers.js 方式读取奖励数据
 * 基于 Wagmi ethers adapter 实现，与 wagmi版本功能对齐
 */
export const useRewardsWithEthers = () => {
  const { address, isConnected } = useAccount()
  const provider = useEthersProvider()
  
  // 本地状态管理
  const [userData, setUserData] = useState<any>(null)
  const [stakingBalance, setStakingBalance] = useState<bigint>(0n)
  const [poolData, setPoolData] = useState<any>(null)
  const [metaNodeAddress, setMetaNodeAddress] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  // 读取合约数据的通用方法
  const fetchContractData = useCallback(async () => {
    if (!provider || !isConnected || !address) return
    
    setLoading(true)
    setError(null)
    
    try {
      const contract = new Contract(StakeContractAddress, stakeAbi, provider)
      
      // 并行读取所有数据
      const [userResult, balanceResult, poolResult, metaNodeResult] = await Promise.all([
        contract.user(BigInt(Pid), address).catch(() => null),
        contract.stakingBalance(BigInt(Pid), address).catch(() => 0n),
        contract.pool(BigInt(Pid)).catch(() => null),
        contract.MetaNode().catch(() => null)
      ])
      
      setUserData(userResult)
      setStakingBalance(balanceResult as bigint)
      setPoolData(poolResult)
      setMetaNodeAddress(metaNodeResult as string)
    } catch (err: any) {
      console.error('Error fetching contract data:', err)
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [provider, address, isConnected])

  // 初始化和地址变化时自动刷新
  useEffect(() => {
    fetchContractData()
  }, [fetchContractData])

  // 定时刷新（60 秒）
  useEffect(() => {
    if (!isConnected) return
    
    const interval = setInterval(fetchContractData, 60000)
    return () => clearInterval(interval)
  }, [isConnected, fetchContractData])

  // 手动刷新方法
  const refresh = useCallback(() => {
    return fetchContractData()
  }, [fetchContractData])

  // 格式化数据
  const rewardsData = {
    pendingReward: userData ? ((userData as any)[2] as bigint).toString() : '0',
    stakedAmount: stakingBalance ? stakingBalance.toString() : '0',
    lastUpdate: Date.now()
  }

  const poolDataFormatted = {
    poolWeight: poolData ? (poolData[1] as bigint).toString() : '0',
    lastRewardBlock: poolData ? (poolData[2] as bigint).toString() : '0',
    accMetaNodePerShare: poolData ? (poolData[3] as bigint).toString() : '0',
    stTokenAmount: poolData ? (poolData[4] as bigint).toString() : '0',
    minDepositAmount: poolData ? (poolData[5] as bigint).toString() : '0',
    unstakeLockedBlocks: poolData ? (poolData[6] as bigint).toString() : '0',
    stTokenAddress: poolData ? poolData[0] : ''
  }

  // 添加 MetaNode 到钱包
  const addMetaNodeToWallet = useCallback(async () => {
    if (!metaNodeAddress) {
      console.error('MetaNode address not available')
      return false
    }
    
    try {
      return await addMetaNodeToMetaMask(metaNodeAddress)
    } catch (err: any) {
      console.error('Failed to add MetaNode to wallet:', err)
      return false
    }
  }, [metaNodeAddress])

  return {
    rewardsData,
    loading,
    error,
    poolData: poolDataFormatted,
    metaNodeAddress,
    refresh,
    addMetaNodeToWallet,
    canClaim: parseFloat(rewardsData.pendingReward) > 0
  }
}
