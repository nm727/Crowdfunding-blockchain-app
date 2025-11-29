// utils/web3.js
import { ethers } from 'ethers';
import { contractAddress, contractABI } from '../config';

// Ganache network configuration
export const GANACHE_NETWORK = {
  chainId: '0x539', // 1337 in hex
  chainName: 'Ganache Localhost',
  rpcUrls: ['http://localhost:7545'],
  nativeCurrency: {
    name: 'Ethereum',
    symbol: 'ETH',
    decimals: 18
  }
};

export const switchToGanache = async () => {
  try {
    if (typeof window.ethereum === 'undefined') {
      throw new Error('MetaMask not installed');
    }

    try {
      // Try to switch to Ganache
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: GANACHE_NETWORK.chainId }],
      });
    } catch (switchError) {
      // If Ganache network doesn't exist, add it
      if (switchError.code === 4902) {
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [GANACHE_NETWORK],
        });
      } else {
        throw switchError;
      }
    }

    return { success: true };
  } catch (error) {
    return { 
      success: false, 
      error: `Failed to switch to Ganache: ${error.message}` 
    };
  }
};

export const getProvider = () => {
  if (typeof window.ethereum === 'undefined') {
    throw new Error('Please install MetaMask to use this dApp');
  }
  return new ethers.BrowserProvider(window.ethereum);
};

export const getCurrentNetwork = async () => {
  try {
    const provider = getProvider();
    const network = await provider.getNetwork();
    return {
      success: true,
      network: network.name,
      chainId: Number(network.chainId)
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
};

export const getSigner = async () => {
  const provider = getProvider();
  return await provider.getSigner();
};

export const getContract = async () => {
  const signer = await getSigner();
  return new ethers.Contract(contractAddress, contractABI, signer);
};

export const getContractReadOnly = () => {
  const provider = getProvider();
  return new ethers.Contract(contractAddress, contractABI, provider);
};

// Check if we're on the correct network
export const checkNetwork = async () => {
  const network = await getCurrentNetwork();
  
  if (!network.success) {
    return network;
  }

  // Check if we're on Ganache (1337) or common test networks
  const isCorrectNetwork = [1337, 5777, 31337].includes(network.chainId);
  
  return {
    success: isCorrectNetwork,
    network: network.network,
    chainId: network.chainId,
    error: isCorrectNetwork ? null : `Please switch to Ganache network. Current: ${network.network} (ID: ${network.chainId})`
  };
};

export const testContractConnection = async () => {
  try {
    console.log('Testing contract connection...');
    
    // First check network
    const networkCheck = await checkNetwork();
    if (!networkCheck.success) {
      return networkCheck;
    }

    const provider = getProvider();
    
    // Check if contract exists
    const code = await provider.getCode(contractAddress);
    console.log('Contract code found:', code !== '0x');
    
    if (code === '0x') {
      return {
        success: false,
        error: `No contract deployed at ${contractAddress} on ${networkCheck.network}. Please deploy the contract to Ganache first.`
      };
    }
    
    // Try to call a function
    const contract = getContractReadOnly();
    const numCampaigns = await contract.numberOfCampaigns();
    console.log('Number of campaigns:', numCampaigns.toString());
    
    return {
      success: true,
      campaignCount: Number(numCampaigns),
      network: networkCheck.network,
      chainId: networkCheck.chainId
    };
  } catch (error) {
    console.error('Contract connection test failed:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

export const checkWalletConnection = async () => {
  try {
    if (typeof window.ethereum === 'undefined') {
      return { success: false, error: 'MetaMask not installed' };
    }

    const accounts = await window.ethereum.request({ method: 'eth_accounts' });
    
    if (accounts.length === 0) {
      return { success: false, error: 'No accounts found' };
    }

    return { success: true, address: accounts[0] };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

export const connectWallet = async () => {
  try {
    if (typeof window.ethereum === 'undefined') {
      return { success: false, error: 'Please install MetaMask' };
    }

    const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
    
    if (accounts.length === 0) {
      return { success: false, error: 'No accounts found' };
    }

    return { success: true, address: accounts[0] };
  } catch (error) {
    return { success: false, error: error.message };
  }
};