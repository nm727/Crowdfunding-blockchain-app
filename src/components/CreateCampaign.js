import React, { useState } from 'react';
import { getContract, getSigner } from '../utils/web3';
import { predictFunding } from '../services/aiPrediction';
import { ethers } from 'ethers';

const CreateCampaign = ({ onBack }) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    target: '',
    deadline: '',
    image: '',
    category: 'technology',
    hasVideo: false,
    teamSize: 1,
    rewardsCount: 3
  });
  
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleGetPrediction = async () => {
    setLoading(true);
    try {
      const result = await predictFunding(formData);
      if (result.success) {
        setPrediction(result);
      } else {
        alert('Failed to get prediction: ' + result.error);
      }
    } catch (error) {
      console.error('Prediction error:', error);
      alert('Error getting prediction. Please try again.');
    }
    setLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setCreating(true);

    try {
      // Get signer and contract with error handling
      let signer;
      let contract;
      
      try {
        signer = getSigner();
        console.log('Signer obtained:', signer);
        contract = getContract();
        console.log('Contract obtained:', contract);
      } catch (error) {
        alert('Wallet not connected. Please connect your wallet first.');
        setCreating(false);
        return;
      }

      // Get user address
      const userAddress = await signer.getAddress();
      console.log('User address:', userAddress);

      // Validate form data
      if (!formData.title.trim()) {
        alert('Please enter a campaign title');
        setCreating(false);
        return;
      }

      if (!formData.description.trim()) {
        alert('Please enter a campaign description');
        setCreating(false);
        return;
      }

      if (!formData.target || parseFloat(formData.target) <= 0) {
        alert('Please enter a valid funding goal (greater than 0 ETH)');
        setCreating(false);
        return;
      }

      if (!formData.deadline) {
        alert('Please select a deadline');
        setCreating(false);
        return;
      }

      // Convert target to wei
      const targetWei = ethers.parseEther(formData.target);
      
      // Convert deadline to timestamp
      const deadlineTimestamp = Math.floor(new Date(formData.deadline).getTime() / 1000);

      // Validate deadline is in the future
      const currentTimestamp = Math.floor(Date.now() / 1000);
      if (deadlineTimestamp <= currentTimestamp) {
        alert('Deadline must be in the future');
        setCreating(false);
        return;
      }

      console.log('Creating campaign with:', {
        userAddress,
        title: formData.title,
        target: targetWei.toString(),
        deadline: deadlineTimestamp
      });

      // Call the smart contract
      const tx = await contract.createCampaign(
        userAddress,
        formData.title,
        formData.description,
        targetWei,
        deadlineTimestamp,
        formData.image || '' // Ensure image is at least empty string
      );
      console.log('Transaction: ', tx);
      console.log('Transaction sent:', tx.hash);
      
      // Wait for transaction confirmation
      await tx.wait();
      console.log('Transaction confirmed');
      
      alert('Campaign created successfully!');
      onBack();
    } catch (error) {
      console.error('Error creating campaign:', error);
      let errorMessage = 'Failed to create campaign';
      
      if (error.message.includes('user rejected transaction')) {
        errorMessage = 'Transaction was rejected by user';
      } else if (error.message.includes('insufficient funds')) {
        errorMessage = 'Insufficient funds for transaction';
      } else if (error.message.includes('The deadline should be a date in the future')) {
        errorMessage = 'Deadline must be in the future';
      } else if (error.message.includes('Target must be greater than 0')) {
        errorMessage = 'Funding goal must be greater than 0';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      alert(errorMessage);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-3xl font-bold text-gray-800">Create Campaign</h2>
        <button
          type="button"
          onClick={onBack}
          className="text-gray-600 hover:text-gray-800 transition-colors"
        >
          ← Back to Campaigns
        </button>
      </div>

      <div className="bg-white rounded-lg shadow-md p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Campaign Title & Category */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="form-group">
              <label className="form-label">
                Campaign Title *
              </label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                className="form-input"
                required
                placeholder="Enter campaign title"
                disabled={creating}
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                Category
              </label>
              <select
                name="category"
                value={formData.category}
                onChange={handleInputChange}
                className="form-select"
                disabled={creating}
              >
                <option value="technology">Technology</option>
                <option value="art">Art</option>
                <option value="games">Games</option>
                <option value="film">Film</option>
                <option value="education">Education</option>
                <option value="music">Music</option>
                <option value="health">Health</option>
                <option value="environment">Environment</option>
              </select>
            </div>
          </div>

          {/* Description */}
          <div className="form-group">
            <label className="form-label">
              Description *
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              rows="4"
              className="form-textarea"
              required
              placeholder="Describe your campaign, what you're raising funds for, and how the funds will be used..."
              disabled={creating}
            />
          </div>

          {/* Funding Goal & Deadline */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="form-group">
              <label className="form-label">
                Funding Goal (ETH) *
              </label>
              <input
                type="number"
                name="target"
                value={formData.target}
                onChange={handleInputChange}
                step="0.001"
                min="0.001"
                className="form-input"
                required
                placeholder="0.00"
                disabled={creating}
              />
              <div className="text-xs text-gray-500 mt-1">
                Minimum: 0.001 ETH
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">
                Deadline *
              </label>
              <input
                type="datetime-local"
                name="deadline"
                value={formData.deadline}
                onChange={handleInputChange}
                className="form-input"
                required
                disabled={creating}
              />
              <div className="text-xs text-gray-500 mt-1">
                Campaign end date and time
              </div>
            </div>
          </div>

          {/* Image URL */}
          <div className="form-group">
            <label className="form-label">
              Campaign Image URL
            </label>
            <input
              type="url"
              name="image"
              value={formData.image}
              onChange={handleInputChange}
              className="form-input"
              placeholder="https://example.com/campaign-image.jpg"
              disabled={creating}
            />
            <div className="text-xs text-gray-500 mt-1">
              Optional: Add an image to make your campaign stand out
            </div>
          </div>

          {/* Additional Details */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="form-group">
              <label className="form-label">
                Team Size
              </label>
              <input
                type="number"
                name="teamSize"
                value={formData.teamSize}
                onChange={handleInputChange}
                min="1"
                max="50"
                className="form-input"
                disabled={creating}
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                Reward Tiers
              </label>
              <input
                type="number"
                name="rewardsCount"
                value={formData.rewardsCount}
                onChange={handleInputChange}
                min="1"
                max="10"
                className="form-input"
                disabled={creating}
              />
            </div>

            <div className="form-group flex items-center mt-6">
              <input
                type="checkbox"
                name="hasVideo"
                checked={formData.hasVideo}
                onChange={handleInputChange}
                className="form-checkbox"
                disabled={creating}
              />
              <label className="form-label ml-2 mb-0">
                Includes Video
              </label>
            </div>
          </div>

          {/* AI Prediction Section */}
          <div className="border-t pt-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-800">
                  AI Funding Prediction
                </h3>
                <p className="text-sm text-gray-600">
                  Get an AI-powered estimate of your campaign's potential success
                </p>
              </div>
              <button
                type="button"
                onClick={handleGetPrediction}
                disabled={loading || creating || !formData.title || !formData.target}
                className="btn btn-purple"
              >
                {loading ? (
                  <>
                    <div className="loading-spinner-small mr-2"></div>
                    Predicting...
                  </>
                ) : (
                  'Get Prediction'
                )}
              </button>
            </div>

            {prediction && (
              <div className="ai-prediction">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center mb-4">
                  <div className="stat-box bg-purple-100">
                    <p className="stat-amount text-purple-800">
                      {typeof prediction.prediction === 'number' 
                        ? prediction.prediction.toFixed(2) 
                        : '0.00'} ETH
                    </p>
                    <p className="stat-label text-purple-600">Predicted Amount</p>
                  </div>
                  <div className="stat-box bg-purple-100">
                    <p className="stat-amount text-purple-800">
                      {prediction.confidence ? (prediction.confidence * 100).toFixed(1) : '0'}%
                    </p>
                    <p className="stat-label text-purple-600">Confidence</p>
                  </div>
                  <div className="stat-box bg-purple-100">
                    <p className="stat-amount text-purple-800">
                      {formData.target && prediction.prediction 
                        ? ((prediction.prediction / parseFloat(formData.target)) * 100).toFixed(1)
                        : '0'}%
                    </p>
                    <p className="stat-label text-purple-600">Success Probability</p>
                  </div>
                </div>
                
                {prediction.recommendations && prediction.recommendations.length > 0 && (
                  <div className="mt-4">
                    <p className="text-sm font-semibold text-purple-700 mb-2">
                      Recommendations to improve your campaign:
                    </p>
                    <ul className="text-sm text-purple-600 list-disc list-inside space-y-1">
                      {prediction.recommendations.map((rec, index) => (
                        <li key={index}>{rec}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Form Actions */}
          <div className="flex justify-end space-x-4 pt-6 border-t">
            <button
              type="button"
              onClick={onBack}
              disabled={creating}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating || !formData.title || !formData.description || !formData.target || !formData.deadline}
              className="btn btn-primary"
            >
              {creating ? (
                <>
                  <div className="loading-spinner-small mr-2"></div>
                  Creating Campaign...
                </>
              ) : (
                'Create Campaign'
              )}
            </button>
          </div>

          {/* Transaction Info */}
          {creating && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
              <div className="flex items-center">
                <div className="loading-spinner-small mr-3"></div>
                <div>
                  <p className="text-sm font-medium text-blue-800">
                    Creating campaign on blockchain...
                  </p>
                  <p className="text-xs text-blue-600 mt-1">
                    Please confirm the transaction in your wallet and wait for confirmation.
                    This may take a few moments.
                  </p>
                </div>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default CreateCampaign;