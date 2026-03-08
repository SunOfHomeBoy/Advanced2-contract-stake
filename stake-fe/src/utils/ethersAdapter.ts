import { BrowserProvider, FallbackProvider, JsonRpcProvider, JsonRpcSigner } from 'ethers'
import { useMemo } from 'react'
import type { Account, Chain, Client, Transport } from 'viem'
import { type Config, useClient, useConnectorClient } from 'wagmi'

/**
 * 将 viem Client 转换为 ethers.js Provider
 * 用于读取合约数据（只读操作）
 */
export function clientToProvider(client: Client<Transport, Chain>) {
  const { chain, transport } = client
  const network = {
    chainId: chain.id,
    name: chain.name,
    ensAddress: chain.contracts?.ensRegistry?.address,
  }
  
  if (transport.type === 'fallback') {
    // 使用 JsonRpcProvider 创建多个 provider 实例
    const providers = (transport.transports as ReturnType<Transport>[]).map(
      ({ value }) => new JsonRpcProvider(value?.url, network),
    )
    // 单个 provider 直接返回，多个则使用 FallbackProvider
    if (providers.length === 1) return providers[0]
    return new FallbackProvider(providers)
  }
  
  // 非 fallback 场景使用 BrowserProvider
  return new BrowserProvider(transport.url, network)
}

/**
 * Hook: 获取 ethers Provider（只读操作）
 * 适用于不需要签名的场景，如查询余额、读取合约状态等
 */
export function useEthersProvider({ chainId }: { chainId?: number } = {}) {
  const client = useClient<Config>({ chainId })
  return useMemo(() => (client ? clientToProvider(client) : undefined), [client])
}

/**
 * 将 viem Wallet Client 转换为 ethers.js Signer
 * 用于需要签名的写操作，如交易、签名等
 */
export function clientToSigner(client: Client<Transport, Chain, Account>) {
  const { account, chain, transport } = client
  const network = {
    chainId: chain.id,
    name: chain.name,
    ensAddress: chain.contracts?.ensRegistry?.address,
  }
  const provider = new BrowserProvider(transport, network)
  const signer = new JsonRpcSigner(provider, account.address)
  return signer
}

/**
 * Hook: 获取 ethers Signer（写操作）
 * 适用于需要用户签名的场景，如写入合约、转账等
 */
export function useEthersSigner({ chainId }: { chainId?: number } = {}) {
  const { data: client } = useConnectorClient<Config>({ chainId })
  return useMemo(() => (client ? clientToSigner(client) : undefined), [client])
}
