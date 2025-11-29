import React from 'react';

const Header = ({ account, onConnectWallet, onCreateCampaign, onViewCampaigns }) => {
  const formatAddress = (address) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  return (
    <header className="bg-white shadow-sm border-b">
      <div className="container mx-auto px-4 py-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center space-x-8">
            <h1 className="text-2xl font-bold text-gray-800">FundChain</h1>
            <nav className="hidden md:flex space-x-6">
              <button
                onClick={onViewCampaigns}
                className="text-gray-600 hover:text-gray-900 transition-colors"
              >
                Browse Campaigns
              </button>
              <button
                onClick={onCreateCampaign}
                className="text-gray-600 hover:text-gray-900 transition-colors"
              >
                Create Campaign
              </button>
            </nav>
          </div>

          <div className="flex items-center space-x-4">
            {account ? (
              <>
                <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm">
                  {formatAddress(account)}
                </span>
                <span className="text-sm text-gray-600">Connected</span>
              </>
            ) : (
              <button
                onClick={onConnectWallet}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Connect Wallet
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
