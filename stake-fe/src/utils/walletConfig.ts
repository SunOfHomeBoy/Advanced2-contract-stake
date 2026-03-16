import { metaMaskWallet, coinbaseWallet, walletConnectWallet } from '@li-shi-chen/metanode-wallet-sdk';

/**
 * 支持的链配置
 * 使用 Sepolia 测试网
 */
export const chains = [
  {
    id: 11155111,
    name: 'Sepolia',
    rpcUrl: 'https://sepolia.infura.io/v3/d8ed0bd1de8242d998a1405b6932ab33',
    currency: {
      name: 'Sepolia Ether',
      symbol: 'ETH',
      decimals: 18,
    },
    blockExplorer: {
      name: 'Etherscan',
      url: 'https://sepolia.etherscan.io',
    },
  },
];

/**
 * 支持的钱包列表
 */
export const wallets = [
  metaMaskWallet,
  coinbaseWallet,
  walletConnectWallet,
];

/**
 * 默认链 ID
 */
export const defaultChainId: number = 11155111;
