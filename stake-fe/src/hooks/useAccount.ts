import { useWallet } from '@li-shi-chen/metanode-wallet-sdk';
import { useMemo } from 'react';
import type { Address } from 'viem';

/**
 * 兼容层：模拟 wagmi 的 useAccount hook
 * 以便迁移到新 SDK 时无需修改大量现有代码
 */
export function useAccount() {
  const { address, isConnected, isConnecting, chainId, provider } = useWallet();

  // 确保地址格式正确（只保留一个 0x 前缀）
  const normalizedAddress = useMemo(() => {
    if (!address) return undefined;
    // 如果已经有 0x 前缀，直接使用；否则添加 0x
    const addr = address.startsWith('0x') ? address : `0x${address}`;
    return addr.toLowerCase() as Address;
  }, [address]);

  // 返回与 wagmi useAccount 相同的结构
  return useMemo(() => ({
    address: normalizedAddress,
    isConnected: !!isConnected,
    isConnecting: !!isConnecting,
    chainId: chainId || undefined,
    provider: provider,
  }), [normalizedAddress, isConnected, isConnecting, chainId, provider]);
}
