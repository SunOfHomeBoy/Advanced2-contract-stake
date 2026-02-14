import { useState, useEffect } from 'react'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { useStakeContractWithEthers } from '../hooks/useStakeContractWithEthers'
import { useRewardsWithEthers } from '../hooks/useRewardsWithEthers'
import { parseEther } from 'ethers'

export default function EthersTestPage() {
  const [testAmount, setTestAmount] = useState('0.01')
  const [logs, setLogs] = useState<string[]>([])
  
  const {
    isWaiting,
    account,
    isConnected,
    connect,
    checkConnection,
    depositETH,
    claim
  } = useStakeContractWithEthers()
  
  const {
    rewardsData,
    poolData,
    loading,
    refresh,
    canClaim
  } = useRewardsWithEthers()

  // 自动检查连接状态
  useEffect(() => {
    checkConnection()
  }, [checkConnection])

  const addLog = (message: string) => {
    setLogs(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`])
  }

  const handleConnect = async () => {
    try {
      addLog('正在连接钱包...')
      await connect()
      addLog('钱包连接成功')
    } catch (error) {
      addLog('钱包连接失败')
    }
  }

  const handleDeposit = async () => {
    try {
      addLog(`开始质押 ${testAmount} ETH...`)
      const amount = parseEther(testAmount)
      await depositETH(amount)
      addLog('质押成功')
      refresh()
    } catch (error) {
      addLog('质押失败')
    }
  }

  const handleClaim = async () => {
    try {
      addLog('开始领取奖励...')
      await claim()
      addLog('领取奖励成功')
      refresh()
    } catch (error) {
      addLog('领取奖励失败')
    }
  }

  const handleRefresh = () => {
    addLog('刷新数据...')
    refresh()
    addLog('数据刷新完成')
  }

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold text-center mb-8">Ethers.js 测试页面</h1>
        
        {/* 连接状态 */}
        <Card>
          <h2 className="text-xl font-semibold mb-4">钱包连接</h2>
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <span className="font-medium">连接状态:</span>
              <span className={isConnected ? 'text-green-600' : 'text-red-600'}>
                {isConnected ? '已连接' : '未连接'}
              </span>
            </div>
            {account && (
              <div className="flex items-center gap-4">
                <span className="font-medium">账户地址:</span>
                <span className="font-mono text-sm bg-gray-100 px-2 py-1 rounded">
                  {account.substring(0, 6)}...{account.substring(account.length - 4)}
                </span>
              </div>
            )}
            <Button onClick={handleConnect} disabled={isConnected}>
              {isConnected ? '已连接' : '连接钱包'}
            </Button>
          </div>
        </Card>

        {/* 奖励信息 */}
        <Card>
          <h2 className="text-xl font-semibold mb-4">奖励信息</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <span className="font-medium">待领取奖励:</span>
              <span className="ml-2">{rewardsData.pendingReward} METANODE</span>
            </div>
            <div>
              <span className="font-medium">质押数量:</span>
              <span className="ml-2">{rewardsData.stakedAmount} ETH</span>
            </div>
            <div>
              <span className="font-medium">最小质押量:</span>
              <span className="ml-2">{poolData.minDepositAmount} ETH</span>
            </div>
            <div>
              <span className="font-medium">解锁区块数:</span>
              <span className="ml-2">{poolData.unstakeLockedBlocks}</span>
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <Button onClick={handleRefresh} disabled={loading}>
              {loading ? '加载中...' : '刷新数据'}
            </Button>
            <Button 
              onClick={handleClaim} 
              disabled={!canClaim || isWaiting}
              variant="secondary"
            >
              {isWaiting ? '处理中...' : '领取奖励'}
            </Button>
          </div>
        </Card>

        {/* 质押测试 */}
        <Card>
          <h2 className="text-xl font-semibold mb-4">质押测试</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                质押金额 (ETH):
              </label>
              <input
                type="number"
                value={testAmount}
                onChange={(e) => setTestAmount(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                step="0.01"
                min="0"
              />
            </div>
            <Button 
              onClick={handleDeposit} 
              disabled={!isConnected || isWaiting}
            >
              {isWaiting ? '质押中...' : `质押 ${testAmount} ETH`}
            </Button>
          </div>
        </Card>

        {/* 日志输出 */}
        <Card>
          <h2 className="text-xl font-semibold mb-4">操作日志</h2>
          <div className="bg-black text-green-400 p-4 rounded font-mono text-sm h-64 overflow-y-auto">
            {logs.length === 0 ? (
              <div className="text-gray-500">暂无操作记录</div>
            ) : (
              logs.map((log, index) => (
                <div key={index}>{log}</div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}