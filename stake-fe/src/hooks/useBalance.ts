import { useWallet } from '@li-shi-chen/metanode-wallet-sdk';
import { useEffect, useState, useCallback } from 'react';
import { formatEther, type Address } from 'viem';

/**
 * 兼容 wagmi 的 useBalance hook
 * 用于获取账户的 ETH 余额
 */
interface UseBalanceResult {
  data?: {
    value: bigint;
    formatted: string;
    symbol: string;
    decimals: number;
  };
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
}

export function useBalance({ 
  address, 
  query 
}: { 
  address?: Address;
  query?: {
    enabled?: boolean;
    refetchInterval?: number;
    refetchIntervalInBackground?: boolean;
  }
}): UseBalanceResult {
  const { provider, isConnected } = useWallet();
  const [balance, setBalance] = useState<UseBalanceResult['data']>();
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  // 获取余额的方法
  const fetchBalance = useCallback(async () => {
    if (!address || !provider || !isConnected) {
      setBalance(undefined);
      return;
    }

    try {
      setIsLoading(true);
      setIsError(false);

      // 确保地址格式正确（移除重复的 0x 前缀）
      const normalizedAddress = address.startsWith('0x') 
        ? (address.length === 42 ? address : `0x${address.slice(2)}`)
        : `0x${address}`;

      // 使用 ethers provider 获取余额
      const balanceWei = await provider.getBalance(normalizedAddress);
      
      setBalance({
        value: BigInt(balanceWei.toString()),
        formatted: formatEther(balanceWei),
        symbol: 'ETH',
        decimals: 18,
      });
    } catch (error) {
      console.error('Error fetching balance:', error);
      setIsError(true);
      setBalance(undefined);
    } finally {
      setIsLoading(false);
    }
  }, [address, provider, isConnected]);

  // 初始化和地址变化时获取余额
  useEffect(() => {
    if (query?.enabled !== false && isConnected) {
      fetchBalance();
    }
  }, [fetchBalance, isConnected, query?.enabled]);

  // 定时刷新
  useEffect(() => {
    if (query?.enabled === false || !isConnected) return;

    const interval = query?.refetchInterval 
      ? setInterval(fetchBalance, query.refetchInterval)
      : null;

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [fetchBalance, isConnected, query?.refetchInterval]);

  return {
    data: balance,
    isLoading,
    isError,
    refetch: fetchBalance,
  };
}
