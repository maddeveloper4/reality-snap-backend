const fs = require('fs');
const path = require('path');

const paymentItems = [
  {
    name: "01. Get Available Subscription Plans (Public)",
    request: {
      method: "GET",
      header: [],
      url: {
        raw: "{{baseUrl}}/payments/plans",
        host: ["{{baseUrl}}"],
        path: ["payments", "plans"],
        query: [],
        variable: []
      },
      auth: {
        type: "noauth"
      },
      description: "Retrieves list of all available subscription tiers (Free, Silver, Gold, Platinum), pricing, and feature breakdown."
    },
    event: [
      {
        listen: "test",
        script: {
          type: "text/javascript",
          exec: [
            "pm.test('Status code is 200', function () {",
            "    pm.response.to.have.status(200);",
            "});",
            "pm.test('Subscription plans returned', function () {",
            "    var json = pm.response.json();",
            "    pm.expect(json.success).to.be.true;",
            "    pm.expect(json.data).to.be.an('array');",
            "});"
          ]
        }
      }
    ]
  },
  {
    name: "02. Get Active Promo Coupons (Public)",
    request: {
      method: "GET",
      header: [],
      url: {
        raw: "{{baseUrl}}/payments/coupons/active",
        host: ["{{baseUrl}}"],
        path: ["payments", "coupons", "active"],
        query: [],
        variable: []
      },
      auth: {
        type: "noauth"
      },
      description: "Fetches active promotional discount coupons (e.g. REALITY50, DIWALI2026, PLATINUMYEAR, WELCOME10)."
    },
    event: [
      {
        listen: "test",
        script: {
          type: "text/javascript",
          exec: [
            "pm.test('Status code is 200', function () {",
            "    pm.response.to.have.status(200);",
            "});",
            "pm.test('Coupons array returned', function () {",
            "    var json = pm.response.json();",
            "    pm.expect(json.data).to.be.an('array');",
            "});"
          ]
        }
      }
    ]
  },
  {
    name: "03. Validate & Apply Promo Coupon",
    request: {
      method: "POST",
      header: [
        {
          key: "Content-Type",
          value: "application/json",
          type: "text"
        }
      ],
      url: {
        raw: "{{baseUrl}}/payments/apply-coupon",
        host: ["{{baseUrl}}"],
        path: ["payments", "apply-coupon"],
        query: [],
        variable: []
      },
      body: {
        mode: "raw",
        raw: JSON.stringify({
          couponCode: "REALITY50",
          plan: "gold",
          billingCycle: "monthly"
        }, null, 2),
        options: {
          raw: {
            language: "json"
          }
        }
      },
      description: "Validates promotional coupon code for selected plan and calculates discount amount."
    },
    event: [
      {
        listen: "test",
        script: {
          type: "text/javascript",
          exec: [
            "pm.test('Status code is 200', function () {",
            "    pm.response.to.have.status(200);",
            "});",
            "pm.test('Coupon discount calculated', function () {",
            "    var json = pm.response.json();",
            "    pm.expect(json.data.valid).to.be.true;",
            "    pm.expect(json.data.discountAmount).to.be.above(0);",
            "});"
          ]
        }
      }
    ]
  },
  {
    name: "04. Create Checkout Order (Razorpay / Stripe)",
    request: {
      method: "POST",
      header: [
        {
          key: "Content-Type",
          value: "application/json",
          type: "text"
        }
      ],
      url: {
        raw: "{{baseUrl}}/payments/create-order",
        host: ["{{baseUrl}}"],
        path: ["payments", "create-order"],
        query: [],
        variable: []
      },
      body: {
        mode: "raw",
        raw: JSON.stringify({
          plan: "gold",
          billingCycle: "monthly",
          gateway: "razorpay",
          couponCode: "REALITY50",
          state: "Telangana"
        }, null, 2),
        options: {
          raw: {
            language: "json"
          }
        }
      },
      description: "Generates live Razorpay order (or Stripe PaymentIntent) with GST calculation and coupon discount."
    },
    event: [
      {
        listen: "test",
        script: {
          type: "text/javascript",
          exec: [
            "pm.test('Status code is 201 Created', function () {",
            "    pm.response.to.have.status(201);",
            "});",
            "var json = pm.response.json();",
            "if (json.data && json.data.orderId) {",
            "    pm.collectionVariables.set('razorpayOrderId', json.data.orderId);",
            "}",
            "if (json.data && json.data.paymentIntentId) {",
            "    pm.collectionVariables.set('stripePaymentIntentId', json.data.paymentIntentId);",
            "}"
          ]
        }
      }
    ]
  },
  {
    name: "05. Verify Razorpay Payment Signature & Activate Subscription",
    request: {
      method: "POST",
      header: [
        {
          key: "Content-Type",
          value: "application/json",
          type: "text"
        }
      ],
      url: {
        raw: "{{baseUrl}}/payments/verify",
        host: ["{{baseUrl}}"],
        path: ["payments", "verify"],
        query: [],
        variable: []
      },
      body: {
        mode: "raw",
        raw: JSON.stringify({
          razorpayOrderId: "{{razorpayOrderId}}",
          razorpayPaymentId: "pay_test_998877",
          razorpaySignature: "mock_signature",
          plan: "gold",
          billingCycle: "monthly"
        }, null, 2),
        options: {
          raw: {
            language: "json"
          }
        }
      },
      description: "Verifies HMAC-SHA256 signature, marks transaction success, activates subscription, and triggers GST tax invoice."
    },
    event: [
      {
        listen: "test",
        script: {
          type: "text/javascript",
          exec: [
            "pm.test('Status code is 200 OK', function () {",
            "    pm.response.to.have.status(200);",
            "});",
            "var json = pm.response.json();",
            "if (json.data && json.data.subscription) {",
            "    pm.collectionVariables.set('subscriptionId', json.data.subscription._id);",
            "}",
            "if (json.data && json.data.transaction) {",
            "    pm.collectionVariables.set('transactionId', json.data.transaction._id);",
            "}"
          ]
        }
      }
    ]
  },
  {
    name: "06. Verify Stripe Payment Intent & Activate Subscription",
    request: {
      method: "POST",
      header: [
        {
          key: "Content-Type",
          value: "application/json",
          type: "text"
        }
      ],
      url: {
        raw: "{{baseUrl}}/payments/verify-stripe",
        host: ["{{baseUrl}}"],
        path: ["payments", "verify-stripe"],
        query: [],
        variable: []
      },
      body: {
        mode: "raw",
        raw: JSON.stringify({
          paymentIntentId: "{{stripePaymentIntentId}}",
          plan: "platinum",
          billingCycle: "yearly"
        }, null, 2),
        options: {
          raw: {
            language: "json"
          }
        }
      },
      description: "Verifies Stripe PaymentIntent status and activates subscription idempotently."
    }
  },
  {
    name: "07. Download / Retrieve GST Tax Invoice",
    request: {
      method: "GET",
      header: [],
      url: {
        raw: "{{baseUrl}}/payments/invoice/:transactionId",
        host: ["{{baseUrl}}"],
        path: ["payments", "invoice", ":transactionId"],
        query: [],
        variable: [
          {
            key: "transactionId",
            value: "{{transactionId}}",
            description: "MongoDB Transaction ID or Invoice Reference"
          }
        ]
      },
      description: "Generates full official Indian GST Tax Invoice (SAC 998314, 18% CGST/SGST or IGST)."
    }
  },
  {
    name: "08. Upgrade Property Listing Tier (Featured / Premium)",
    request: {
      method: "POST",
      header: [
        {
          key: "Content-Type",
          value: "application/json",
          type: "text"
        }
      ],
      url: {
        raw: "{{baseUrl}}/payments/upgrade-listing",
        host: ["{{baseUrl}}"],
        path: ["payments", "upgrade-listing"],
        query: [],
        variable: []
      },
      body: {
        mode: "raw",
        raw: JSON.stringify({
          propertyId: "{{propertyId}}",
          tier: "featured"
        }, null, 2),
        options: {
          raw: {
            language: "json"
          }
        }
      },
      description: "Promotes property listing to Featured (₹499) or Premium (₹1,499) with tax transaction."
    }
  },
  {
    name: "09. Get My Active Subscription",
    request: {
      method: "GET",
      header: [],
      url: {
        raw: "{{baseUrl}}/payments/subscription/my",
        host: ["{{baseUrl}}"],
        path: ["payments", "subscription", "my"],
        query: [],
        variable: []
      },
      description: "Retrieves currently active subscription plan, validity dates, and tier status."
    }
  },
  {
    name: "10. Get Billing & Transaction History",
    request: {
      method: "GET",
      header: [],
      url: {
        raw: "{{baseUrl}}/payments/subscription/history",
        host: ["{{baseUrl}}"],
        path: ["payments", "subscription", "history"],
        query: [],
        variable: []
      },
      description: "Fetches user's complete payment transactions and invoice history."
    }
  },
  {
    name: "11. Renew Subscription Validity",
    request: {
      method: "POST",
      header: [
        {
          key: "Content-Type",
          value: "application/json",
          type: "text"
        }
      ],
      url: {
        raw: "{{baseUrl}}/payments/subscription/renew",
        host: ["{{baseUrl}}"],
        path: ["payments", "subscription", "renew"],
        query: [],
        variable: []
      },
      body: {
        mode: "raw",
        raw: JSON.stringify({
          subscriptionId: "{{subscriptionId}}"
        }, null, 2),
        options: {
          raw: {
            language: "json"
          }
        }
      },
      description: "Extends subscription validity for another monthly or yearly billing cycle."
    }
  },
  {
    name: "12. Cancel Active Subscription Auto-Renewal",
    request: {
      method: "PUT",
      header: [],
      url: {
        raw: "{{baseUrl}}/payments/subscription/:id/cancel",
        host: ["{{baseUrl}}"],
        path: ["payments", "subscription", ":id", "cancel"],
        query: [],
        variable: [
          {
            key: "id",
            value: "{{subscriptionId}}",
            description: "Active Subscription ObjectId"
          }
        ]
      },
      description: "Cancels auto-renewal and marks subscription status as cancelled."
    }
  },
  {
    name: "13. Submit Transaction Refund Request",
    request: {
      method: "POST",
      header: [
        {
          key: "Content-Type",
          value: "application/json",
          type: "text"
        }
      ],
      url: {
        raw: "{{baseUrl}}/payments/transactions/:id/refund",
        host: ["{{baseUrl}}"],
        path: ["payments", "transactions", ":id", "refund"],
        query: [],
        variable: [
          {
            key: "id",
            value: "{{transactionId}}",
            description: "Completed Transaction ObjectId"
          }
        ]
      },
      body: {
        mode: "raw",
        raw: JSON.stringify({
          reason: "Accidental duplicate checkout charged to card"
        }, null, 2),
        options: {
          raw: {
            language: "json"
          }
        }
      },
      description: "Submits a refund request with customer reason for administrative and gateway review."
    }
  },
  {
    name: "14. Payment Gateway Webhook Listener (Public / Server-to-Server)",
    request: {
      method: "POST",
      header: [
        {
          key: "Content-Type",
          value: "application/json",
          type: "text"
        },
        {
          key: "x-razorpay-signature",
          value: "mock_webhook_signature",
          type: "text"
        }
      ],
      url: {
        raw: "{{baseUrl}}/payments/webhook",
        host: ["{{baseUrl}}"],
        path: ["payments", "webhook"],
        query: [],
        variable: []
      },
      body: {
        mode: "raw",
        raw: JSON.stringify({
          event: "payment.captured",
          payload: {
            payment: {
              entity: {
                id: "pay_hook_998877",
                order_id: "{{razorpayOrderId}}",
                amount: 249900,
                status: "captured"
              }
            }
          }
        }, null, 2),
        options: {
          raw: {
            language: "json"
          }
        }
      },
      auth: {
        type: "noauth"
      },
      description: "Server-to-server webhook endpoint handling Razorpay payment.captured, order.paid, and payment.failed events."
    }
  }
];

