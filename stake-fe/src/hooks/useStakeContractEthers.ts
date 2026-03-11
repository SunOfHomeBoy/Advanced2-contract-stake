import { Contract } from 'ethers'
import { useMemo } from 'react'
import { useEthersSigner, useEthersProvider } from '../utils/ethersAdapter'
import { stakeAbi } from '../assets/abis/stake'
import { StakeContractAddress } from '../utils/env'
import { formatUnits } from 'viem'

/**
 * 使用 ethers.js 方式操作质押合约
 * 提供与 wagmi版本相同的功能接口
 */
export const useStakeContractEthers = () => {
  const signer = useEthersSigner()
  const provider = useEthersProvider()
  
  // 创建可写合约实例（需要签名）
  const writeContract = useMemo(() => {
    if (!signer) return null
    return new Contract(StakeContractAddress, stakeAbi, signer)
  }, [signer])
  
  // 创建只读合约实例（不需要签名）
  const readContract = useMemo(() => {
    if (!provider) return null
    return new Contract(StakeContractAddress, stakeAbi, provider)
  }, [provider])
  
  // 质押 ETH
  const depositETH = async (amount: bigint) => {
    if (!writeContract) throw new Error('Contract not initialized')
    try {
      const tx = await writeContract.depositETH({
        value: amount
      })
      return await tx.wait()
    } catch (error) {
      console.error('Error in depositETH:', error)
      throw error
    }
  }
  
  // 解质押
  const unstake = async (amount: bigint) => {
    if (!writeContract) throw new Error('Contract not initialized')
    try {
      const tx = await writeContract.unstake(0n, amount)
      return await tx.wait()
    } catch (error) {
      console.error('Error in unstake:', error)
      throw error
    }
  }
  
  // 提现
  const withdraw = async () => {
    if (!writeContract) throw new Error('Contract not initialized')
    try {
      const tx = await writeContract.withdraw(0n)
      return await tx.wait()
    } catch (error) {
      console.error('Error in withdraw:', error)
      throw error
    }
  }
  
  // 领取奖励
  const claim = async () => {
    if (!writeContract) throw new Error('Contract not initialized')
    try {
      const tx = await writeContract.claim(0n)
      return await tx.wait()
    } catch (error) {
      console.error('Error in claim:', error)
      throw error
    }
  }
  
  // 读取用户数据（只读，已进行单位转换）
  const getUserData = async (address: string) => {
    if (!readContract) throw new Error('Contract not initialized')
    try {
      const userData = await readContract.user(BigInt(0), address)
      return {
        stAmount: formatUnits(userData[0], 18),
        finishedMetaNode: formatUnits(userData[1], 18),
        pendingMetaNode: formatUnits(userData[2], 18)
      }
    } catch (error) {
      console.error('Error in getUserData:', error)
      throw error
    }
  }
  
  // 读取质押余额（只读，已进行单位转换）
  const getStakingBalance = async (address: string) => {
    if (!readContract) throw new Error('Contract not initialized')
    try {
      const balance = await readContract.stakingBalance(BigInt(0), address)
      return formatUnits(balance, 18)
    } catch (error) {
      console.error('Error in getStakingBalance:', error)
      throw error
    }
  }
  
  return {
    depositETH,
    unstake,
    withdraw,
    claim,
    getUserData,
    getStakingBalance,
    isWaiting: false // ethers 版本需要自己管理 loading 状态
  }
}