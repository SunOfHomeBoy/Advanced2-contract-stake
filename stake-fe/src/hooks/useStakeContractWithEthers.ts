import { useState } from 'react'
import { toast } from 'react-toastify'
import { 
  // 创建可写的合约实例，用于执行写操作（如质押、解质押等）
  createWritableContract, 
  // 连接钱包，获取 provider、signer 和账户信息
  connectWallet, 
  // 检查当前钱包连接状态，返回连接状态和账户信息
  checkWalletConnection,
  // 创建钱包提供商实例，用于与区块链网络交互
  createWalletProvider,
  // 获取签名器（signer），用于签署交易
  getSigner
} from '../utils/ethers'
import { Pid } from '../utils'

// 使用 ethers.js 实现的质押合约 Hook
export const useStakeContractWithEthers = () => {
  const [isWaiting, setIsWaiting] = useState(false)
  const [account, setAccount] = useState<string | null>(null)
  const [isConnected, setIsConnected] = useState(false)

  // 检查钱包连接状态
  const checkConnection = async () => {
    try {
      const connection = await checkWalletConnection()
      /* account 是当前连接的钱包账户 */
      setAccount(connection.account)
      setIsConnected(connection.connected)
      return connection
    } catch (error) {
      console.error('检查钱包连接失败:', error)
      return { connected: false, account: null }
    }
  }

  // 连接钱包
  const connect = async () => {
    try {
      const { provider, signer, account: connectedAccount } = await connectWallet()
      setAccount(connectedAccount)
      setIsConnected(true)
      return { provider, signer, account: connectedAccount }
    } catch (error: any) {
      console.error('连接钱包失败:', error)
      toast.error(error.message || '连接钱包失败')
      throw error
    }
  }

  // 执行写操作并等待确认
  const executeWriteAndWait = async (
    functionName: string, 
    args: any[] = [], 
    value?: bigint
  ) => {
    try {
      // 先检查钱包连接
      const connection = await checkConnection()
      if (!connection.connected) {
        const walletResult = await connect()
        if (!walletResult.signer) {
          throw new Error('无法获取签名器')
        }
      }

      setIsWaiting(true)
      
      // 获取签名器
      if (typeof window === 'undefined' || !window.ethereum) {
        throw new Error('MetaMask 未安装')
      }
      
      const provider = createWalletProvider(window.ethereum)
      const signer = await getSigner(provider)
      
      if (!signer || !account) {
        throw new Error('钱包未连接')
      }

      // 创建可写的合约实例
      const writableContract = await createWritableContract(signer)
      
      // 准备交易参数
      const txOptions: any = {}
      if (value !== undefined) {
        txOptions.value = value
      }

      // 发送交易
      const tx = await writableContract[functionName](...args, txOptions)
      
      // 等待交易确认
      const receipt = await tx.wait()
      
      setIsWaiting(false)
      
      if (receipt?.status !== 1) {
        throw new Error('交易在链上失败')
      }
      
      toast.success(`${functionName} 操作成功！`)
      return receipt
    } catch (error: any) {
      setIsWaiting(false)
      console.error(`执行 ${functionName} 失败:`, error)
      
      // 更友好的错误提示
      let errorMessage = '操作失败'
      if (error.message?.includes('user rejected')) {
        errorMessage = '用户拒绝了交易'
      } else if (error.message?.includes('insufficient funds')) {
        errorMessage = '余额不足'
      } else if (error.message) {
        errorMessage = error.message
      }
      
      toast.error(errorMessage)
      throw error
    }
  }

  // 质押 ETH
  const depositETH = async (amount: bigint) => {
    return executeWriteAndWait('depositETH', [], amount)
  }

  // 解质押
  const unstake = async (amount: bigint) => {
    return executeWriteAndWait('unstake', [BigInt(Pid), amount])
  }

  // 提现
  const withdraw = async () => {
    return executeWriteAndWait('withdraw', [BigInt(Pid)])
  }

  // 领取奖励
  const claim = async () => {
    return executeWriteAndWait('claim', [BigInt(Pid)])
  }

  return {
    // 状态
    isWaiting,
    account,
    isConnected,
    
    // 方法
    connect,
    checkConnection,
    depositETH,
    unstake,
    withdraw,
    claim
  }
}