import { useWallet } from '@li-shi-chen/metanode-wallet-sdk';
import { useMemo } from 'react';
import type { Address } from 'viem';

/**
 * 兼容层：模拟 wagmi 的 useAccount hook
 * 以便迁移到新 SDK 时无需修改大量现有代码
 */
export function useAccount() {
  const { address, isConnected, isConnecting, chainId, provider } = useWallet();

  // 返回与 wagmi useAccount 相同的结构
  return useMemo(() => ({
    address: address ? `0x${address}` as Address : undefined,
    isConnected: !!isConnected,
    isConnecting: !!isConnecting,
    chainId: chainId || undefined,
    provider: provider,
  }), [address, isConnected, isConnecting, chainId, provider]);
}
