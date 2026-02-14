# 从 wagmi 迁移到 ethers.js 的实现对比

## 项目概述

本项目实现了从 wagmi hooks 到 ethers.js 的完整迁移，在保持原有功能不变的前提下，提供了两种不同的区块链交互实现方式。

## 技术架构对比

### 原始 wagmi 实现
```
wagmi hooks → viem → Ethereum RPC
```

### 新增 ethers.js 实现
```
ethers.js → Ethereum RPC
```

## 核心文件结构

### 新增文件

1. **`src/utils/ethers.ts`** - ethers.js 核心配置和工具函数
   - Provider 和 Signer 管理
   - 合约实例创建
   - 钱包连接逻辑

2. **`src/hooks/useStakeContractWithEthers.ts`** - 写操作 Hook
   - 质押 (depositETH)
   - 解质押 (unstake)
   - 提现 (withdraw)
   - 领取奖励 (claim)

3. **`src/hooks/useRewardsWithEthers.ts`** - 读操作 Hook
   - 用户奖励数据查询
   - 池子信息读取
   - MetaNode 地址获取

4. **`src/pages/test-ethers.tsx`** - 测试页面
   - 功能验证界面
   - 操作日志记录

## 主要差异对比

| 特性 | wagmi 实现 | ethers.js 实现 |
|------|------------|----------------|
| 依赖管理 | wagmi + viem | 纯 ethers.js |
| 状态管理 | React Query 自动管理 | 手动 useState 管理 |
| 钱包连接 | useAccount hook | 自定义 connectWallet 函数 |
| 交易处理 | useWriteContract | 手动构建交易对象 |
| 数据轮询 | query.refetchInterval | setInterval 手动控制 |
| 错误处理 | React Query 内置 | 手动 try-catch |

## 实现细节

### 1. 钱包连接机制

**wagmi 方式：**
```typescript
const { address, isConnected } = useAccount()
```

**ethers.js 方式：**
```typescript
const connectWallet = async () => {
  const provider = new BrowserProvider(window.ethereum)
  const accounts = await provider.send('eth_requestAccounts', [])
  const signer = await provider.getSigner()
  return { provider, signer, account: accounts[0] }
}
```

### 2. 合约交互

**wagmi 方式：**
```typescript
const { writeContractAsync } = useWriteContract()
await writeContractAsync({
  address: contractAddress,
  abi: stakeAbi,
  functionName: 'depositETH',
  value: amount
})
```

**ethers.js 方式：**
```typescript
const contract = new Contract(contractAddress, stakeAbi, signer)
const tx = await contract.depositETH({ value: amount })
const receipt = await tx.wait()
```

### 3. 数据读取

**wagmi 方式：**
```typescript
const { data, isLoading } = useReadContract({
  address: contractAddress,
  abi: stakeAbi,
  functionName: 'user',
  args: [pid, address]
})
```

**ethers.js 方式：**
```typescript
const contract = new Contract(contractAddress, stakeAbi, provider)
const userData = await contract.user(pid, address)
```

## 性能和用户体验

### 优势对比

**ethers.js 优势：**
- 更轻量级，无额外依赖
- 更直接的控制权
- 更透明的错误处理
- 更灵活的定制化

**wagmi 优势：**
- 自动状态管理
- 内置缓存机制
- 更少的样板代码
- 生态系统更成熟

## 测试验证

### 功能测试项
1. ✅ 钱包连接和断开
2. ✅ 质押 ETH 功能
3. ✅ 领取奖励功能
4. ✅ 数据实时更新
5. ✅ 错误处理机制
6. ✅ 用户体验流畅度

### 测试方法
访问 `/test-ethers` 页面进行全面功能测试

## 学习收获

通过本次迁移实践，深入理解了：

1. **三种主流方案的特点：**
   - wagmi: 最佳开发体验，适合快速开发
   - viem: 轻量级底层库，性能优秀
   - ethers.js: 最大灵活性，控制力最强

2. **实际应用场景选择：**
   - 复杂 DApp: 推荐 wagmi
   - 简单交互: 可选 ethers.js
   - 性能敏感: 考虑 viem

3. **工程化考量：**
   - 开发效率 vs 控制精度的平衡
   - 依赖管理的重要性
   - 错误处理策略的选择

## 后续优化方向

1. 添加单元测试覆盖
2. 实现更完善的类型安全
3. 优化错误提示用户体验
4. 添加交易历史记录功能
5. 支持多网络切换

---
*本次迁移完全保留了原有功能，新增的 ethers.js 实现可作为学习参考和备用方案。*