'use client'
import { motion } from 'framer-motion';
import { useEffect, useState, useMemo } from "react";

import { formatUnits, parseUnits } from "ethers";
import { toast } from "react-toastify";
import { FiArrowUp, FiClock, FiInfo } from 'react-icons/fi';

import { Pid } from "@/utils";
import { cn } from '@/utils/cn';
import { useStakeContractWithEthers } from "@/hooks/useStakeContractWithEthers";
import { useRewardsWithEthers } from "@/hooks/useRewardsWithEthers";

// 定义用户质押数据类型
export type UserStakeData = {
  // 用户已质押的ETH数量
  staked: string;
  // 处于提取冷却期的ETH数量
  withdrawPending: string;
  // 可立即提取的ETH数量
  withdrawable: string;
};

const Withdraw = () => {
  // 使用 ethers.js hooks
  const { 
    unstake, 
    withdraw, 
    isWaiting,
    account,
    isConnected,
    connect,
    checkConnection
  } = useStakeContractWithEthers();
  
  const { 
    rewardsData,
    refresh,
    loading: rewardsLoading
  } = useRewardsWithEthers();
  
  const [amount, setAmount] = useState('');
  const [unstakeLoading, setUnstakeLoading] = useState(false);
  const [withdrawLoading, setWithdrawLoading] = useState(false);
  const [userData, setUserData] = useState<UserStakeData>({
    // 用户质押的ETH数量
    staked: '0',
    // 待提取的ETH数量（处于冷却期）
    withdrawPending: '0',
    // 可立即提取的ETH数量
    withdrawable: '0'
  });

  // 自动检查钱包连接状态
  useEffect(() => {
    checkConnection();
  }, [checkConnection]);

  // 从 rewardsData 中提取用户数据
  useEffect(() => {
    if (rewardsData) {
      setUserData({
        staked: rewardsData.stakedAmount || '0',
        withdrawPending: rewardsData.pendingWithdrawAmount || '0',
        withdrawable: rewardsData.withdrawableAmount || '0'
      });
    }
  }, [rewardsData]);

  const isWithdrawable = useMemo(() => 
    Number(userData.withdrawable) > 0 && isConnected, 
    [userData, isConnected]
  );

  const refreshData = () => {
    refresh();
  };

  const handleUnStake = async () => {
    if (!unstake) return;
    if (!amount || parseFloat(amount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }
    if (parseFloat(amount) > parseFloat(userData.staked)) {
      toast.error('Amount cannot be greater than staked amount');
      return;
    }
    try {
      setUnstakeLoading(true);
      // 使用 ethers.js 的 unstake 方法
      // parseUnits 将用户输入的字符串金额转换为区块链可识别的 BigNumber 格式
      // 第二个参数表示小数位数，ETH 通常使用 18 位小数. 默认18
      await unstake(parseUnits(amount));
      
      toast.success('Unstake successful!');
      setAmount('');
      refreshData();
    } catch (error) {
      console.error('Unstake failed:', error);
      toast.error('Transaction failed. Please try again.');
    } finally {
      setUnstakeLoading(false);
    }
  };

  const handleWithdraw = async () => {
    if (!withdraw) return;
    try {
      setWithdrawLoading(true);
      // 使用 ethers.js 的 withdraw 方法
      await withdraw();
      
      toast.success('Withdraw successful!');
      refreshData();
    } catch (error) {
      console.error('Withdraw failed:', error);
      toast.error('Transaction failed. Please try again.');
    } finally {
      setWithdrawLoading(false);
    }
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (/^\d*(\.\d*)?$/.test(val)) {
      setAmount(val);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center mb-12"
      >
        <h1 className="text-4xl font-bold bg-gradient-to-r from-primary-600 to-primary-400 bg-clip-text text-transparent mb-4">
          Withdraw
        </h1>
        <p className="text-gray-600 text-lg">
          Unstake and withdraw your ETH
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="card"
      >
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <StatCard label="Staked Amount" value={`${parseFloat(userData.staked).toFixed(4)} ETH`} />
          <StatCard label="Available to Withdraw" value={`${parseFloat(userData.withdrawable).toFixed(4)} ETH`} />
          <StatCard label="Pending Withdraw" value={`${parseFloat(userData.withdrawPending).toFixed(4)} ETH`} />
        </div>

        {/* Unstake Section */}
        <div className="space-y-6">
          <h2 className="text-xl font-semibold">Unstake</h2>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">
              Amount to Unstake
            </label>
            <div className="relative">
              <input
                type="number"
                value={amount}
                onChange={handleAmountChange}
                placeholder="0.0"
                className={cn(
                  "input-field pr-12",
                  "focus:ring-primary-500 focus:border-primary-500"
                )}
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">
                ETH
              </span>
            </div>
          </div>

          <div className="pt-4">
            {!isConnected ? (
              <div className="flex justify-center">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={connect}
                  className={cn(
                    "btn-primary w-full flex items-center justify-center space-x-2"
                  )}
                >
                  <FiArrowUp className="w-5 h-5" />
                  <span>Connect Wallet</span>
                </motion.button>
              </div>
            ) : (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleUnStake}
                disabled={unstakeLoading || !amount || isWaiting}
                className={cn(
                  "btn-primary w-full flex items-center justify-center space-x-2",
                  (unstakeLoading || isWaiting) && "opacity-70 cursor-not-allowed"
                )}
              >
                {unstakeLoading || isWaiting ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <FiArrowUp className="w-5 h-5" />
                    <span>Unstake ETH</span>
                  </>
                )}
              </motion.button>
            )}
          </div>
        </div>

        {/* Withdraw Section */}
        <div className="mt-12 space-y-6">
          <h2 className="text-xl font-semibold">Withdraw</h2>

          <div className="bg-primary-50 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-gray-600">Ready to Withdraw</div>
                <div className="text-2xl font-semibold text-primary-600">
                  {parseFloat(userData.withdrawable).toFixed(4)} ETH
                </div>
              </div>
              <div className="flex items-center text-sm text-gray-500">
                <FiClock className="mr-1" />
                <span>20 min cooldown</span>
              </div>
            </div>
          </div>

          <div className="flex items-center text-sm text-gray-500">
            <FiInfo className="mr-1" />
            <span>After unstaking, you need to wait 20 minutes to withdraw.</span>
          </div>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleWithdraw}
            disabled={!isWithdrawable || withdrawLoading || isWaiting}
            className={cn(
              "btn-primary w-full flex items-center justify-center space-x-2",
              (!isWithdrawable || withdrawLoading || isWaiting) && "opacity-70 cursor-not-allowed"
            )}
          >
            {withdrawLoading || isWaiting ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              <>
                <FiArrowUp className="w-5 h-5" />
                <span>Withdraw ETH</span>
              </>
            )}
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
};

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-gray-50 rounded-lg p-4">
      <div className="text-sm text-gray-600 mb-1">{label}</div>
      <div className="text-2xl font-semibold text-primary-600">{value}</div>
    </div>
  );
}

export default Withdraw;
