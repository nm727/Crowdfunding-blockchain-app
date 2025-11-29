import axios from 'axios';
import { AI_PREDICTION_API } from '../config';

export const predictFunding = async (campaignData) => {
  try {
    const response = await axios.post(AI_PREDICTION_API, {
      title: campaignData.title,
      description: campaignData.description,
      target: campaignData.target,
      category: campaignData.category,
      duration: campaignData.duration,
      hasVideo: campaignData.hasVideo,
      hasSocialProof: campaignData.hasSocialProof,
      teamSize: campaignData.teamSize,
      rewardsCount: campaignData.rewardsCount
    });
    
    return {
      success: true,
      prediction: response.data.predicted_amount,
      confidence: response.data.confidence_score,
      recommendations: response.data.recommendations
    };
  } catch (error) {
    console.error('AI Prediction error:', error);
    return {
      success: false,
      prediction: null,
      error: 'Failed to get prediction'
    };
  }
};
