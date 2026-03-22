import { BrowserProvider, JsonRpcSigner } from 'ethers'
import { useMemo } from 'react'
import { useWallet } from '@li-shi-chen/metanode-wallet-sdk'

/**
 * Hook: 获取 ethers Provider（只读操作）
 * 适用于不需要签名的场景，如查询余额、读取合约状态等
 */
export function useEthersProvider({ chainId }: { chainId?: number } = {}) {
  const { provider } = useWallet()
  return useMemo(() => provider || undefined, [provider])
}

/**
 * Hook: 获取 ethers Signer（写操作）
 * 适用于需要用户签名的场景，如写入合约、转账等
 */
export function useEthersSigner({ chainId }: { chainId?: number } = {}) {
  const { provider, address, isConnected } = useWallet()
  
  return useMemo(() => {
    if (!provider || !address || !isConnected) {
      return undefined
    }
    // 使用 provider 创建 signer
    return new JsonRpcSigner(provider, address)
  }, [provider, address, isConnected])
}
