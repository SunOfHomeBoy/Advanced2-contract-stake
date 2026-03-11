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
  
  // HTTP RPC 场景（如 Infura）使用 JsonRpcProvider
  if (transport.type === 'http' && transport.url) {
    return new JsonRpcProvider(transport.url, network)
  }
  
  // 其他场景（理论上不会走到这里，因为 wagmi 会处理）
  throw new Error(`Unsupported transport type for read-only provider: ${transport.type}`)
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
  
  // Connector client 已经包含了钱包的 provider
  // transport.request 方法可以用来与钱包通信
  // 提取 Provider 请求方法的类型定义，提升代码可读性与复用性
  type EthersProviderRequest = (args: {
    method: string
    params?: any[] | Record<string, any> | undefined
  }) => Promise<any>

  // 创建符合 ethers.js BrowserProvider 要求的 provider 对象
  const provider: { request: EthersProviderRequest } = {
    request: ({ method, params }) => transport.request({ method, params }),
  }
  
  const ethersProvider = new BrowserProvider(provider, network)
  const signer = new JsonRpcSigner(ethersProvider, account.address)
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
