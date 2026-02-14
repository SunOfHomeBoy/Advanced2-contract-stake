import { useState, useEffect, useCallback } from 'react'
import { formatUnits } from 'ethers'
import { 
  createReadOnlyContract, 
  createWalletProvider, 
  checkWalletConnection 
} from '../utils/ethers'
import { Pid } from '../utils'
import { addMetaNodeToMetaMask } from '../utils/metamask'

// 使用 ethers.js 实现的奖励数据 Hook
export const useRewardsWithEthers = () => {
  const [account, setAccount] = useState<string | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [rewardsData, setRewardsData] = useState({
    pendingReward: '0',
    stakedAmount: '0',
    lastUpdate: Date.now()
  })
  const [poolData, setPoolData] = useState({
    poolWeight: '0',
    lastRewardBlock: '0',
    accMetaNodePerShare: '0',
    stTokenAmount: '0',
    minDepositAmount: '0',
    unstakeLockedBlocks: '0',
    stTokenAddress: ''
  })
  const [metaNodeAddress, setMetaNodeAddress] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // 检查钱包连接状态
  const checkConnection = useCallback(async () => {
    try {
      const connection = await checkWalletConnection()
      setAccount(connection.account)
      setIsConnected(connection.connected)
      return connection
    } catch (error) {
      console.error('检查钱包连接失败:', error)
      return { connected: false, account: null }
    }
  }, [])

  // 获取只读合约实例
  const getReadOnlyContract = useCallback(() => {
    return createReadOnlyContract()
  }, [])

  // 加载所有数据
  const loadData = useCallback(async () => {
    if (!isConnected || !account) return

    setLoading(true)
    setError(null)
    
    try {
      const contract = getReadOnlyContract()
      
      // 并行获取所有需要的数据
      const [userData, stakingBalance, poolDataRaw, metaNodeAddr] = await Promise.all([
        contract.user(BigInt(Pid), account),
        contract.stakingBalance(BigInt(Pid), account),
        contract.pool(BigInt(Pid)),
        contract.MetaNode()
      ])

      // 格式化奖励数据
      setRewardsData({
        pendingReward: formatUnits(userData[2], 18),
        stakedAmount: formatUnits(stakingBalance, 18),
        lastUpdate: Date.now()
      })

      // 格式化池子数据
      setPoolData({
        poolWeight: formatUnits(poolDataRaw[1], 18),
        lastRewardBlock: formatUnits(poolDataRaw[2], 18),
        accMetaNodePerShare: formatUnits(poolDataRaw[3], 18),
        stTokenAmount: formatUnits(poolDataRaw[4], 18),
        minDepositAmount: formatUnits(poolDataRaw[5], 18),
        unstakeLockedBlocks: formatUnits(poolDataRaw[6], 18),
        stTokenAddress: poolDataRaw[0]
      })

      setMetaNodeAddress(metaNodeAddr)
    } catch (err: any) {
      console.error('加载数据失败:', err)
      setError(err.message || '加载数据失败')
    } finally {
      setLoading(false)
    }
  }, [isConnected, account, getReadOnlyContract])

  // 自动刷新数据
  useEffect(() => {
    loadData()
    
    // 设置定时刷新（每60秒）
    const interval = setInterval(() => {
      if (isConnected && account) {
        loadData()
      }
    }, 60000)

    return () => clearInterval(interval)
  }, [loadData, isConnected, account])

  // 监听钱包账户变化
  useEffect(() => {
    const handleAccountsChanged = (accounts: string[]) => {
      if (accounts.length > 0) {
        setAccount(accounts[0])
        setIsConnected(true)
      } else {
        setAccount(null)
        setIsConnected(false)
        // 清空数据
        setRewardsData({
          pendingReward: '0',
          stakedAmount: '0',
          lastUpdate: Date.now()
        })
      }
    }

    if (typeof window !== 'undefined' && window.ethereum) {
      window.ethereum.on('accountsChanged', handleAccountsChanged)
    }

    return () => {
      if (typeof window !== 'undefined' && window.ethereum) {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged)
      }
    }
  }, [])

  // 手动刷新所有数据
  const refreshAll = useCallback(() => {
    loadData()
  }, [loadData])

  // 添加 MetaNode 到钱包
  const addMetaNodeToWallet = useCallback(async () => {
    if (!metaNodeAddress) {
      console.error('MetaNode地址未获取到')
      return false
    }
    try {
      return await addMetaNodeToMetaMask(metaNodeAddress)
    } catch (error) {
      console.error('添加MetaNode到钱包失败:', error)
      return false
    }
  }, [metaNodeAddress])

  // 判断是否可以领取奖励
  const canClaim = parseFloat(rewardsData.pendingReward) > 0

  return {
    // 数据
    rewardsData,
    poolData,
    metaNodeAddress,
    loading,
    error,
    
    // 状态
    isConnected,
    account,
    
    // 方法
    refresh: refreshAll,
    addMetaNodeToWallet,
    canClaim,
    checkConnection
  }
}