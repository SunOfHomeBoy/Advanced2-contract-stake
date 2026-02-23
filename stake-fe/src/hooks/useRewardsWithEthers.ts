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
    // 待领取的奖励数量，单位为ether
    pendingReward: '0',
    // 用户质押的数量，单位为ether
    stakedAmount: '0',
    // 待提取的ETH数量（处于冷却期，还未解锁）
    pendingWithdrawAmount: '0',
    // 可立即提取的ETH数量（已解锁可提取）
    withdrawableAmount: '0',
    // 数据最后更新时间戳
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

      // 分批获取数据以避免API限流
      // 先获取基础用户数据
      const [userData, stakingBalance] = await Promise.all([
        contract.user(BigInt(Pid), account),
        contract.stakingBalance(BigInt(Pid), account)
      ]);
      
      // 等待一小段时间再获取其他数据
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const [poolDataRaw, metaNodeAddr, withdrawInfo] = await Promise.all([
        contract.pool(BigInt(Pid)),
        contract.MetaNode(),
        contract.withdrawAmount(BigInt(Pid), account)
      ]);

      console.log('UserData:', userData)
      // userData 是一个数组，包含用户在质押池中的相关信息：
      // [0]: 用户的质押金额（单位：wei）
      // [1]: 累计奖励（单位：wei）  
      // [2]: 待领取奖励（单位：wei）
      // 示例数据：[20000000000000000n, 30144546047214595203230n, 0n]
      // 表示用户质押了 0.02 ETH，累计奖励约 30144.5 META，待领取奖励为 0
      
      console.log('StakingBalance:', stakingBalance)
      // stakingBalance 表示用户在指定质押池(Pid)中的质押余额，单位为wei
      // 这个值是从智能合约的stakingBalance方法获取的，反映了用户当前质押的代币数量

      /*
       * PoolDataRaw 字段说明：
       * 
       * 0: stTokenAddress - 质押代币合约地址
       *    示例: "0x0000000000000000000000000000000000000000"
       *    说明: 这是质押池接受的代币合约地址，0x0...000表示ETH
       * 
       * 1: poolWeight - 池子权重
       *    示例: 500n
       *    说明: 该质押池在整个系统中的权重比例，影响奖励分配
       * 
       * 2: lastRewardBlock - 上次更新奖励的区块高度
       *    示例: 10320865n
       *    说明: 记录最后一次计算奖励时的区块编号
       * 
       * 3: accMetaNodePerShare - 每份额累计MetaNode奖励
       *    示例: 1544610432698830533396471n
       *    说明: 每个质押份额累计获得的MetaNode代币奖励数量(wei单位)
       * 
       * 4: stTokenAmount - 质押代币总数量
       *    示例: 697870000000000000n
       *    说明: 该池子中所有用户质押的代币总量(wei单位)
       * 
       * 5: minDepositAmount - 最小存款金额
       *    示例: 100n
       *    说明: 用户单次质押的最小代币数量要求(wei单位)
       * 
       * 6: unstakeLockedBlocks - 解质押锁定区块数
       *    示例: 20n
       *    说明: 用户解质押后需要等待的区块数量，期间无法提取资金
       */
      console.log('PoolDataRaw:', poolDataRaw)

      console.log('MetaNodeAddress:', metaNodeAddr)

      // 格式化奖励数据
      setRewardsData({
        pendingReward: formatUnits(userData[2], 18),
        stakedAmount: formatUnits(stakingBalance, 18),
        pendingWithdrawAmount: formatUnits(withdrawInfo[0] - withdrawInfo[1], 18),
        withdrawableAmount: formatUnits(withdrawInfo[1], 18),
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
      // 如果是限流错误，尝试重试
      if (err.code === 'BAD_DATA' && err.message?.includes('Too Many Requests')) {
        setError('请求过于频繁，请稍后再试')
        // 5秒后自动重试
        setTimeout(() => {
          if (isConnected && account) {
            loadData()
          }
        }, 5000)
      } else {
        setError(err.message || '加载数据失败')
      }
    } finally {
      setLoading(false)
    }
  }, [isConnected, account, getReadOnlyContract])

  // 初始化连接状态并在完成后加载数据
  useEffect(() => {
    const initialize = async () => {
      await checkConnection()
      // 连接检查完成后立即加载数据
      if (isConnected && account) {
        loadData()
      }
    }
    initialize()
  }, [checkConnection, loadData, isConnected, account])

  // 定时刷新数据（每60秒）
  useEffect(() => {
    if (!isConnected || !account) return
    
    const interval = setInterval(() => {
      loadData()
    }, 60000)

    return () => clearInterval(interval)
  }, [loadData, isConnected, account])

  // 监听钱包账户变化
  useEffect(() => {
    const handleAccountsChanged = (accounts: string[]) => {
      if (accounts.length > 0) {
        setAccount(accounts[0])
        setIsConnected(true)
        // 账户变化时重新加载数据
        loadData()
      } else {
        setAccount(null)
        setIsConnected(false)
        // 清空数据
        setRewardsData({
          pendingReward: '0',
          stakedAmount: '0',
          pendingWithdrawAmount: '0',
          withdrawableAmount: '0',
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
  }, [loadData])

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