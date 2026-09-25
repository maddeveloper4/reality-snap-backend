# 🤖 AI API Specification

The **AI API** integrates OpenAI models (GPT-4o & DALL-E 3) with real estate analytical engines, MongoDB locality aggregation pipelines, and Redis caching layers. It powers property valuations, investment scores, growth forecasts, legal audits, Vastu Shastra energy compliance, rental cashflow projections, smart negotiation playbooks, neighborhood lifestyle ratings, property copywriting, real estate chat assistant, and photorealistic virtual room staging.

---

## 📌 Base Endpoint: `/api/v1/ai`

- **Authentication**:
  - **Public / Optional Auth** (`optionalAuth`): Information and analytical endpoints (`investment-score`, `growth-prediction`, `vastu-analysis`, `rental-forecast`, `neighborhood-score`, `market-trends`, `emi-calculator`, `affordability`, `recommendations`).
  - **Protected / Bearer Token Required** (`authenticate`): `POST /staging/:propertyId?`, `GET & POST /negotiation-insights`, `POST /valuation`, `POST /generate-description`, `POST /chat`, `GET /project-report/:id`.
- **Rate Limiting**:
  - `aiRateLimiter`: Applied across heavy generation and analytical endpoints (30 requests/minute).
- **Caching Layer**:
  - Analytical responses are cached via Redis (with memory fallback) using `cacheRemember` with TTLs between 12 to 24 hours.

---

## 📡 Endpoints Summary

| Method | Path | Auth | Rate Limit | Description |
|:-------|:-----|:----:|:----------:|:------------|
| `GET` | `/api/v1/ai/investment-score/:propertyId` | Public | None | Investment potential score (0–10) with multi-factor breakdown |
| `GET` | `/api/v1/ai/growth-prediction/:propertyId` | Optional | Yes | 1-year, 3-year, 5-year capital appreciation projection with key drivers |
| `GET` | `/api/v1/ai/legal-analysis/:propertyId` | Required | Yes | RERA compliance, title deed risk, encumbrance & environmental audit |
| `GET` | `/api/v1/ai/vastu-analysis/:propertyId` | Optional | Yes | Property Vastu Shastra compliance score, quadrant analysis & remedies |
| `POST` | `/api/v1/ai/vastu-analysis` | Optional | Yes | Standalone on-demand Vastu evaluation for custom floor plans & orientations |
| `GET` | `/api/v1/ai/rental-forecast/:propertyId` | Optional | Yes | Gross/net rental yields, monthly rent range & 3-year cashflow projections |
| `POST` | `/api/v1/ai/rental-forecast` | Optional | Yes | Standalone rental yield calculator with furnishing adjustments & cashflow |
| `GET` | `/api/v1/ai/neighborhood-score/:propertyId` | Public | None | Property neighborhood lifestyle, transit, safety & commute estimates |
| `GET` | `/api/v1/ai/neighborhood-score` | Public | None | Locality-level lifestyle, transit, safety & commute ratings (Query Params) |
| `POST` | `/api/v1/ai/neighborhood-score` | Public | None | Locality-level lifestyle, transit, safety & commute ratings (JSON Body) |
| `GET` | `/api/v1/ai/negotiation-insights/:propertyId` | Required | Yes | Automated property negotiation playbook, DOM calculation & anchor offers |
| `POST` | `/api/v1/ai/negotiation-insights` | Required | Yes | Deal negotiation analyzer with custom listing price, DOM & condition |
| `POST` | `/api/v1/ai/valuation` | Required | Yes | Fair market value estimate, confidence score, and price range |
| `GET` | `/api/v1/ai/market-trends` | Public | None | Average price/sq.ft, YoY appreciation, and inventory velocity |
| `POST` | `/api/v1/ai/generate-description` | Required | Yes | AI-powered listing marketing copy and highlight bullets |
| `POST` | `/api/v1/ai/chat` | Required | Yes | Context-aware conversational real estate assistant |
| `GET/POST`| `/api/v1/ai/recommendations` | Public | None | Property matching engine with suitability scoring |
| `POST` | `/api/v1/ai/staging/:propertyId?` | Required | Yes | DALL-E 3 virtual room staging with color palettes & itemized budgets |
| `GET` | `/api/v1/ai/project-report/:id` | Required | Yes | Builder track record, project viability & infrastructure connectivity |
| `GET` | `/api/v1/ai/emi-calculator` | Public | None | Monthly home loan EMI, total interest & amortized schedule |
| `GET` | `/api/v1/ai/affordability` | Public | None | 50% FOIR maximum borrowing power & property price ceiling |

