import React, { useState, useEffect } from 'react';
import { getContract, getSigner } from '../utils/web3';
import { ethers } from 'ethers';

const CampaignDetails = ({ campaign, onBack }) => {
  const [donationAmount, setDonationAmount] = useState('');
  const [campaignDetails, setCampaignDetails] = useState(campaign);
  const [donators, setDonators] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isOwner, setIsOwner] = useState(false);

  useEffect(() => {
    loadCampaignDetails();
    loadDonators();
    checkIfOwner();
  }, [campaign.id]);

  const loadCampaignDetails = async () => {
    try {
      const contract = getContract();
      const details = await contract.getCampaignDetails(campaign.id);
      
      // Update campaign details with the tuple data
      setCampaignDetails(prev => ({
        ...prev,
        owner: details[0],
        title: details[1],
        description: details[2],
        target: ethers.formatEther(details[3]),
        deadline: new Date(Number(details[4]) * 1000),
        amountCollected: ethers.formatEther(details[5]),
        image: details[6],
        isActive: details[9],
        fundsWithdrawn: ethers.formatEther(details[10])
      }));
    } catch (error) {
      console.error('Error loading campaign details:', error);
    }
  };

  const loadDonators = async () => {
    try {
      const contract = getContract();
      const [donatorAddresses, donations] = await contract.getDonators(campaign.id);
      
      const donatorList = donatorAddresses.map((address, index) => ({
        address,
        amount: ethers.formatEther(donations[index])
      }));
      
      setDonators(donatorList);
    } catch (error) {
      console.error('Error loading donators:', error);
    }
  };

  const checkIfOwner = async () => {
    try {
      const signer = getSigner();
      const address = await signer.getAddress();
      const isCampaignOwner = address.toLowerCase() === campaign.owner.toLowerCase();
      setIsOwner(isCampaignOwner);
    } catch (error) {
      console.error('Error checking owner:', error);
      setIsOwner(false);
    }
  };

  const handleDonate = async () => {
    if (!donationAmount || donationAmount <= 0) {
      alert('Please enter a valid donation amount');
      return;
    }

    setLoading(true);
    try {
      const contract = getContract();
      const tx = await contract.donateToCampaign(campaign.id, {
        value: ethers.parseEther(donationAmount)
      });
      
      await tx.wait();
      alert('Donation successful!');
      setDonationAmount('');
      loadCampaignDetails();
      loadDonators();
    } catch (error) {
      console.error('Error donating:', error);
      alert('Donation failed: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleWithdraw = async () => {
    if (!window.confirm('Are you sure you want to withdraw funds?')) return;

    setLoading(true);
    try {
      const contract = getContract();
      const tx = await contract.withdrawFunds(campaign.id);
      await tx.wait();
      alert('Funds withdrawn successfully!');
      loadCampaignDetails();
    } catch (error) {
      console.error('Error withdrawing funds:', error);
      alert('Withdrawal failed: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRefund = async () => {
    if (!window.confirm('Are you sure you want to refund your donation?')) return;

    setLoading(true);
    try {
      const contract = getContract();
      const tx = await contract.refundDonation(campaign.id);
      await tx.wait();
      alert('Refund successful!');
      loadCampaignDetails();
      loadDonators();
    } catch (error) {
      console.error('Error refunding donation:', error);
      alert('Refund failed: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleClaimRefundIfGoalNotMet = async () => {
    if (!window.confirm('Are you sure you want to claim refund? This is only available if the campaign did not reach its goal.')) return;

    setLoading(true);
    try {
      const contract = getContract();
      const tx = await contract.claimRefundIfGoalNotMet(campaign.id);
      await tx.wait();
      alert('Refund claimed successfully!');
      loadCampaignDetails();
      loadDonators();
    } catch (error) {
      console.error('Error claiming refund:', error);
      alert('Refund claim failed: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const getProgressPercentage = () => {
    const collected = parseFloat(campaignDetails.amountCollected || 0);
    const target = parseFloat(campaignDetails.target || 1);
    return Math.min((collected / target) * 100, 100);
  };

  const canWithdraw = () => {
    if (!isOwner) return false;
    
    const now = new Date();
    const deadline = new Date(campaignDetails.deadline);
    const collected = parseFloat(campaignDetails.amountCollected || 0);
    const target = parseFloat(campaignDetails.target || 0);
    const withdrawn = parseFloat(campaignDetails.fundsWithdrawn || 0);
    
    return now > deadline && 
           collected >= target &&
           collected > withdrawn &&
           campaignDetails.isActive;
  };

  const canDonate = () => {
    const now = new Date();
    const deadline = new Date(campaignDetails.deadline);
    return campaignDetails.isActive && now < deadline;
  };

  const isCampaignEnded = () => {
    const now = new Date();
    const deadline = new Date(campaignDetails.deadline);
    return now > deadline;
  };

  const isGoalReached = () => {
    const collected = parseFloat(campaignDetails.amountCollected || 0);
    const target = parseFloat(campaignDetails.target || 0);
    return collected >= target;
  };

  const hasUserDonated = () => {
    // Check if current user has donated to this campaign
    return donators.some(donator => {
      // You would need to get the current user's address here
      // For now, this is a placeholder
      return false;
    });
  };

  return (
    <div className="max-w-4xl mx-auto">
      <button
        onClick={onBack}
        className="flex items-center text-gray-600 hover:text-gray-800 mb-6 transition-colors"
      >
        ← Back to Campaigns
      </button>

      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <img
          src={campaignDetails.image || '/default-campaign.jpg'}
          alt={campaignDetails.title}
          className="w-full h-64 object-cover"
        />

        <div className="p-6">
          <div className="flex justify-between items-start mb-4">
            <h1 className="text-3xl font-bold text-gray-800">{campaignDetails.title}</h1>
            {isOwner && (
              <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium">
                Your Campaign
              </span>
            )}
          </div>
          
          <p className="text-gray-600 mb-6">{campaignDetails.description}</p>

          {/* Campaign Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <p className="text-2xl font-bold text-blue-700">
                {parseFloat(campaignDetails.amountCollected || 0).toFixed(4)} ETH
              </p>
              <p className="text-sm text-blue-600">Raised</p>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <p className="text-2xl font-bold text-green-700">
                {parseFloat(campaignDetails.target || 0).toFixed(4)} ETH
              </p>
              <p className="text-sm text-green-600">Goal</p>
            </div>
            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <p className="text-2xl font-bold text-purple-700">
                {donators.length}
              </p>
              <p className="text-sm text-purple-600">Donors</p>
            </div>
            <div className="text-center p-4 bg-orange-50 rounded-lg">
              <p className="text-lg font-bold text-orange-700">
                {new Date(campaignDetails.deadline).toLocaleDateString()}
              </p>
              <p className="text-sm text-orange-600">Deadline</p>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mb-6">
            <div className="flex justify-between text-sm mb-1">
              <span className="text-gray-600">Progress</span>
              <span className="font-semibold">{getProgressPercentage().toFixed(1)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div
                className="bg-green-600 h-3 rounded-full transition-all"
                style={{ width: `${getProgressPercentage()}%` }}
              ></div>
            </div>
          </div>

          {/* Status Badges */}
          <div className="flex flex-wrap gap-2 mb-6">
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${
              !campaignDetails.isActive 
                ? 'bg-red-100 text-red-800'
                : isCampaignEnded()
                ? 'bg-orange-100 text-orange-800'
                : 'bg-green-100 text-green-800'
            }`}>
              {!campaignDetails.isActive 
                ? 'Cancelled' 
                : isCampaignEnded() 
                ? 'Ended' 
                : 'Active'}
            </span>
            
            {isCampaignEnded() && (
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                isGoalReached() 
                  ? 'bg-green-100 text-green-800' 
                  : 'bg-red-100 text-red-800'
              }`}>
                {isGoalReached() ? 'Goal Reached' : 'Goal Not Met'}
              </span>
            )}
          </div>

          {/* Donation Section */}
          {canDonate() && (
            <div className="bg-gray-50 p-4 rounded-lg mb-6">
              <h3 className="text-lg font-semibold mb-3">Support this Campaign</h3>
              <div className="flex space-x-4">
                <input
                  type="number"
                  value={donationAmount}
                  onChange={(e) => setDonationAmount(e.target.value)}
                  placeholder="Amount in ETH"
                  step="0.001"
                  min="0.001"
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={handleDonate}
                  disabled={loading}
                  className="bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700 disabled:bg-gray-400 transition-colors"
                >
                  {loading ? 'Donating...' : 'Donate'}
                </button>
              </div>
            </div>
          )}

          {/* Refund Options for Donors */}
          {!canDonate() && hasUserDonated() && !isGoalReached() && (
            <div className="bg-yellow-50 p-4 rounded-lg mb-6">
              <h3 className="text-lg font-semibold mb-3">Refund Available</h3>
              <p className="text-yellow-700 mb-3">
                The campaign ended without reaching its goal. You can claim a refund for your donation.
              </p>
              <button
                onClick={handleClaimRefundIfGoalNotMet}
                disabled={loading}
                className="bg-yellow-600 text-white px-6 py-2 rounded-md hover:bg-yellow-700 disabled:bg-gray-400 transition-colors"
              >
                {loading ? 'Processing...' : 'Claim Refund'}
              </button>
            </div>
          )}

          {/* Withdraw Button for Owner */}
          {canWithdraw() && (
            <div className="bg-blue-50 p-4 rounded-lg mb-6">
              <h3 className="text-lg font-semibold mb-3">Withdraw Funds</h3>
              <p className="text-blue-700 mb-3">
                Congratulations! Your campaign reached its goal. You can now withdraw the funds.
              </p>
              <button
                onClick={handleWithdraw}
                disabled={loading}
                className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 disabled:bg-gray-400 transition-colors"
              >
                {loading ? 'Withdrawing...' : 'Withdraw Funds'}
              </button>
            </div>
          )}

          {/* Campaign Ended - Status Message */}
          {isCampaignEnded() && !canWithdraw() && isOwner && (
            <div className={`p-4 rounded-lg mb-6 ${
              isGoalReached() ? 'bg-green-50' : 'bg-red-50'
            }`}>
              <h3 className="text-lg font-semibold mb-2">
                {isGoalReached() ? 'Campaign Successful!' : 'Campaign Ended'}
              </h3>
              <p className={isGoalReached() ? 'text-green-700' : 'text-red-700'}>
                {isGoalReached() 
                  ? 'Your campaign reached its funding goal! Funds will be available for withdrawal soon.'
                  : 'Your campaign did not reach its funding goal. Donors can claim refunds.'
                }
              </p>
            </div>
          )}

          {/* Donors List */}
          <div>
            <h3 className="text-xl font-semibold mb-4">Recent Donors</h3>
            {donators.length === 0 ? (
              <p className="text-gray-500">No donations yet. Be the first to support!</p>
            ) : (
              <div className="space-y-2">
                {donators.map((donator, index) => (
                  <div key={index} className="flex justify-between items-center p-3 bg-gray-50 rounded">
                    <span className="text-sm font-mono">
                      {`${donator.address.slice(0, 6)}...${donator.address.slice(-4)}`}
                    </span>
                    <span className="font-semibold text-green-600">
                      {parseFloat(donator.amount).toFixed(4)} ETH
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Campaign Owner Info */}
          <div className="mt-6 pt-6 border-t border-gray-200">
            <h3 className="text-lg font-semibold mb-2">Campaign Owner</h3>
            <p className="text-sm font-mono text-gray-600">
              {`${campaignDetails.owner?.slice(0, 8)}...${campaignDetails.owner?.slice(-6)}`}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CampaignDetails;