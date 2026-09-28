import mongoose from 'mongoose';
import { AIService } from './src/modules/ai/ai.service';
import { config } from './src/config';
import dotenv from 'dotenv';

dotenv.config();

async function runTests() {
  console.log('--- Checking AI Configuration ---');
  if (!config.openrouter?.apiKey) {
    console.error('ERROR: OpenRouter API Key is missing in your environment configuration.');
    console.log('Please set OPENROUTER_API_KEY in your .env file.');
  } else {
    console.log('OpenRouter API Key found.');
  }

  // Connect to MongoDB if required by some services (e.g. Valuation fallback, recommendations)
  try {
    if (config.mongo?.uri) {
      await mongoose.connect(config.mongo.uri);
      console.log('Connected to MongoDB');
    }
  } catch (err) {
    console.log('Warning: Could not connect to MongoDB. Some tests might rely on fallbacks.');
  }

  const mockProperty = {
    title: 'Test Luxury Apartment',
    propertyType: 'apartment',
    price: 15000000,
    size: 2000,
    sizeUnit: 'sqft',
    pricePerSqFt: 7500,
    address: {
      locality: 'Gachibowli',
      city: 'Hyderabad',
      state: 'Telangana',
    },
    features: {
      bedrooms: 3,
      furnishing: 'fully-furnished',
    }
  };

  console.log('\n--- Testing AI Endpoints ---');

  // 1. Investment Score
  try {
    console.log('\n1. Testing Investment Score...');
    const investmentScore = await AIService.calculateInvestmentScore(mockProperty);
    console.log('Result:', JSON.stringify(investmentScore, null, 2));
    if (investmentScore?.score === 0) {
      console.warn('⚠️ Warning: Returned fallback (0) for Investment Score. AI call failed.');
    } else {
      console.log('✅ Success: AI Investment Score calculated.');
    }
  } catch (err: any) {
    console.error('❌ Error testing Investment Score:', err.message);
  }

  // 2. Growth Prediction
  try {
    console.log('\n2. Testing Growth Prediction...');
    const growthPrediction = await AIService.generateGrowthPrediction(mockProperty);
    console.log('Result:', JSON.stringify(growthPrediction, null, 2));
    if (growthPrediction?.oneYearValue === 0) {
      console.warn('⚠️ Warning: Returned fallback (0) for Growth Prediction. AI call failed.');
    } else {
      console.log('✅ Success: AI Growth Prediction calculated.');
    }
  } catch (err: any) {
    console.error('❌ Error testing Growth Prediction:', err.message);
  }

  // 3. Legal Risks
  try {
    console.log('\n3. Testing Legal Risks...');
    const legalRisks = await AIService.analyzeLegalRisks(mockProperty);
    console.log('Result:', JSON.stringify(legalRisks, null, 2));
    if (legalRisks?.titleRisk === 'unknown') {
      console.warn('⚠️ Warning: Returned fallback for Legal Risks. AI call failed.');
    } else {
      console.log('✅ Success: AI Legal Risks analyzed.');
    }
  } catch (err: any) {
    console.error('❌ Error testing Legal Risks:', err.message);
  }

  // 4. Market Trends
  try {
    console.log('\n4. Testing Market Trends...');
    const marketTrends = await AIService.getMarketTrends('Gachibowli', 'Hyderabad');
    console.log('Result:', JSON.stringify(marketTrends, null, 2));
    if (marketTrends?.quarterlyGrowthPercentage === 0) {
      console.warn('⚠️ Warning: Returned fallback (0) for Market Trends. AI call failed.');
    } else {
      console.log('✅ Success: AI Market Trends retrieved.');
    }
  } catch (err: any) {
    console.error('❌ Error testing Market Trends:', err.message);
  }

  // Disconnect mongo if connected
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  console.log('\n--- AI Tests Completed ---');
}

runTests();
