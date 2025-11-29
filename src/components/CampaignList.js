// components/CampaignList.js
import React, { useState, useEffect } from 'react';
import { getContractReadOnly, testContractConnection } from '../utils/web3';
import { ethers } from 'ethers';
import ContractDebug from './ContractDebug';

const CampaignList = ({ onViewCampaign }) => {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showDebug, setShowDebug] = useState(false);

  useEffect(() => {
    loadCampaigns();
  }, []);

  const loadCampaigns = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // First test the connection
      const connectionTest = await testContractConnection();
      if (!connectionTest.success) {
        setError(connectionTest.error);
        setShowDebug(true);
        setLoading(false);
        return;
      }

      console.log('Contract connection successful, loading campaigns...');
      
      const contract = getContractReadOnly();
      const campaignCount = connectionTest.campaignCount;
      
      console.log(`Found ${campaignCount} campaigns`);
      
      if (campaignCount === 0) {
        setCampaigns([]);
        setLoading(false);
        return;
      }

      // Load campaigns individually
      const campaignPromises = [];
      for (let i = 0; i < campaignCount; i++) {
        campaignPromises.push(contract.getCampaignDetails(i));
      }
      
      const campaignsData = await Promise.all(campaignPromises);
      
      const formattedCampaigns = campaignsData.map((campaign, index) => ({
        id: index,
        owner: campaign[0],
        title: campaign[1],
        description: campaign[2],
        target: ethers.formatEther(campaign[3]),
        deadline: new Date(Number(campaign[4]) * 1000),
        amountCollected: ethers.formatEther(campaign[5]),
        image: campaign[6],
        isActive: campaign[7],
        fundsWithdrawn: ethers.formatEther(campaign[8])
      }));

      setCampaigns(formattedCampaigns);
      setShowDebug(false);
      
    } catch (error) {
      console.error('Error loading campaigns:', error);
      setError(error.message);
      setShowDebug(true);
    } finally {
      setLoading(false);
    }
  };

  const getProgressPercentage = (collected, target) => {
    const collectedNum = parseFloat(collected);
    const targetNum = parseFloat(target);
    if (targetNum === 0) return 0;
    return Math.min((collectedNum / targetNum) * 100, 100);
  };

  const isCampaignEnded = (deadline) => {
    return new Date() > deadline;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <span className="ml-3 text-gray-600">Loading campaigns...</span>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-3xl font-bold text-gray-800">All Campaigns</h2>
        <button
          onClick={loadCampaigns}
          className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
        >
          Refresh
        </button>
      </div>

      {showDebug && (
        <ContractDebug onRefresh={loadCampaigns} />
      )}

      {error && !showDebug && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 mb-6">
          <h3 className="text-lg font-semibold text-red-800 mb-2">Error</h3>
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={() => setShowDebug(true)}
            className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
          >
            Show Debug Info
          </button>
        </div>
      )}

      {campaigns.length === 0 && !error ? (
        <div className="text-center py-12">
          <p className="text-gray-500 text-lg">No campaigns found. Be the first to create one!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {campaigns.map((campaign) => (
            <div
              key={campaign.id}
              className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow cursor-pointer"
              onClick={() => onViewCampaign(campaign)}
            >
              <img
                src={campaign.image || '/default-campaign.jpg'}
                alt={campaign.title}
                className="w-full h-48 object-cover"
              />
              
              <div className="p-4">
                <h3 className="font-semibold text-lg mb-2 truncate">{campaign.title}</h3>
                <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                  {campaign.description}
                </p>

                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">Raised</span>
                      <span className="font-semibold">{campaign.amountCollected} ETH</span>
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
                      Goal: {campaign.target} ETH
                    </div>
                  </div>

                  <div className="flex justify-between text-sm">
                    <span className={`px-2 py-1 rounded ${
                      isCampaignEnded(campaign.deadline)
                        ? 'bg-red-100 text-red-800'
                        : campaign.isActive
                        ? 'bg-green-100 text-green-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {!campaign.isActive
                        ? 'Cancelled'
                        : isCampaignEnded(campaign.deadline)
                        ? 'Ended'
                        : 'Active'}
                    </span>
                    <span className="text-gray-500">
                      {campaign.deadline.toLocaleDateString()}
                    </span>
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