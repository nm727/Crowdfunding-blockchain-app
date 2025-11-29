import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import CampaignList from './components/CampaignList';
import CreateCampaign from './components/CreateCampaign';
import CampaignDetails from './components/CampaignDetails';
import { connectWallet, checkWalletConnection } from './utils/web3';
import './App.css';

function App() {
  const [currentAccount, setCurrentAccount] = useState('');
  const [currentView, setCurrentView] = useState('campaigns');
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    checkInitialConnection();
  }, []);

  const checkInitialConnection = async () => {
    setLoading(true);
    const result = await checkWalletConnection();
    if (result.success) {
      setCurrentAccount(result.address);
    }
    setLoading(false);
  };

  const handleConnectWallet = async () => {
    setLoading(true);
    const result = await connectWallet();
    if (result.success) {
      setCurrentAccount(result.address);
    } else {
      alert(result.error);
    }
    setLoading(false);
  };

  const handleCreateCampaign = () => {
    setCurrentView('create');
  };

  const handleViewCampaigns = () => {
    setCurrentView('campaigns');
    setSelectedCampaign(null);
  };

  const handleViewCampaign = (campaign) => {
    setSelectedCampaign(campaign);
    setCurrentView('details');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header 
        account={currentAccount}
        onConnectWallet={handleConnectWallet}
        onCreateCampaign={handleCreateCampaign}
        onViewCampaigns={handleViewCampaigns}
      />
      
      <main className="container mx-auto px-4 py-8">
        {!currentAccount ? (
          <div className="text-center py-12">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">
              Connect Your Wallet to Start
            </h2>
            <button
              onClick={handleConnectWallet}
              className="btn btn-primary"
            >
              Connect MetaMask
            </button>
          </div>
        ) : (
          <>
            {currentView === 'campaigns' && (
              <CampaignList onViewCampaign={handleViewCampaign} />
            )}
            {currentView === 'create' && (
              <CreateCampaign onBack={handleViewCampaigns} />
            )}
            {currentView === 'details' && selectedCampaign && (
              <CampaignDetails 
                campaign={selectedCampaign}
                onBack={handleViewCampaigns}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default App;