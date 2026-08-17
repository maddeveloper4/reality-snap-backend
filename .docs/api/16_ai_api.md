# 🤖 AI API Specification

The AI API leverages OpenAI models (GPT-4o & DALL-E 3) alongside real estate analytical algorithms and Redis caching to generate smart property valuations, investment potential scores, 5-year growth predictions, legal analysis summaries, AI property descriptions, interactive real estate AI assistant chat, smart property recommendations, virtual room staging, and financial loan calculators.

---

## 📌 Base Endpoint: `/api/v1/ai`

---

### 1. Get Property Investment Score
Calculates an AI investment potential score (0-10) based on location trends, rental yield, capital appreciation, infrastructure development, and demand-supply dynamics. Results are cached in Redis for 24 hours.

- **Method**: `GET`
- **Path**: `/api/v1/ai/investment-score/:propertyId`
- **Authentication**: None Required
- **Path Params**:
  - `propertyId` (string, required): Valid MongoDB ObjectId of property listing

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Investment score calculated",
  "data": {
    "overall": 8.2,
    "rentalYield": 7.5,
    "capitalAppreciation": 8.8,
    "proximityScore": 8.5,
    "infrastructureScore": 8.0,
    "demandSupplyScore": 8.2,
    "details": "Heuristic score for Luxury 3 BHK Flat in Hyderabad. Strong rental yield potential and infrastructure growth."
  }
}
```

---

### 2. Get Price Growth Prediction
Projects 1-year, 3-year, and 5-year capital appreciation rates and identifies top growth drivers for a property's locality. Results are cached in Redis for 24 hours.

- **Method**: `GET`
- **Path**: `/api/v1/ai/growth-prediction/:propertyId`
- **Authentication**: None Required
- **Path Params**:
  - `propertyId` (string, required): Valid MongoDB ObjectId of property listing

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Growth prediction generated",
  "data": {
    "oneYear": { "percentage": 7.5, "confidence": 0.85 },
    "threeYear": { "percentage": 24.0, "confidence": 0.8 },
    "fiveYear": { "percentage": 45.0, "confidence": 0.75 },
    "drivers": [
      "Upcoming metro connectivity extension",
      "High demand for residential hubs nearby",
      "Commercial tech-park expansion"
    ]
  }
}
```

---

### 3. Get Legal Risk & Compliance Analysis
Performs automated scan of legal documents, RERA compliance status, title deeds, encumbrances, and environmental clearances. Results are cached in Redis for 24 hours.

- **Method**: `GET`
- **Path**: `/api/v1/ai/legal-analysis/:propertyId`
- **Authentication**: None Required
- **Path Params**:
  - `propertyId` (string, required): Valid MongoDB ObjectId of property listing

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Legal analysis completed",
  "data": {
    "reraCompliant": true,
    "titleRisk": "low",
    "encumbranceFlags": [],
    "environmentalFlags": [],
    "details": "Property has valid RERA registration. Low title risk indicated."
  }
}
```

---

### 4. Predict Property Valuation
Estimates current fair market value, minimum/maximum valuation range, price per sq.ft., confidence score, and market demand for specified property parameters. Results are cached in Redis for 12 hours.

- **Method**: `POST`
- **Path**: `/api/v1/ai/valuation`
- **Authentication**: None Required

#### Request Body
```json
{
  "locality": "Gachibowli",
  "city": "Hyderabad",
  "areaSqFt": 1850,
  "bedrooms": 3,
  "propertyType": "apartment"
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Property valuation calculated successfully",
  "data": {
    "estimatedPrice": 12025000,
    "minEstimatedPrice": 11063000,
    "maxEstimatedPrice": 12987000,
    "pricePerSqFt": 6500,
    "confidenceScore": 0.88,
    "marketDemand": "High",
    "valuationSummary": "Estimated property value for 1850 sq.ft apartment in Gachibowli, Hyderabad."
  }
}
```

---

### 5. Get Locality Market Trends
Retrieves historical price trends per sq.ft., YoY/quarterly growth percentages, rental yield stats, and key market insights. Results are cached in Redis for 12 hours.

- **Method**: `GET`
- **Path**: `/api/v1/ai/market-trends`
- **Authentication**: None Required
- **Query Params**:
  - `locality` (string, required): Locality name (e.g. `Gachibowli`)
  - `city` (string, optional): City name (default: `Hyderabad`)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Market trends retrieved successfully",
  "data": {
    "locality": "Gachibowli",
    "city": "Hyderabad",
    "averagePricePerSqFt": 7200,
    "yoyGrowthPercentage": 12.4,
    "quarterlyGrowthPercentage": 3.1,
    "rentalYieldPercentage": 4.2,
    "topDemandPropertyType": "3 BHK Apartment",
    "historicalTrends": [
      { "year": "2023", "pricePerSqFt": 5800 },
      { "year": "2024", "pricePerSqFt": 6400 },
      { "year": "2025", "pricePerSqFt": 6900 },
      { "year": "2026", "pricePerSqFt": 7200 }
    ],
    "insights": [
      "High buyer interest driven by IT corridor expansion",
      "Rental rates increased by 8% over last 12 months"
    ]
  }
}
```

---

### 6. Generate AI Property Description
Generates polished, marketing copy and key feature highlights for property listings.

