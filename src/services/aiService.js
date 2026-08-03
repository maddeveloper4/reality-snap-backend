const OpenAI = require('openai');

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const calculateInvestmentScore = async (property) => {
  const prompt = `Analyze this Indian real estate property and provide an investment score (1-10) with detailed breakdown.

Property Details:
- Type: ${property.propertyType}, Sub-type: ${property.propertySubType}
- Location: ${property.address.locality}, ${property.address.city}, ${property.address.state}
- Price: ₹${property.price.toLocaleString('en-IN')}, Size: ${property.size} ${property.sizeUnit}
- Price/sqft: ₹${property.pricePerSqFt}
- Age: ${property.age}, Possession: ${property.possessionStatus}
- Bedrooms: ${property.bedrooms}, Furnishing: ${property.furnishing}

Score these factors (each 1-10):
1. Rental Yield Potential
2. Capital Appreciation Potential
3. Proximity to Employment/Transit (based on locality)
4. Infrastructure Development
5. Demand vs Supply

Return a JSON object with: overall (weighted average), rentalYield, capitalAppreciation, proximityScore, infrastructureScore, demandSupplyScore, details (2-3 sentence summary).`;

  const response = await openai.chat.completions.create({
    model: process.env.OPENAI_MODEL || 'gpt-4o',
    messages: [
      { role: 'system', content: 'You are an Indian real estate investment analyst. Return only valid JSON.' },
      { role: 'user', content: prompt },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.3,
  });

  return JSON.parse(response.choices[0].message.content);
};

const generateGrowthPrediction = async (property) => {
  const prompt = `Predict real estate price growth for this Indian locality and provide forecasts.

Location: ${property.address.locality}, ${property.address.city}, ${property.address.state}
Current Price/sqft: ₹${property.pricePerSqFt}
Property Type: ${property.propertyType}

Provide growth predictions as JSON:
{
  "oneYear": { "percentage": <number>, "confidence": <0-1> },
  "threeYear": { "percentage": <number>, "confidence": <0-1> },
  "fiveYear": { "percentage": <number>, "confidence": <0-1> },
  "drivers": ["key driver 1", "key driver 2", "key driver 3"]
}

Base predictions on typical Indian real estate market trends for this type of locality.`;

  const response = await openai.chat.completions.create({
    model: process.env.OPENAI_MODEL || 'gpt-4o',
    messages: [
      { role: 'system', content: 'You are an Indian real estate market analyst. Return only valid JSON.' },
      { role: 'user', content: prompt },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.3,
  });

  return JSON.parse(response.choices[0].message.content);
};

const analyzeLegalRisks = async (property) => {
  const prompt = `Analyze potential legal and compliance aspects for this Indian property listing.

Property: ${property.title}
Location: ${property.address.locality}, ${property.address.city}, ${property.address.state}
Type: ${property.propertyType}, Sub-type: ${property.propertySubType}
RERA Number: ${property.reraNumber || 'Not provided'}
Age: ${property.age}

Provide analysis as JSON:
{
  "reraCompliant": <boolean>,
  "titleRisk": "low|medium|high",
  "encumbranceFlags": ["flag1", ...],
  "environmentalFlags": ["flag1", ...],
  "details": "2-3 sentence summary"
}`;

  const response = await openai.chat.completions.create({
    model: process.env.OPENAI_MODEL || 'gpt-4o',
    messages: [
      { role: 'system', content: 'You are an Indian real estate legal analyst. Return only valid JSON.' },
      { role: 'user', content: prompt },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.3,
  });

  return JSON.parse(response.choices[0].message.content);
};

const generateStagingImage = async (roomDescription, style = 'modern') => {
  const response = await openai.images.generate({
    model: 'dall-e-3',
    prompt: `Professional real estate staging photo of a ${roomDescription}, styled in ${style} Indian interior design. Photorealistic, well-lit, magazine quality. Show furnished room with tasteful decor.`,
    n: 1,
    size: '1024x1024',
    quality: 'standard',
  });

  return response.data[0].url;
};

const getSmartRecommendations = async (userPreferences, recentViews) => {
  const prompt = `Based on this Indian real estate buyer's preferences and recent activity, suggest what types of properties to recommend.

Preferences: ${JSON.stringify(userPreferences)}
Recent Views: ${JSON.stringify(recentViews.slice(0, 5).map((p) => ({ type: p.propertyType, price: p.price, city: p.address?.city, bedrooms: p.bedrooms })))}

Return JSON: { "recommendationCriteria": { "propertyTypes": [], "priceRange": { "min": 0, "max": 0 }, "cities": [], "bedrooms": [], "keywords": [] }, "reasoning": "brief explanation" }`;

  const response = await openai.chat.completions.create({
    model: process.env.OPENAI_MODEL || 'gpt-4o',
    messages: [
      { role: 'system', content: 'You are a real estate recommendation engine. Return only valid JSON.' },
      { role: 'user', content: prompt },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.5,
  });

  return JSON.parse(response.choices[0].message.content);
};

const generateProjectReport = async (project) => {
  const prompt = `Generate an investment report for this Indian real estate project.

Project: ${project.name}
Builder: ${project.builder?.companyName || 'Unknown'}
Location: ${project.address.locality}, ${project.address.city}
Type: ${project.propertyType}
Price Range: ₹${project.priceRange.min.toLocaleString('en-IN')} - ₹${project.priceRange.max.toLocaleString('en-IN')}
Status: ${project.status}
RERA: ${project.reraNumber || 'Not provided'}

Return JSON:
{
  "investmentScore": <1-10>,
  "growthPotential": "description",
  "riskFactors": ["risk1", ...],
  "highlights": ["highlight1", ...]
}`;

  const response = await openai.chat.completions.create({
    model: process.env.OPENAI_MODEL || 'gpt-4o',
    messages: [
      { role: 'system', content: 'You are an Indian real estate investment analyst. Return only valid JSON.' },
      { role: 'user', content: prompt },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.3,
  });

  return JSON.parse(response.choices[0].message.content);
};

module.exports = {
  calculateInvestmentScore,
  generateGrowthPrediction,
  analyzeLegalRisks,
  generateStagingImage,
  getSmartRecommendations,
  generateProjectReport,
};
