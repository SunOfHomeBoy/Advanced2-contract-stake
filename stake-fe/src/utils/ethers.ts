import { BrowserProvider, Contract, JsonRpcProvider } from 'ethers'
import { stakeAbi } from '../assets/abis/stake'
import { StakeContractAddress } from './env'

// 创建只读 provider（用于读操作）
export const createReadOnlyProvider = () => {
  // 使用与 wagmi 相同的 RPC endpoint
  return new JsonRpcProvider('https://sepolia.infura.io/v3/d8ed0bd1de8242d998a1405b6932ab33')
}

// 创建钱包 provider（用于写操作）
export const createWalletProvider = (ethereum: any) => {
  return new BrowserProvider(ethereum)
}

// 创建合约实例（只读）
export const createReadOnlyContract = () => {
  const provider = createReadOnlyProvider()
  return new Contract(StakeContractAddress, stakeAbi, provider)
}

// 创建合约实例（可写）
export const createWritableContract = async (signer: any) => {
  return new Contract(StakeContractAddress, stakeAbi, signer)
}

// 获取签名器
export const getSigner = async (provider: BrowserProvider) => {
  return await provider.getSigner()
}

// 连接钱包
export const connectWallet = async () => {
  if (typeof window === 'undefined' || !window.ethereum) {
    throw new Error('MetaMask not installed')
  }
  
  const provider = createWalletProvider(window.ethereum)
  const accounts = await provider.send('eth_requestAccounts', [])
  
  if (accounts.length === 0) {
    throw new Error('No accounts found')
  }
  
  return {
    provider,
    signer: await getSigner(provider),
    account: accounts[0]
  }
}

// 检查钱包连接状态
export const checkWalletConnection = async () => {
  /* 非空校验 */
  if (typeof window === 'undefined' || !window.ethereum) {
    return { connected: false, account: null }
  }

  try {
    const provider = createWalletProvider(window.ethereum)
    // provider 是一个与区块链网络交互的接口
    // 它允许我们查询区块链数据（如账户余额、合约状态等）
    // 以及发送交易到网络
    // 在这里，我们使用 provider 来获取已连接的账户列表
    
    // 首先尝试获取已授权的账户
    const accounts = await provider.send('eth_accounts', [])
    
    // 如果已经有授权账户，直接返回连接状态
    if (accounts.length > 0) {
      return {
        connected: true,
        account: accounts[0]
      }
    }
    
    // 如果没有已授权账户，尝试请求授权
    try {
      // 主动请求账户授权（会触发MetaMask弹窗，但只在首次时弹出）
      const requestedAccounts = await provider.send('eth_requestAccounts', [])

      // 授权成功，返回连接状态
      return { 
        connected: requestedAccounts.length > 0, 
        account: requestedAccounts[0] || null 
      }
    } catch (requestError: any) {
      // 用户拒绝授权或发生错误
      console.log('%c 用户拒绝授权或发生错误:', 'color: green; font-size: 20px;', requestError.message)
      return { connected: false, account: null }
    }
  } catch (error) {
    console.error('%c 检查钱包连接时发生错误:', 'color: green; font-size: 20px;', error)
    return { connected: false, account: null }
  }
}