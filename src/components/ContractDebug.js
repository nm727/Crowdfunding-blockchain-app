// components/ContractDebug.js
import React, { useState, useEffect } from 'react';
import { testContractConnection, getProvider } from '../utils/web3';
import { contractAddress } from '../config';

const ContractDebug = ({ onRefresh }) => {
  const [debugInfo, setDebugInfo] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkConnection();
  }, []);

  const checkConnection = async () => {
    setLoading(true);
    try {
      const provider = getProvider();
      const network = await provider.getNetwork();
      const accounts = await provider.send('eth_accounts', []);
      
      const connectionTest = await testContractConnection();
      
      setDebugInfo({
        network: network.name,
        chainId: Number(network.chainId),
        account: accounts[0] || 'Not connected',
        contractAddress,
        ...connectionTest
      });
    } catch (error) {
      setDebugInfo({
        error: error.message
      });
    }
    setLoading(false);
  };

  if (loading) {
    return <div className="p-4 bg-gray-100 rounded">Checking connection...</div>;
  }

  return (
    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 mb-6">
      <h3 className="text-lg font-semibold text-yellow-800 mb-4">Contract Connection Debug</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
        <div><strong>Network:</strong> {debugInfo.network} (ID: {debugInfo.chainId})</div>
        <div><strong>Account:</strong> {debugInfo.account}</div>
        <div><strong>Contract Address:</strong> {debugInfo.contractAddress}</div>
        <div>
          <strong>Connection:</strong> 
          <span className={`ml-2 ${debugInfo.success ? 'text-green-600' : 'text-red-600'}`}>
            {debugInfo.success ? '✅ Successful' : '❌ Failed'}
          </span>
        </div>
      </div>

      {debugInfo.error && (
        <div className="mt-4 p-3 bg-red-100 rounded">
          <strong>Error:</strong> {debugInfo.error}
        </div>
      )}

      {debugInfo.success && (
        <div className="mt-4 p-3 bg-green-100 rounded">
          <strong>Success!</strong> Found {debugInfo.campaignCount} campaigns
        </div>
      )}

      <div className="mt-4 flex space-x-4">
        <button
          onClick={checkConnection}
          className="bg-yellow-600 text-white px-4 py-2 rounded hover:bg-yellow-700"
        >
          Test Again
        </button>
        <button
          onClick={onRefresh}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          Refresh App
        </button>
      </div>
    </div>
  );
};

export default ContractDebug;