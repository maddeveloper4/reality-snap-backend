# 🤖 AI API Specification

The AI API leverages OpenAI models to generate smart property valuations, investment potential scores, 5-year growth predictions, legal document analysis summaries, AI property descriptions, and contextual chat recommendations.

---

## 📌 Base Endpoint: `/api/v1/ai`

### 1. Property Valuation & Predictions
- `GET /api/v1/ai/investment-score/:propertyId`: Get calculated AI investment score (0-100) based on location trends & market velocity.
- `GET /api/v1/ai/growth-prediction/:propertyId`: 5-year projected capital appreciation rate.
- `GET /api/v1/ai/legal-analysis/:propertyId`: Automated AI scan summary of uploaded legal title deeds & land clearance docs.

---

### 2. AI Content & Recommendations
- `POST /api/v1/ai/generate-description`: Generate optimized real estate marketing descriptions from key attributes.
- `POST /api/v1/ai/chat`: AI Assistant conversational queries regarding market trends and property advice.
- `GET /api/v1/ai/recommendations`: AI personalized property recommendations based on user search patterns.