- **Method**: `POST`
- **Path**: `/api/v1/ai/generate-description`
- **Authentication**: None Required

#### Request Body
```json
{
  "title": "3 BHK Flat in Gachibowli",
  "propertyType": "apartment",
  "locality": "Gachibowli",
  "city": "Hyderabad",
  "bedrooms": 3,
  "amenities": ["Swimming Pool", "Gym", "Clubhouse"]
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Property description generated successfully",
  "data": {
    "title": "3 BHK Flat in Gachibowli",
    "description": "Spacious 3 BHK apartment located in Gachibowli, Hyderabad. Features modern amenities, excellent connectivity, and high quality construction.",
    "highlights": [
      "Prime location in Gachibowli",
      "Excellent natural lighting & ventilation",
      "24/7 Security and Power Backup"
    ]
  }
}
```

---

### 7. Interactive Real Estate AI Assistant Chat
Provides context-aware conversational real estate advice, legal guidance, and market insights. Accepts conversation history and optional `propertyId` context.

- **Method**: `POST`
- **Path**: `/api/v1/ai/chat`
- **Authentication**: None Required

#### Request Body
```json
{
  "message": "What legal documents should I check before buying a flat in Hyderabad?",
  "history": [],
  "propertyId": "650000000000000000000002"
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "AI Assistant response generated",
  "data": {
    "reply": "Before purchasing, ensure you verify: 1. RERA registration certificate, 2. Encumbrance Certificate (EC), 3. Title deed continuity, 4. Approved building plan approval from GHMC/HMDA.",
    "suggestions": [
      "How do I check RERA verification online?",
      "Calculate home loan EMI for this budget",
      "What is the current price per sq.ft in Gachibowli?"
    ]
  }
}
```

---

### 8. Get Smart AI Property Recommendations
Ranks and recommends properties matching user criteria, budget, locality, and property specifications with AI suitability reasoning scores.

- **Method**: `POST`
- **Path**: `/api/v1/ai/recommendations`
- **Authentication**: None Required

#### Request Body
```json
{
  "city": "Hyderabad",
  "locality": "Gachibowli",
  "budget": 15000000,
  "propertyType": "apartment",
  "bedrooms": 3,
  "limit": 5
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "AI property recommendations generated",
  "data": {
    "totalMatchCount": 1,
    "criteria": {
      "city": "Hyderabad",
      "locality": "Gachibowli",
      "budget": 15000000,
      "propertyType": "apartment",
      "bedrooms": 3,
      "limit": 5
    },
    "recommendations": [
      {
        "property": {
          "_id": "650000000000000000000002",
          "title": "Luxury 3 BHK Flat in Gachibowli",
          "price": 12000000,
          "propertyType": "apartment"
        },
        "suitabilityScore": 9.8,
        "aiReasoning": "Matches target apartment profile in Gachibowli within specified budget range. High rental & growth potential."
      }
    ]
  }
}
```

---

### 9. Generate AI Virtual Room Staging
Generates photorealistic virtual staging images of empty interior spaces using DALL-E 3 models. Optionally attaches generated staging image to target property record.

- **Method**: `POST`
- **Path**: `/api/v1/ai/staging/:propertyId?`
- **Authentication**: Bearer Token Required
- **Path Params**:
  - `propertyId` (string, optional): Property ID to attach staging image to

#### Request Body
```json
{
  "roomDescription": "Empty living room with large glass windows overlooking city skyline",
  "style": "modern_luxury"
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Staging image generated",
  "data": {
    "url": "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80",
    "roomType": "Empty living room with large glass windows overlooking city skyline",
    "style": "modern_luxury",
    "isAiGenerated": true
  }
}
```

---

### 10. Calculate Home Loan EMI
Calculates exact monthly EMI, principal amount, total interest payable, and total loan payment.

- **Method**: `GET`
- **Path**: `/api/v1/ai/emi-calculator`
- **Authentication**: None Required
- **Query Params**:
  - `principal` (number, required): Loan amount in INR
  - `rateOfInterest` (number, required): Annual interest rate %
  - `tenureYears` (number, required): Loan tenure in years

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "EMI calculation completed",
  "data": {
    "monthlyEmi": 69426,
    "principalAmount": 8000000,
    "totalInterest": 8662234,
    "totalPayment": 16662234,
    "tenureMonths": 240
  }
}
```

---

### 11. Calculate Home Affordability
Calculates maximum eligible property purchase price, eligible loan amount, and monthly EMI based on monthly income, existing EMIs, and down payment.

- **Method**: `GET`
- **Path**: `/api/v1/ai/affordability`
- **Authentication**: None Required
- **Query Params**:
  - `monthlyIncome` (number, required): Gross monthly income
  - `existingEmi` (number, optional): Existing monthly EMI obligations
  - `downPayment` (number, optional): Down payment capital
  - `rateOfInterest` (number, optional): Interest rate % (default: 8.5)
  - `tenureYears` (number, optional): Loan tenure (default: 20)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Affordability calculation completed",
  "data": {
    "maxPropertyPrice": 11221764,
    "maxEligibleLoan": 9221764,
    "maxMonthlyEmi": 80000,
    "downPayment": 2000000,
    "tenureYears": 20,
    "rateOfInterest": 8.5
  }
}
```