function updateCollection(filePath) {
  if (!fs.existsSync(filePath)) {
    console.log('File not found:', filePath);
    return;
  }
  const collection = JSON.parse(fs.readFileSync(filePath, 'utf8'));

  // Ensure variables exist
  if (!collection.variable) collection.variable = [];
  const requiredVars = [
    { key: "razorpayOrderId", value: "order_test_123456", type: "string" },
    { key: "stripePaymentIntentId", value: "pi_test_123456", type: "string" },
    { key: "transactionId", value: "650000000000000000000014", type: "string" }
  ];
  for (const v of requiredVars) {
    if (!collection.variable.some(existing => existing.key === v.key)) {
      collection.variable.push(v);
    }
  }

  const paymentFolderIndex = collection.item.findIndex(i => i.name.includes('Payments'));
  if (paymentFolderIndex >= 0) {
    collection.item[paymentFolderIndex].item = paymentItems;
    collection.item[paymentFolderIndex].name = "11. Payments & Subscriptions";
    collection.item[paymentFolderIndex].description = "Complete Payment Gateway integration covering Razorpay live SDK, Stripe international checkout, 2-step verification, coupons, GST invoices, renewals, and webhooks.";
  }

  fs.writeFileSync(filePath, JSON.stringify(collection, null, 2), 'utf8');
  console.log('Updated:', filePath);
}

updateCollection(path.join(__dirname, '../Reality_Snap_Postman_Collection.json'));
updateCollection(path.join(__dirname, '../.docs/Reality_Snap_v1.json'));
