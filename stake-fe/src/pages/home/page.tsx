'use client'
import { motion } from 'framer-motion';
import { useState, useEffect } from "react";
import { parseUnits, formatUnits } from "ethers";
import { toast } from "react-toastify";
import { FiArrowDown, FiInfo, FiZap, FiTrendingUp, FiGift } from 'react-icons/fi';

import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useRewardsWithEthers } from "@/hooks/useRewardsWithEthers";
import { useStakeContractWithEthers } from "@/hooks/useStakeContractWithEthers";

const Home = () => {
  // 使用 ethers.js hooks
  const { 
    depositETH, 
    claim, 
    isWaiting,
    account,
    isConnected,
    connect,
    checkConnection
  } = useStakeContractWithEthers();
  
  const { 
    rewardsData, // 奖励数据，包含待领取奖励等信息
    poolData, // 质押池数据，包含总质押量、用户质押量等信息
    canClaim, // 是否可以领取奖励
    refresh,
    loading: rewardsLoading
  } = useRewardsWithEthers();
  
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [claimLoading, setClaimLoading] = useState(false);
  const [balance, setBalance] = useState<string>('0');
  
  // 自动检查钱包连接状态
  useEffect(() => {
    checkConnection();
  }, [checkConnection]);
  
  // 获取账户余额
  useEffect(() => {
    const fetchBalance = async () => {
      if (isConnected && account && typeof window !== 'undefined' && window.ethereum) {
        try {
          // 使用 ethers.js BrowserProvider 正确方式获取余额
          const { BrowserProvider } = await import('ethers');
          const provider = new BrowserProvider(window.ethereum);
          const balanceWei = await provider.getBalance(account);
          setBalance(formatUnits(balanceWei, 18));
        } catch (error) {
          console.error('获取余额失败:', error);
        }
      }
    };
    
    fetchBalance();
    
    // 定期更新余额
    const interval = setInterval(fetchBalance, 30000);
    return () => clearInterval(interval);
  }, [isConnected, account]);

  const handleStake = async () => {
    if (!depositETH) return;
    if (!amount || parseFloat(amount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (parseFloat(amount) > parseFloat(balance)) {
      toast.error('Amount cannot be greater than current balance');
      return;
    }

    try {
      setLoading(true);
      // 使用 ethers.js 的 depositETH 方法
      await depositETH(parseUnits(amount));
      
      toast.success('Stake successful!');
      setAmount('');
      refresh(); // 刷新奖励数据
      
      // 更新余额
      if (account && typeof window !== 'undefined' && window.ethereum) {
        const { BrowserProvider } = await import('ethers');
        const provider = new BrowserProvider(window.ethereum);
        const balanceWei = await provider.getBalance(account);

        setBalance(formatUnits(balanceWei, 18));
      }
    } catch (error) {
      console.error('Stake failed:', error);
      toast.error('Transaction failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleClaim = async () => {
    if (!claim) return;
    
    try {
      setClaimLoading(true);
      // 使用 ethers.js 的 claim 方法
      await claim();
      toast.success('Claim successful!');
      refresh(); // 刷新奖励数据
    } catch (error) {
      console.error('Claim failed:', error);
      toast.error('Transaction failed. Please try again.');
    } finally {
      setClaimLoading(false);
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center mb-6"
      >
        <div className="inline-block mb-2">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            className="w-24 h-24 rounded-full border-2 border-primary-500/20 flex items-center justify-center shadow-xl"
            style={{ boxShadow: '0 0 60px 0 rgba(14,165,233,0.15)' }}
          >
            <FiZap className="w-12 h-12 text-primary-500" />
          </motion.div>
        </div>
        <h1 className="text-4xl font-bold bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent mb-2">
          MetaNode Stake
        </h1>
        <p className="text-gray-400 text-xl">
          Stake ETH to earn tokens
        </p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-6xl mx-auto">
        {/* Stake Card */}
        <Card className="min-h-[420px] p-4 sm:p-8 md:p-12 bg-gradient-to-br from-gray-800/80 to-gray-900/80 shadow-2xl border-primary-500/20 border-[1.5px] rounded-2xl sm:rounded-3xl">
          <div className="space-y-8 sm:space-y-12">
            {/* Staked Amount Display */}
            <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-8 p-4 sm:p-8 bg-gray-800/70 rounded-xl sm:rounded-2xl border border-gray-700/50 group-hover:border-primary-500/50 transition-colors duration-300 shadow-lg">
              <div className="flex-shrink-0 flex items-center justify-center w-14 h-14 sm:w-20 sm:h-20 bg-primary-500/10 rounded-full">
                <FiTrendingUp className="w-8 h-8 sm:w-10 sm:h-10 text-primary-400" />
              </div>
              <div className="flex flex-col justify-center flex-1 min-w-0 items-center sm:items-start">
                <span className="text-gray-400 text-base sm:text-lg mb-1">Staked Amount</span>
                <span className="text-3xl sm:text-5xl font-bold bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent leading-tight break-all">
                  {parseFloat(poolData.stTokenAmount || '0').toFixed(4)} ETH
                </span>
              </div>
            </div>

            {/* Input Field */}
            <div className="space-y-4 sm:space-y-6">
              <Input
                label="Amount to Stake"
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.0"
                rightElement={<span className="text-gray-500">ETH</span>}
                helperText={`Available: ${parseFloat(balance).toFixed(4)} ETH`}
                className="text-lg sm:text-xl py-3 sm:py-5"
              />
            </div>

            {/* Stake Button */}
            <div className="pt-4 sm:pt-8">
              {!isConnected ? (
                <div className="flex justify-center">
                  <Button
                    onClick={connect}
                    fullWidth
                    className="py-3 sm:py-5 text-lg sm:text-xl"
                  >
                    <FiArrowDown className="w-6 h-6 sm:w-7 sm:h-7" />
                    <span>Connect Wallet</span>
                  </Button>
                </div>
              ) : (
                <Button
                  onClick={handleStake}
                  disabled={loading || !amount || isWaiting}
                  loading={loading || isWaiting}
                  fullWidth
                  className="py-3 sm:py-5 text-lg sm:text-xl"
                >
                  <FiArrowDown className="w-6 h-6 sm:w-7 sm:h-7" />
                  <span>{isWaiting ? 'Confirming...' : 'Stake ETH'}</span>
                </Button>
              )}
            </div>
          </div>
        </Card>

        {/* Claim Card */}
        <Card className="min-h-[420px] p-4 sm:p-8 md:p-12 bg-gradient-to-br from-gray-800/80 to-gray-900/80 shadow-2xl border-primary-500/20 border-[1.5px] rounded-2xl sm:rounded-3xl">
          <div className="space-y-8 sm:space-y-12">
            {/* Pending Reward Display */}
            <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-8 p-4 sm:p-8 bg-gray-800/70 rounded-xl sm:rounded-2xl border border-gray-700/50 group-hover:border-primary-500/50 transition-colors duration-300 shadow-lg">
              <div className="flex-shrink-0 flex items-center justify-center w-14 h-14 sm:w-20 sm:h-20 bg-green-500/10 rounded-full">
                <FiGift className="w-8 h-8 sm:w-10 sm:h-10 text-green-400" />
              </div>
              <div className="flex flex-col justify-center flex-1 min-w-0 items-center sm:items-start">
                <span className="text-gray-400 text-base sm:text-lg mb-1">Pending Rewards</span>
                <span className="text-3xl sm:text-5xl font-bold bg-gradient-to-r from-green-400 to-green-600 bg-clip-text text-transparent leading-tight break-all">
                  {parseFloat(rewardsData.pendingReward).toFixed(4)} MetaNode
                </span>
              </div>
            </div>

            {/* Info Section */}
            <div className="space-y-4 sm:space-y-6">
              <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4 sm:p-6">
                <div className="flex items-start space-x-3">
                  <FiInfo className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" />
                  <div className="text-sm text-blue-300">
                    <p className="font-medium mb-1">How rewards work:</p>
                    <ul className="space-y-1 text-xs">
                      <li>• Rewards accumulate based on your staked amount and time</li>
                      <li>• You can claim rewards anytime</li>
                      <li>• Rewards are paid in MetaNode tokens</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            {/* Claim Button */}
            <div className="pt-4 sm:pt-8">
              {!isConnected ? (
                <div className="flex justify-center">
                  <Button
                    onClick={connect}
                    fullWidth
                    className="py-3 sm:py-5 text-lg sm:text-xl bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700"
                  >
                    <FiGift className="w-6 h-6 sm:w-7 sm:h-7" />
                    <span>Connect Wallet</span>
                  </Button>
                </div>
              ) : (
                <Button
                  onClick={handleClaim}
                  disabled={claimLoading || !canClaim || isWaiting}
                  loading={claimLoading || isWaiting}
                  fullWidth
                  className="py-3 sm:py-5 text-lg sm:text-xl bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700"
                >
                  <FiGift className="w-6 h-6 sm:w-7 sm:h-7" />
                  <span>{isWaiting ? 'Confirming...' : 'Claim Rewards'}</span>
                </Button>
              )}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Home;