---

## 📡 Detailed Request & Response Specifications

---

### 1. Get Vastu Shastra Compliance Analysis (Property-Bound)
**`GET /api/v1/ai/vastu-analysis/:propertyId`**

Evaluates property facing, entrance placement, and room quadrant alignments (*Ishanya*, *Agneya*, *Nairutya*, *Vayavya*), providing practical non-structural remedies.

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Vastu compliance analysis completed",
  "data": {
    "propertyId": "665f1a2b3c4d5e6f7a8b9c0d",
    "vastuScore": 88,
    "primaryFacing": "East",
    "complianceStatus": "Highly Auspicious",
    "directionalScores": {
      "entrance": 92,
      "kitchen": 96,
      "masterBedroom": 96,
      "livingArea": 92,
      "prayerCorner": 98
    },
    "quadrantAnalysis": {
      "northEast": "Ishan corner: Well-lit layout with positive spiritual energy and unobstructed airflow.",
      "southEast": "Agni corner: Kitchen ideally positioned for culinary energy and healthy household environment.",
      "southWest": "Nairutya corner: Master bedroom situated in optimal earth stability and grounding quadrant.",
      "northWest": "Vayu corner: Excellent cross-ventilation for living areas, balconies, and guest zones."
    },
    "doshasIdentified": [],
    "remedies": [
      "Place indoor green plants in the North-East quadrant for vitality and positive energy flow.",
      "Maintain an uncluttered foyer entrance to facilitate smooth energy circulation.",
      "Use warm brass or copper accent lighting in the South-East quadrant."
    ],
    "aiSummary": "This property exhibits highly auspicious 88/100 Vastu compliance with favorable East-facing orientation and balanced room quadrant alignments."
  }
}
```

---

### 2. Evaluate Standalone Vastu Compliance (Custom On-Demand)
**`POST /api/v1/ai/vastu-analysis`**

Allows prospective buyers, sellers, or architects to analyze any custom floor plan or orientation configuration.

#### Request Body
```json
{
  "primaryFacing": "North-East",
  "entranceDirection": "North-East",
  "kitchenDirection": "South-East",
  "masterBedroomDirection": "South-West",
  "poojaRoomDirection": "North-East",
  "toiletsDirection": "North-West",
  "balconyDirection": "East",
  "propertyType": "apartment",
  "locality": "Financial District",
  "city": "Hyderabad",
  "floorShape": "rectangular"
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Vastu compliance analysis completed",
  "data": {
    "vastuScore": 95,
    "primaryFacing": "North-East",
    "complianceStatus": "Highly Auspicious",
    "directionalScores": {
      "entrance": 96,
      "kitchen": 96,
      "masterBedroom": 96,
      "livingArea": 94,
      "prayerCorner": 98
    },
    "quadrantAnalysis": {
      "northEast": "Ishan corner: Well-lit layout with positive spiritual energy and unobstructed airflow.",
      "southEast": "Agni corner: Kitchen ideally positioned for culinary energy.",
      "southWest": "Nairutya corner: Master bedroom situated in optimal earth stability.",
      "northWest": "Vayu corner: Excellent cross-ventilation."
    },
    "doshasIdentified": [],
    "remedies": [
      "Place indoor green plants in the North-East quadrant for vitality and positive energy flow.",
      "Maintain an uncluttered foyer entrance to facilitate smooth energy circulation."
    ],
    "aiSummary": "This property exhibits highly auspicious 95/100 Vastu compliance with favorable North-East-facing orientation."
  }
}
```

---

### 3. Get Rental Yield & 3-Year Cashflow Forecast (Property-Bound)
**`GET /api/v1/ai/rental-forecast/:propertyId`**

Calculates gross and net rental yields, expected monthly rent ranges, operating expenses, and 3-year escalation cashflow projections using live MongoDB locality rental comps.

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Rental yield and cashflow forecast generated",
  "data": {
    "propertyId": "665f1a2b3c4d5e6f7a8b9c0d",
    "price": 25000000,
    "locality": "Gachibowli",
    "city": "Hyderabad",
    "grossAnnualRent": 1100000,
    "grossRentalYieldPercentage": 4.4,
    "netRentalYieldPercentage": 3.7,
    "estimatedMonthlyRent": 91667,
    "rentRange": {
      "min": 84334,
      "max": 99000
    },
    "threeYearCashflowForecast": [
      { "year": 1, "projectedMonthlyRent": 97625, "annualGrossRent": 1171500, "expectedYield": 4.7 },
      { "year": 2, "projectedMonthlyRent": 104459, "annualGrossRent": 1253508, "expectedYield": 5.0 },
      { "year": 3, "projectedMonthlyRent": 112293, "annualGrossRent": 1347516, "expectedYield": 5.4 }
    ],
    "tenantDemandScore": 8.7,
    "targetTenantProfile": "3 BHK high-demand demographic: IT/Tech executives, corporate families, and multinational professionals in Gachibowli.",
    "vacancyRiskScore": "Low (estimated 15-20 days average turnover in this locality)",
    "monthlyMaintenanceEst": 6475,
    "netOperatingIncomeAnnual": 923500
  }
}
```

