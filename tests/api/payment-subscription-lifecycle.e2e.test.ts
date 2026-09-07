import request from 'supertest';
import { Types } from 'mongoose';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';
import { User } from '../../src/modules/user/user.model';
import { Property } from '../../src/modules/property/property.model';
import { Subscription } from '../../src/modules/payment/subscription.model';
import { Transaction } from '../../src/modules/payment/transaction.model';

describe('E2E: Payment, Subscriptions & Monetization Lifecycle Suite', () => {
  const timestamp = Date.now();

  const userCredentials = {
    name: `Subscriber User ${timestamp}`,
    email: `subscriber.${timestamp}@test.realitysnap.com`,
    password: 'SecurePassword123!',
    phone: '+919876590001',
    role: 'owner' as const,
  };

  const otherUserCredentials = {
    name: `Other User ${timestamp}`,
    email: `other.subscriber.${timestamp}@test.realitysnap.com`,
    password: 'SecurePassword123!',
    phone: '+919876590002',
    role: 'owner' as const,
  };

  let userToken: string;
  let userId: string;

  let otherUserToken: string;
  let otherUserId: string;

  let createdPropertyId: string;
  let razorpayOrderId: string;
  let transactionId: string;
  let subscriptionId: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    // 1. Register User
    const regRes = await request(app).post('/api/v1/auth/register').send(userCredentials);
    userToken = regRes.body.data.accessToken;
    userId = regRes.body.data.user._id;

    // Register Other User for IDOR tests
    const otherRegRes = await request(app).post('/api/v1/auth/register').send(otherUserCredentials);
    otherUserToken = otherRegRes.body.data.accessToken;
    otherUserId = otherRegRes.body.data.user._id;

    // 2. Create Property for Listing Tier Promotion Test
    const propRes = await request(app)
      .post('/api/v1/properties')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        title: `Tier Promotion Test Villa ${timestamp}`,
        description: 'Luxury villa listed for promotion testing.',
        price: 15000000,
        listingType: 'sale',
        propertyType: 'villa',
        address: {
          locality: 'Banjara Hills',
          city: 'Hyderabad',
          state: 'Telangana',
          pincode: '500034',
          country: 'India',
        },
        features: {
          bedrooms: 3,
          bathrooms: 3,
          areaSqFt: 2500,
        },
      });

    createdPropertyId = propRes.body.data._id;
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.clearDatabase();
    await TestMongoContainer.disconnect();
  });

  // =========================================================================
  // 1. PUBLIC CATALOGUE: PLANS & PROMO COUPONS
  // =========================================================================
  describe('1. Public Catalogue: Subscription Plans & Coupons', () => {
    it('should list available subscription tiers and features via GET /plans (200)', async () => {
      const res = await request(app).get('/api/v1/payments/plans');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeDefined();
    });

    it('should list active promotional discount coupons (200)', async () => {
      const res = await request(app).get('/api/v1/payments/coupons/active');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('should reject invalid discount coupon code (400)', async () => {
      const res = await request(app)
        .post('/api/v1/payments/apply-coupon')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          couponCode: 'INVALID_COUPON_CODE_XYZ',
          plan: 'gold',
          billingCycle: 'monthly',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  // =========================================================================
  // 2. CHECKOUT ORDER CREATION (GOLD TIER)
  // =========================================================================
  describe('2. Checkout Order Creation (Gold Tier)', () => {
    it('should reject order creation without authentication (401)', async () => {
      const res = await request(app)
        .post('/api/v1/payments/create-order')
        .send({
          plan: 'gold',
          billingCycle: 'monthly',
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should reject order creation with invalid plan tier (400)', async () => {
      const res = await request(app)
        .post('/api/v1/payments/create-order')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          plan: 'diamond_non_existent',
          billingCycle: 'monthly',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should successfully create checkout order for Gold monthly plan (200)', async () => {
      const res = await request(app)
        .post('/api/v1/payments/create-order')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          plan: 'gold',
          billingCycle: 'monthly',
          gateway: 'razorpay',
        });

      expect([200, 201]).toContain(res.status);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('orderId');
      expect(res.body.data).toHaveProperty('amount');

      razorpayOrderId = res.body.data.orderId;

      // Verify pending Transaction document created in MongoDB
      const dbTx = await Transaction.findOne({ razorpayOrderId });
      expect(dbTx).not.toBeNull();
      expect(dbTx?.status).toBe('pending');
      expect(dbTx?.purpose).toBe('subscription');
      transactionId = dbTx!._id.toString();
    });
  });

  // =========================================================================
  // 3. PAYMENT VERIFICATION & SUBSCRIPTION ACTIVATION
  // =========================================================================
  describe('3. Payment Verification & Subscription Activation', () => {
    it('should verify payment and activate Gold subscription (200)', async () => {
      const paymentId = `pay_mock_${Date.now()}`;
      const res = await request(app)
        .post('/api/v1/payments/verify')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          razorpayOrderId,
          razorpayPaymentId: paymentId,
          razorpaySignature: 'mock_signature',
          plan: 'gold',
          billingCycle: 'monthly',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('subscription');

      const sub = res.body.data.subscription;
      subscriptionId = sub._id || sub.id;
      transactionId = res.body.data.transaction?._id || transactionId;
      expect(sub.plan).toBe('gold');
      expect(sub.status).toBe('active');

      // Verify Transaction updated to success in MongoDB
      const dbTx = await Transaction.findOne({ razorpayOrderId });
      expect(dbTx?.status).toBe('success');
      expect(dbTx?.razorpayPaymentId).toBe(paymentId);

      // Verify Subscription persisted in MongoDB
      const dbSub = await Subscription.findOne({ user: new Types.ObjectId(userId), status: 'active' });
      expect(dbSub).not.toBeNull();
      expect(dbSub?.plan).toBe('gold');
    });

    it('should handle payment verification idempotency cleanly on duplicate call (200)', async () => {
      const res = await request(app)
        .post('/api/v1/payments/verify')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          razorpayOrderId,
          razorpayPaymentId: 'pay_mock_idempotent',
          razorpaySignature: 'mock_signature',
          plan: 'gold',
          billingCycle: 'monthly',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  // =========================================================================
  // 4. SUBSCRIPTION INSPECTION & GST TAX INVOICE
  // =========================================================================
  describe('4. Subscription Inspection & GST Tax Invoicing', () => {
    it('should retrieve active subscription details via /api/v1/payments/subscription (200)', async () => {
      const res = await request(app)
        .get('/api/v1/payments/subscription')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.plan).toBe('gold');
      expect(res.body.data.status).toBe('active');
    });

    it('should retrieve billing transaction history (200)', async () => {
      const res = await request(app)
        .get('/api/v1/payments/subscription/history')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.some((t: any) => t._id === transactionId)).toBe(true);
    });

    it('should retrieve GST tax invoice with SAC code and tax breakdown (200)', async () => {
      const res = await request(app)
        .get(`/api/v1/payments/invoice/${transactionId}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('invoiceNumber');
      expect(res.body.data.sellerDetails).toHaveProperty('sacCode', '998314');
      expect(res.body.data.financialSummary).toHaveProperty('totalTax');
    });

    it('should reject GST tax invoice retrieval for non-existent transaction ID (404)', async () => {
      const nonExistentId = new Types.ObjectId().toString();
      const res = await request(app)
        .get(`/api/v1/payments/invoice/${nonExistentId}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('should reject GST tax invoice retrieval by unauthorized non-owner via IDOR check (403)', async () => {
      const res = await request(app)
        .get(`/api/v1/payments/invoice/${transactionId}`)
        .set('Authorization', `Bearer ${otherUserToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });
  });

  // =========================================================================
  // 5. LISTING TIER PROMOTION & UPGRADE WORKFLOW
  // =========================================================================
  describe('5. Listing Tier Promotion & Upgrade Workflow', () => {
    let upgradeOrderId: string;

    it('should reject listing upgrade for non-existent property (404)', async () => {
      const nonExistentPropId = new Types.ObjectId().toString();
      const res = await request(app)
        .post('/api/v1/payments/upgrade-listing')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          propertyId: nonExistentPropId,
          tier: 'featured',
        });

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('should reject listing upgrade for property owned by another user (404)', async () => {
      const res = await request(app)
        .post('/api/v1/payments/upgrade-listing')
        .set('Authorization', `Bearer ${otherUserToken}`)
        .send({
          propertyId: createdPropertyId,
          tier: 'featured',
        });

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('should create upgrade order to promote property listing to featured tier (200)', async () => {
      const res = await request(app)
        .post('/api/v1/payments/upgrade-listing')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          propertyId: createdPropertyId,
          tier: 'featured',
        });

      expect([200, 201]).toContain(res.status);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('orderId');

      upgradeOrderId = res.body.data.orderId;
    });

    it('should verify upgrade payment and activate featured tier on property (200)', async () => {
      const res = await request(app)
        .post('/api/v1/payments/upgrade-listing/verify')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          propertyId: createdPropertyId,
          tier: 'featured',
          razorpayOrderId: upgradeOrderId,
          razorpayPaymentId: `pay_upgrade_${Date.now()}`,
          razorpaySignature: 'mock_signature',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.isFeatured).toBe(true);

      // Verify in MongoDB: property updated to featured
      const dbProp = await Property.findById(createdPropertyId);
      expect(dbProp?.isFeatured).toBe(true);
    });

    it('should reject upgrade payment verification for non-existent order (404)', async () => {
      const res = await request(app)
        .post('/api/v1/payments/upgrade-listing/verify')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          propertyId: createdPropertyId,
          tier: 'featured',
          razorpayOrderId: 'non_existent_order_id_123',
          razorpayPaymentId: 'pay_non_existent',
          razorpaySignature: 'mock_signature',
        });

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  // =========================================================================
  // 6. SUBSCRIPTION CANCELLATION & TEARDOWN
  // =========================================================================
  describe('6. Subscription Cancellation & Teardown', () => {
    it('should reject cancelling a non-existent subscription ID (404)', async () => {
      const nonExistentSubId = new Types.ObjectId().toString();
      const res = await request(app)
        .put(`/api/v1/payments/subscription/${nonExistentSubId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ reason: 'Testing non-existent cancellation' });

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('should cancel active subscription (200)', async () => {
      const res = await request(app)
        .put(`/api/v1/payments/subscription/${subscriptionId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ reason: 'Completed all property sales for the quarter.' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify in MongoDB: autoRenew cancelled
      const dbSub = await Subscription.findById(subscriptionId);
      expect(dbSub?.autoRenew).toBe(false);
    });
  });
});
