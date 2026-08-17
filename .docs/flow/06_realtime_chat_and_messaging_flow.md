# 💬 Real-time Chat & Messaging Flow

This document details socket room setup, chat message broadcast, HTTP fallback storage, unread counter badge calculation, and conversation thread lookup.

---

## 💬 Real-time Chat Sequence Flow

```mermaid
sequenceDiagram
    autonumber
    actor Buyer as Buyer Client
    actor Agent as Agent Client
    participant Gateway as Socket.io Gateway
    participant ChatAPI as Chat REST API
    participant DB as MongoDB (Message & Conversation)

    Buyer->>ChatAPI: POST /api/v1/chat/conversations { recipientId: AgentID, propertyId }
    ChatAPI->>DB: Find or create Conversation Thread
    ChatAPI-->>Buyer: Return conversationId "C100"

    Buyer->>Gateway: Join socket room `chat:C100`
    Agent->>Gateway: Join socket room `chat:C100`

    Buyer->>ChatAPI: POST /api/v1/chat/conversations/C100/messages { text: "Is price negotiable?" }
    ChatAPI->>DB: Save Message Document & update Conversation `lastMessage`
    ChatAPI->>Gateway: Broadcast `chat:message` to room `chat:C100`
    Gateway-->>Agent: Receive message event
    Gateway-->>Agent: Emit `notification:new` to `user:AgentID` (Unread badge updated)
```