---

### 4. Calculate Standalone Rental Yield & Cashflow (Custom Deal Analyzer)
**`POST /api/v1/ai/rental-forecast`**

Enables real estate investors to forecast rental returns for unlisted prospective purchases.

#### Request Body
```json
{
  "price": 18000000,
  "areaSqFt": 2200,
  "locality": "Gachibowli",
  "city": "Hyderabad",
  "bedrooms": 3,
  "furnishing": "fully-furnished",
  "propertyType": "apartment"
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Rental yield and cashflow forecast generated",
  "data": {
    "price": 18000000,
    "locality": "Gachibowli",
    "city": "Hyderabad",
    "grossAnnualRent": 990000,
    "grossRentalYieldPercentage": 5.5,
    "netRentalYieldPercentage": 4.6,
    "estimatedMonthlyRent": 82500,
    "rentRange": {
      "min": 75900,
      "max": 89100
    },
    "threeYearCashflowForecast": [
      { "year": 1, "projectedMonthlyRent": 87863, "annualGrossRent": 1054356, "expectedYield": 5.9 },
      { "year": 2, "projectedMonthlyRent": 94013, "annualGrossRent": 1128156, "expectedYield": 6.3 },
      { "year": 3, "projectedMonthlyRent": 101064, "annualGrossRent": 1212768, "expectedYield": 6.7 }
    ],
    "tenantDemandScore": 8.7,
    "targetTenantProfile": "3 BHK high-demand demographic: IT/Tech executives, corporate families in Gachibowli.",
    "vacancyRiskScore": "Low (estimated 15-20 days average turnover in this locality)",
    "monthlyMaintenanceEst": 7700,
    "netOperatingIncomeAnnual": 828200
  }
}
```

---

### 5. Get Property Negotiation Insights (1-Click Automated Playbook)
**`GET /api/v1/ai/negotiation-insights/:propertyId`**

Automatically fetches property listing details, derives **Days on Market (DOM)** from creation/relist timestamps, checks micro-market comps in MongoDB, and generates strategic negotiation targets.

