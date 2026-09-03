# 🤖 AI API Specification

The **AI API** leverages OpenAI models (GPT-4o & DALL-E 3) alongside real estate analytical algorithms and Redis caching to generate smart property valuations, investment potential scores, 5-year growth predictions, legal compliance audits, Vastu Shastra directional alignment analysis, 3-year rental yield & cashflow forecasts, smart deal negotiation offer insights, neighborhood lifestyle & safety ratings, AI property copywriting, interactive conversational assistant, and multi-style virtual room staging with color palettes and itemized furniture budgets.

---

## 📌 Base Endpoint: `/api/v1/ai`

- **Authentication**: Public for informational queries; Bearer Token required for virtual staging generation (`POST /api/v1/ai/staging/:propertyId?`).
- **Rate Limit**: Write Rate Limiter (30 requests/minute) for heavy generation endpoints; Standard Rate Limiter for cached analytical endpoints.

---

## 📡 Endpoints Summary

| Method | Path | Description |
|:-------|:-----|:------------|
| `GET` | `/api/v1/ai/investment-score/:propertyId` | Investment score (0-10) with rental, capital, and infrastructure breakdown |
| `GET` | `/api/v1/ai/growth-prediction/:propertyId` | 1-year, 3-year, 5-year projected capital appreciation with growth drivers |
| `GET` | `/api/v1/ai/legal-analysis/:propertyId` | RERA compliance, title deed risk, encumbrance & environmental audit |
| `GET` | `/api/v1/ai/vastu-analysis/:propertyId` | Vastu Shastra directional alignment score, quadrant analysis, and remedies |
| `GET` | `/api/v1/ai/rental-forecast/:propertyId` | Gross/net rental yields, monthly rent range, and 3-year cashflow projections |
| `GET` | `/api/v1/ai/neighborhood-score/:propertyId` | Property neighborhood lifestyle, transit, safety & school ratings |
| `GET/POST` | `/api/v1/ai/neighborhood-score` | Locality-level lifestyle, transit, safety & school ratings (query or JSON body) |
| `POST` | `/api/v1/ai/negotiation-insights` | Target initial offer price, maximum walkaway price, and leverage tactics |
| `POST` | `/api/v1/ai/valuation` | Fair market value estimate, price range, and confidence score |
| `GET` | `/api/v1/ai/market-trends` | Average sq.ft rates, YoY appreciation, and inventory velocity |
| `POST` | `/api/v1/ai/generate-description` | High-converting marketing copy and highlight bullets |
| `POST` | `/api/v1/ai/chat` | Context-aware interactive real estate AI assistant |
| `GET/POST` | `/api/v1/ai/recommendations` | Smart AI property matching recommendations with suitability scores |
| `POST` | `/api/v1/ai/staging/:propertyId?` | Virtual staging photo generation with interior palettes and furniture estimates |
| `GET` | `/api/v1/ai/project-report/:id` | Builder track record, project viability, and infrastructure connectivity |
| `GET` | `/api/v1/ai/emi-calculator` | Monthly home loan EMI, total interest, and amortized repayment |
| `GET` | `/api/v1/ai/affordability` | 50% FOIR maximum borrowing power and property price ceiling |

---

## 📡 Detailed Request & Response Specifications

### 1. Get Vastu Shastra Compliance Analysis (`GET /api/v1/ai/vastu-analysis/:propertyId`)

Analyzes property facing, entrance placement, and room quadrant alignments (Ishan, Agni, Nairutya, Vayu), providing practical non-structural remedies.

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Vastu compliance analysis completed",
  "data": {
    "propertyId": "66c4598...01",
    "vastuScore": 88,
    "primaryFacing": "East",
    "complianceStatus": "Highly Auspicious",
    "directionalScores": {
      "entrance": 90,
      "kitchen": 85,
      "masterBedroom": 88,
      "livingArea": 89,
      "prayerCorner": 92
    },
    "quadrantAnalysis": {
      "northEast": "Ishan corner: Well-lit, open layout attracts positive energy and prosperity.",
      "southEast": "Agni corner: Kitchen ideally positioned for healthy culinary environment.",
      "southWest": "Nairutya corner: Master bedroom situated in optimal stability quadrant.",
      "northWest": "Vayu corner: Excellent airflow and guest room/balcony ventilation."
    },
    "remedies": [
      "Place indoor green plants in the North-East corner for enhanced vitality",
      "Use warm brass or copper accent lighting in the South-East quadrant",
      "Maintain uncluttered foyer entrance to optimize positive energy flow"
    ],
    "aiSummary": "This property exhibits excellent 88/100 Vastu compliance with favorable East-facing orientation."
  }
}
```

---

### 2. Get Rental Yield & 3-Year Cashflow Forecast (`GET /api/v1/ai/rental-forecast/:propertyId`)

Calculates gross and net rental yields, expected monthly rent ranges, and 3-year cashflow projections.

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Rental yield and cashflow forecast generated",
  "data": {
    "propertyId": "66c4598...01",
    "price": 25000000,
    "locality": "Gachibowli",
    "city": "Hyderabad",
    "grossAnnualRent": 1050000,
    "grossRentalYieldPercentage": 4.2,
    "netRentalYieldPercentage": 3.7,
    "estimatedMonthlyRent": 87500,
    "rentRange": {
      "min": 80500,
      "max": 94500
    },
    "threeYearCashflowForecast": [
      { "year": 1, "projectedMonthlyRent": 93625, "annualGrossRent": 1123500, "expectedYield": 4.5 },
      { "year": 2, "projectedMonthlyRent": 100647, "annualGrossRent": 1207764, "expectedYield": 4.8 },
      { "year": 3, "projectedMonthlyRent": 108699, "annualGrossRent": 1304388, "expectedYield": 5.2 }
    ],
    "tenantDemandScore": 8.6,
    "targetTenantProfile": "3 BHK high-demand demographic: IT/Tech executives, corporate families, and multinational professionals in Gachibowli.",
    "vacancyRiskScore": "Low (estimated 15-20 days average turnover in this locality)"
  }
}
```

---

### 3. Smart Deal Negotiation & Target Offer Insights (`POST /api/v1/ai/negotiation-insights`)

Analyzes days on market, listing price vs micro-market comps, calculating target opening offers and negotiation leverage points.

#### Request Body
```json
{
  "listingPrice": 25000000,
  "locality": "Gachibowli",
  "city": "Hyderabad",
  "daysOnMarket": 60,
  "conditionRating": 4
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
    "recommendedInitialOffer": 23125000,
    "maximumWalkawayPrice": 24500000,
    "potentialSavings": 1875000,
    "discountPercentage": 7.5,
    "sellerMotivationIndex": "Moderate",
    "negotiationTactics": [
      "Leverage the 60 days on market to justify an initial opening offer at ₹2,31,25,000",
      "Request seller to cover stamp duty or include furnished fixtures to close negotiation gap",
      "Cite recent registered comparable transactions in the immediate locality micro-market",
      "Condition offer on clean title verification and rapid 15-day closing readiness"
    ],
    "localityContext": "Properties in Gachibowli, Hyderabad typically negotiate within 3-7% of initial listing price."
  }
}
```

---

### 4. Virtual Room Staging with Color Palettes & Furniture Breakdown (`POST /api/v1/ai/staging/:propertyId?`)

Generates a staged photograph with design palettes and itemized furniture budgets.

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
    "propertyId": "66c4598...01",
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
