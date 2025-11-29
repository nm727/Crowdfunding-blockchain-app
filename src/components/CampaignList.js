import React, { useState, useEffect } from 'react';
import { getContractReadOnly, isWalletConnected, connectWallet } from '../utils/web3';
import { ethers } from 'ethers';

const CampaignList = ({ onViewCampaign }) => {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [walletConnected, setWalletConnected] = useState(false);

  useEffect(() => {
    checkWalletConnection();
  }, []);

  useEffect(() => {
    if (walletConnected) {
      loadCampaigns();
    }
  }, [walletConnected]);

  const checkWalletConnection = async () => {
    try {
      const connected = await isWalletConnected();
      setWalletConnected(connected);
      if (!connected) {
        setError('Please connect your wallet to view campaigns.');
        setLoading(false);
      }
    } catch (err) {
      setError('Failed to check wallet connection: ' + err.message);
      setLoading(false);
    }
  };

  const handleConnectWallet = async () => {
    try {
      setLoading(true);
      setError(null);
      await connectWallet();
      setWalletConnected(true);
    } catch (err) {
      setError('Failed to connect wallet: ' + err.message);
      setLoading(false);
    }
  };

  const loadCampaigns = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Use read-only contract (no signer needed for view functions)
      const contract = getContractReadOnly();
      
      console.log('Contract address:', contract.target);
      
      // Test basic call first
      let campaignCount;
      try {
        campaignCount = await contract.numberOfCampaigns();
        console.log('Number of campaigns raw:', campaignCount);
        campaignCount = Number(campaignCount);
        console.log('Number of campaigns:', campaignCount);
      } catch (numError) {
        console.error('Error calling numberOfCampaigns:', numError);
        throw new Error('Cannot connect to contract. Please check: 1) Contract address 2) Network 3) Contract ABI');
      }
      
      if (campaignCount === 0) {
        setCampaigns([]);
        setLoading(false);
        return;
      }

      // Fetch each campaign individually
      const campaignsPromises = [];
      for (let i = 0; i < campaignCount; i++) {
        console.log(`Loading campaign ${i}...`);
        campaignsPromises.push(
          contract.getCampaignDetails(i).catch(err => {
            console.error(`Error loading campaign ${i}:`, err);
            return null;
          })
        );
      }
      
      const campaignsData = await Promise.all(campaignsPromises);
      console.log('Raw campaigns data:', campaignsData);
      
      // Filter out failed requests and format campaigns
      const formattedCampaigns = campaignsData
        .map((campaign, index) => {
          if (!campaign) return null;
          
          try {
            return {
              id: index,
              owner: campaign[0] || '',
              title: campaign[1] || 'Untitled Campaign',
              description: campaign[2] || 'No description available',
              target: ethers.formatEther(campaign[3] || 0),
              deadline: new Date(Number(campaign[4] || 0) * 1000),
              amountCollected: ethers.formatEther(campaign[5] || 0),
              image: campaign[6] || '',
              isActive: campaign[7] || false,
              fundsWithdrawn: ethers.formatEther(campaign[8] || 0)
            };
          } catch (formatError) {
            console.error(`Error formatting campaign ${index}:`, formatError);
            return null;
          }
        })
        .filter(campaign => campaign !== null);

      setCampaigns(formattedCampaigns);
      console.log('Successfully loaded campaigns:', formattedCampaigns);
      
    } catch (error) {
      console.error('Error loading campaigns:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const getProgressPercentage = (collected, target) => {
    try {
      const collectedNum = parseFloat(collected) || 0;
      const targetNum = parseFloat(target) || 1;
      if (targetNum === 0) return 0;
      return Math.min((collectedNum / targetNum) * 100, 100);
    } catch (error) {
      return 0;
    }
  };

  const isCampaignEnded = (deadline) => {
    try {
      return new Date() > new Date(deadline);
    } catch (error) {
      return true;
    }
  };

  if (!walletConnected) {
    return (
      <div className="text-center py-12">
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-8 max-w-md mx-auto">
          <h3 className="text-xl font-semibold text-yellow-800 mb-4">Wallet Not Connected</h3>
          <p className="text-yellow-700 mb-6">
            Please connect your wallet to view campaigns.
          </p>
          <button
            onClick={handleConnectWallet}
            className="bg-yellow-600 text-white px-6 py-3 rounded-md hover:bg-yellow-700 transition-colors"
          >
            Connect Wallet
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <span className="ml-3 text-gray-600">Loading campaigns...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-2xl mx-auto">
          <h3 className="text-lg font-semibold text-red-800 mb-2">Error Loading Campaigns</h3>
          <p className="text-red-600 mb-4 whitespace-pre-wrap">{error}</p>
          <div className="space-y-3 text-left max-w-md mx-auto">
            <p className="text-sm text-gray-600">Troubleshooting steps:</p>
            <ul className="text-sm text-gray-600 list-disc list-inside space-y-1">
              <li>Make sure you're on the correct network</li>
              <li>Verify the contract is deployed</li>
              <li>Check that the contract address is correct</li>
              <li>Ensure you have campaigns created</li>
            </ul>
          </div>
          <button
            onClick={loadCampaigns}
            className="mt-4 bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-3xl font-bold text-gray-800">All Campaigns</h2>
        <div className="flex space-x-3">
          <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm">
            {campaigns.length} campaign{campaigns.length !== 1 ? 's' : ''}
          </span>
          <button
            onClick={loadCampaigns}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
          >
            Refresh
          </button>
        </div>
      </div>

      {campaigns.length === 0 ? (
        <div className="text-center py-12">
          <div className="bg-gray-50 rounded-lg p-8 max-w-md mx-auto">
            <h3 className="text-xl font-semibold text-gray-800 mb-2">No Campaigns Found</h3>
            <p className="text-gray-600">There are no campaigns yet or we couldn't load them.</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {campaigns.map((campaign) => (
            <div
              key={campaign.id}
              className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow cursor-pointer border border-gray-200"
              onClick={() => onViewCampaign(campaign)}
            >
              <div className="relative">
                <img
                  src={campaign.image || '/default-campaign.jpg'}
                  alt={campaign.title}
                  className="w-full h-48 object-cover"
                  onError={(e) => {
                    e.target.src = '/default-campaign.jpg';
                  }}
                />
                <div className="absolute top-2 right-2">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    !campaign.isActive
                      ? 'bg-red-500 text-white'
                      : isCampaignEnded(campaign.deadline)
                      ? 'bg-orange-500 text-white'
                      : 'bg-green-500 text-white'
                  }`}>
                    {!campaign.isActive
                      ? 'Cancelled'
                      : isCampaignEnded(campaign.deadline)
                      ? 'Ended'
                      : 'Active'}
                  </span>
                </div>
              </div>
              
              <div className="p-4">
                <h3 className="font-semibold text-lg mb-2 truncate">{campaign.title}</h3>
                <p className="text-gray-600 text-sm mb-4 line-clamp-2 min-h-[2.5rem]">
                  {campaign.description}
                </p>

                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">Raised</span>
                      <span className="font-semibold">
                        {parseFloat(campaign.amountCollected).toFixed(4)} ETH
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-green-600 h-2 rounded-full transition-all"
                        style={{
                          width: `${getProgressPercentage(
                            parseFloat(campaign.amountCollected),
                            parseFloat(campaign.target)
                          )}%`
                        }}
                      ></div>
                    </div>
                    <div className="text-right text-xs text-gray-500 mt-1">
                      Goal: {parseFloat(campaign.target).toFixed(4)} ETH
                    </div>
                  </div>

                  <div className="flex justify-between items-center text-xs text-gray-500">
                    <span>ID: {campaign.id}</span>
                    <span>Ends: {campaign.deadline.toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CampaignList;