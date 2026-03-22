import '../styles/globals.css';
import type { AppProps } from 'next/app';
import { ThemeProvider } from '@mui/material/styles';
import { WalletProviderSSR } from '@li-shi-chen/metanode-wallet-sdk';
import { chains, wallets } from '../utils/walletConfig';
import theme from '../utils/theme';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Head from 'next/head';
import Layout from '../components/Layout';

function MyApp({ Component, pageProps }: AppProps) {
  return (
    <>
      <Head>
        <title>Meta Node Stake</title>
        <meta
          content="MetaNode Stake - Decentralized Staking Platform"
          name="description"
        />
        <link href="/favicon.ico" rel="icon" />
      </Head>
      <ThemeProvider theme={theme}>
        <WalletProviderSSR 
          chains={chains} 
          wallets={wallets} 
          autoConnect={true}
          fallback={
            <div className="flex items-center justify-center min-h-screen bg-gray-900">
              <div className="text-white text-xl animate-pulse">Loading wallet...</div>
            </div>
          }
        >
          <ToastContainer
            position="top-right"
            autoClose={3000}
            hideProgressBar={false}
            newestOnTop={false}
            closeOnClick
            rtl={false}
            pauseOnFocusLoss
            draggable
            pauseOnHover
            theme="light"
            toastClassName="custom-toast"
            // bodyClassName="custom-toast-body"
            progressClassName="custom-toast-progress"
          />
          <Layout><Component {...pageProps} /></Layout>
        </WalletProviderSSR>
      </ThemeProvider>
    </>

  );
}

export default MyApp;
