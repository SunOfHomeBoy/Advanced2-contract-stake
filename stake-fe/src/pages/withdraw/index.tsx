'use client'
import { motion } from 'framer-motion';
import { useCallback, useState, useMemo, useEffect } from "react";
import { useAccount } from "@/hooks/useAccount";
import { formatUnits, parseUnits } from "viem";
import { Contract } from 'ethers';
import { ConnectButton } from "@li-shi-chen/metanode-wallet-sdk";
import { toast } from "react-toastify";
import { FiArrowUp, FiClock, FiInfo } from 'react-icons/fi';

import { Pid } from "@/utils";
import { cn } from '@/utils/cn';
import { stakeAbi } from '@/assets/abis/stake';
import { StakeContractAddress } from '@/utils/env';
import { useEthersProvider } from '@/utils/ethersAdapter';
import { useStakeContractEthers } from "@/hooks/useStakeContractEthers";

export type UserStakeData = {
  staked: string;
  withdrawPending: string;
  withdrawable: string;
};

const Withdraw = () => {
  // Using Ethers hooks via Wagmi adapter
  const { unstake, withdraw, isWaiting, getStakingBalance } = useStakeContractEthers();
  const provider = useEthersProvider();
  const { address, isConnected } = useAccount();
  const [amount, setAmount] = useState('');
  const [unstakeLoading, setUnstakeLoading] = useState(false);
  const [withdrawLoading, setWithdrawLoading] = useState(false);
  
  // Local state for staking data (fetched via ethers)
  const [stakingBalance, setStakingBalance] = useState<string>('0')
  const [withdrawAmountData, setWithdrawAmountData] = useState<[bigint, bigint] | null>(null)
  
  // Fetch staking balance using ethers
  const fetchStakingBalance = useCallback(async () => {
    if (!address || !isConnected || !getStakingBalance) return
    try {
      const balance = await getStakingBalance(address)
      setStakingBalance(balance as string)
    } catch (error) {
      console.error('Error fetching staking balance:', error)
    }
  }, [address, isConnected, getStakingBalance])
  
  // Fetch withdraw amount using ethers contract directly
  const fetchWithdrawAmount = useCallback(async () => {
    if (!address || !isConnected || !provider) return
    try {
      const contract = new Contract(StakeContractAddress, stakeAbi, provider)
      const result = await contract.withdrawAmount(BigInt(Pid), address)
      setWithdrawAmountData([result[0] as bigint, result[1] as bigint])
    } catch (error) {
      console.error('Error fetching withdraw amount:', error)
    }
  }, [address, isConnected, provider])
  
  // Initial fetch and refresh on address change
  useEffect(() => {
    fetchStakingBalance()
    fetchWithdrawAmount()
  }, [fetchStakingBalance, fetchWithdrawAmount])

  // Derived state from fetched data
  const userData: UserStakeData = useMemo(() => {
    const staked = stakingBalance // Already formatted by getStakingBalance
    let withdrawPending = '0'
    let withdrawable = '0'

    if (withdrawAmountData) {
      const [requestAmount, pendingWithdrawAmount] = withdrawAmountData
      const ava = Number(formatUnits(pendingWithdrawAmount, 18))
      const total = Number(formatUnits(requestAmount, 18))
      withdrawPending = (total - ava).toFixed(4)
      withdrawable = ava.toString()
    }

    return { staked, withdrawPending, withdrawable }
  }, [stakingBalance, withdrawAmountData])

  const isWithdrawable = useMemo(() => Number(userData.withdrawable) > 0 && isConnected, [userData, isConnected]);

  const refreshData = useCallback(() => {
    fetchStakingBalance()
    fetchWithdrawAmount()
  }, [fetchStakingBalance, fetchWithdrawAmount])

  const handleUnStake = useCallback(async () => {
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
      // Migrated: using unstake from hook
      await unstake(parseUnits(amount, 18));
      
      toast.success('Unstake successful!');
      setAmount('');
      refreshData();
    } catch (error) {
      console.error('Unstake failed:', error);
      toast.error('Transaction failed. Please try again.');
    } finally {
      setUnstakeLoading(false)
    }
  }, [unstake, amount, userData.staked, refreshData])

  const handleWithdraw = useCallback(async () => {
    if (!withdraw) return;
    try {
      setWithdrawLoading(true);
      // Migrated: using withdraw from hook
      await withdraw();
      
      toast.success('Withdraw successful!');
      refreshData();
    } catch (error) {
      console.error('Withdraw failed:', error);
      toast.error('Transaction failed. Please try again.');
    } finally {
      setWithdrawLoading(false)
    }
  }, [withdraw, refreshData])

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
                <ConnectButton />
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