- **Authentication**: Bearer Token required (`Authorization: Bearer <token>`)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Smart negotiation insights generated",
  "data": {
    "listingPrice": 25000000,
    "fairMarketValue": 24000000,
    "recommendedInitialOffer": 23250000,
    "targetClosingPrice": 24037500,
    "maximumWalkawayPrice": 24500000,
    "potentialSavings": 1750000,
    "discountPercentage": 7.0,
    "sellerMotivationIndex": "Moderate",
    "daysOnMarket": 62,
    "negotiationTactics": [
      "Leverage the 62 days on market to justify an initial opening offer at ₹2,32,50,000",
      "Propose seller absorbs 50% of the state registration & stamp duty charges or includes interior fixtures",
      "Cite recent registered comparable transactions in the immediate locality micro-market",
      "Condition offer on clean title verification and rapid 15-to-21-day escrow closing readiness"
    ],
    "nonPriceConcessions": [
      "Covered parking slot included at zero additional surcharge",
      "Retention of premium modular kitchen fittings and electrical appliances",
      "Sharing of title transfer fees and society move-in charges",
      "Immediate possession window with penalty-backed milestone schedule"
    ],
    "localityContext": "Properties in Gachibowli, Hyderabad typically negotiate within 3.5% to 7.5% of initial listing price.",
    "microMarketLocalityAvgPerSqFt": 7450
  }
}
```

---

### 6. Analyze Deal Negotiation Insights (Custom Input)
**`POST /api/v1/ai/negotiation-insights`**

- **Authentication**: Bearer Token required (`Authorization: Bearer <token>`)

#### Request Body
```json
{
  "listingPrice": 25000000,
  "locality": "Gachibowli",
  "city": "Hyderabad",
  "daysOnMarket": 60,
  "conditionRating": 4,
  "propertyType": "apartment"
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Smart negotiation insights generated",
  "data": {
    "listingPrice": 25000000,
    "fairMarketValue": 24000000,
    "recommendedInitialOffer": 23250000,
    "targetClosingPrice": 24037500,
    "maximumWalkawayPrice": 24500000,
    "potentialSavings": 1750000,
    "discountPercentage": 7.0,
    "sellerMotivationIndex": "Moderate",
    "daysOnMarket": 60,
    "negotiationTactics": [
      "Leverage the 60 days on market to justify an initial opening offer at ₹2,32,50,000",
      "Propose seller absorbs 50% of the state registration & stamp duty charges",
      "Cite recent registered comparable transactions in Gachibowli",
      "Condition offer on clean title verification and rapid closing"
    ],
    "nonPriceConcessions": [
      "Covered parking slot included at zero additional surcharge",
      "Retention of premium modular kitchen fittings"
    ],
    "localityContext": "Properties in Gachibowli, Hyderabad typically negotiate within 3.5% to 7.5% of initial listing price."
  }
}
```

---

### 7. Get Neighborhood Score (Property-Bound & Locality-Level)
- **`GET /api/v1/ai/neighborhood-score/:propertyId`**
- **`GET /api/v1/ai/neighborhood-score?locality=Gachibowli&city=Hyderabad`**
- **`POST /api/v1/ai/neighborhood-score`**

Evaluates Safety, Transit, Schools, Healthcare, Greenery/AQI, and Commercial Proximity with peak-hour commute duration estimates and live MongoDB locality density metrics.

#### Request Body (for `POST`)
```json
{
  "locality": "Gachibowli",
  "city": "Hyderabad",
  "propertyType": "apartment"
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Neighborhood lifestyle and safety score retrieved",
  "data": {
    "locality": "Gachibowli",
    "city": "Hyderabad",
    "overallLifestyleScore": 8.9,
    "safetyScore": 9.2,
    "transitConnectivity": 8.8,
    "greeneryAndAirQuality": 7.6,
    "schoolsAndHealthcare": 9.1,
    "commercialHubProximity": 9.5,
    "commuteEstimates": {
      "toAirport": "30-35 mins (via ORR)",
      "toNearestMetro": "8 mins (Raidurg Metro)",
      "toTechHub": "5 mins (Financial District / DLF Cybercity)"
    },
    "keyHighlights": [
      "Seamless Outer Ring Road (ORR) access connecting directly to RGI Airport",
      "High concentration of international schools (Oakridge, Chirec) and super-specialty hospitals (Continental, Care) within 4 km",
      "Vibrant high-street dining, retail, and sports complexes (Gachibowli Stadium)",
      "Continuous municipal surveillance and active gated community security networks"
    ],
    "localityMarketStats": {
      "activeListingsCount": 42,
      "averagePricePerSqFt": 7450
    }
  }
}
```

---

### 8. Virtual Room Staging with Multi-Style Palettes (`POST /api/v1/ai/staging/:propertyId?`)

Generates a photorealistic staged photograph with curated interior design color palettes and itemized furniture cost estimates.

- **Authentication**: Bearer Token required (`Authorization: Bearer <token>`)

#### Request Body
```json
{
  "roomDescription": "Spacious master bedroom with floor to ceiling glass windows",
  "roomType": "master_bedroom",
  "style": "contemporary_indian",
  "furnishingLevel": "fully_furnished"
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Staging image generated successfully",
  "data": {
    "url": "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80",
    "stagedImageUrl": "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80",
    "propertyId": "665f1a2b3c4d5e6f7a8b9c0d",
    "roomType": "master_bedroom",
    "style": "contemporary_indian",
    "furnishingLevel": "fully_furnished",
    "colorPalette": {
      "name": "Royal Heritage Ochre",
      "colors": ["#F5E6CA", "#8B4513", "#D4AF37", "#2D5A27"]
    },
    "suggestedFurniture": [
      { "item": "King Size Upholstered Platform Bed", "category": "Bedding", "estimatedCost": 55000 },
      { "item": "Orthopedic Memory Foam Mattress", "category": "Bedding", "estimatedCost": 32000 },
      { "item": "Dual Floating Nightstands", "category": "Storage", "estimatedCost": 14000 },
      { "item": "Blackout Velvet Drapes", "category": "Decor", "estimatedCost": 12000 }
    ],
    "estimatedBudgetRange": {
      "min": 96050,
      "max": 141250,
      "currency": "INR"
    }
  }
}
```

---

### 9. Context-Aware Interactive Real Estate AI Chat Assistant (`POST /api/v1/ai/chat`)

- **Authentication**: Bearer Token required (`Authorization: Bearer <token>`)

#### Request Body
```json
{
  "message": "What is the expected capital growth for a 3 BHK in Gachibowli over the next 5 years?",
  "history": [
    { "role": "user", "content": "Hello, I am interested in Hyderabad properties." },
    { "role": "assistant", "content": "Welcome! I can provide investment projections, legal analysis, and pricing trends." }
  ],
  "propertyId": "665f1a2b3c4d5e6f7a8b9c0d"
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "AI Assistant response generated",
  "data": {
    "reply": "Gachibowli properties have shown an annual price appreciation of 10-14% YoY driven by the Financial District expansion and upcoming metro phase connectivity. For a 3 BHK, 5-year capital appreciation is projected between 42% and 55%.",
    "suggestions": [
      "Calculate home loan EMI for ₹2.5 Cr",
      "Show Vastu compliance for this villa",
      "Compare with Madhapur micro-market"
    ]
  }
}
```

---

### 10. Financial Calculators (EMI & Affordability)
- **`GET /api/v1/ai/emi-calculator?principal=8000000&rateOfInterest=8.5&tenureYears=20`**
- **`GET /api/v1/ai/affordability?monthlyIncome=200000&existingEmi=20000&downPayment=2000000&rateOfInterest=8.5&tenureYears=20`**

#### Response `200 OK` (EMI Calculator)
```json
{
  "success": true,
  "statusCode": 200,
  "message": "EMI calculation completed",
  "data": {
    "monthlyEmi": 69426,
    "principalAmount": 8000000,
    "totalInterest": 8662240,
    "totalPayment": 16662240,
    "tenureMonths": 240
  }
}
```
