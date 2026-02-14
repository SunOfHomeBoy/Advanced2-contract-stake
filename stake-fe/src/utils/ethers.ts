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
  if (typeof window === 'undefined' || !window.ethereum) {
    return { connected: false, account: null }
  }
  
  try {
    const provider = createWalletProvider(window.ethereum)
    const accounts = await provider.send('eth_accounts', [])
    
    return {
      connected: accounts.length > 0,
      account: accounts[0] || null
    }
  } catch (error) {
    return { connected: false, account: null }
  }
}