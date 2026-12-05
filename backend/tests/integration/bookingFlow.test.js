import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import Razorpay from 'razorpay';
import app from '../../src/app.js';
import {
  bearer,
  createAdminAndLogin,
  createVendorProfile,
  registerUser
} from '../helpers.js';

describe('customer-to-vendor booking flow', () => {
  it('creates an enquiry, quote, pending booking, verifies payment, completes booking, and accepts a review', async () => {
    const admin = await createAdminAndLogin();
    const customer = await registerUser({ email: 'flow-customer@example.com' });
    const vendorUser = await registerUser({
      email: 'flow-vendor@example.com',
      role: 'VENDOR'
    });
    const vendor = await createVendorProfile(vendorUser.accessToken);

    const submitted = await request(app)
      .patch(`/api/v1/vendors/${vendor._id}`)
      .set(bearer(vendorUser.accessToken))
      .send({ submitForVerification: true });
    expect(submitted.status).toBe(200);

    const verification = await request(app)
      .patch(`/api/v1/admin/vendors/${vendor._id}/verify`)
      .set(bearer(admin.accessToken))
      .send({ verificationStatus: 'Verified' });
    expect(verification.status).toBe(200);

    const futureDate = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();
    const enquiry = await request(app)
      .post('/api/v1/enquiries')
      .set(bearer(customer.accessToken))
      .send({
        vendorId: vendor._id,
        eventType: 'Wedding',
        eventDate: futureDate,
        location: {
          city: 'Delhi',
          state: 'Delhi',
          address: 'Connaught Place'
        },
        guestCount: 120,
        serviceRequirements: ['Candid photography']
      });
    expect(enquiry.status).toBe(201);

    const quote = await request(app)
      .post('/api/v1/quotes')
      .set(bearer(vendorUser.accessToken))
      .send({
        enquiryId: enquiry.body.data._id,
        items: [
          { title: 'Photography coverage', price: 40000 },
          { title: 'Edited album', price: 10000 }
        ],
        deliverables: ['Edited gallery', 'Album'],
        validUntil: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString()
      });
    expect(quote.status).toBe(201);
    expect(quote.body.data.totalAmount).toBe(50000);

    const accepted = await request(app)
      .post(`/api/v1/quotes/${quote.body.data._id}/accept`)
      .set(bearer(customer.accessToken));
    expect(accepted.status).toBe(201);
    const bookingId = accepted.body.data._id;
    expect(accepted.body.data.status).toBe('PAYMENT_PENDING');

    const paymentOrder = await request(app)
      .post('/api/v1/payments/create')
      .set(bearer(customer.accessToken))
      .send({ bookingId });
    expect(paymentOrder.status).toBe(201);
    expect(paymentOrder.body.data).toMatchObject({
      gatewayOrderId: 'order_test_123',
      amount: 5000000,
      currency: 'INR',
      mode: 'razorpay'
    });

    const paymentId = 'payment_test_123';
    const signature = createHmac('sha256', 'integration-razorpay-secret')
      .update(`${paymentOrder.body.data.gatewayOrderId}|${paymentId}`)
      .digest('hex');
    const invalidSignature = await request(app)
      .post('/api/v1/payments/verify')
      .set(bearer(customer.accessToken))
      .send({
        razorpay_order_id: paymentOrder.body.data.gatewayOrderId,
        razorpay_payment_id: paymentId,
        razorpay_signature: '0'.repeat(64)
      });
    expect(invalidSignature.status).toBe(400);

    const verifiedPayment = await request(app)
      .post('/api/v1/payments/verify')
      .set(bearer(customer.accessToken))
      .send({
        razorpay_order_id: paymentOrder.body.data.gatewayOrderId,
        razorpay_payment_id: paymentId,
        razorpay_signature: signature
      });
    expect(verifiedPayment.status).toBe(200);
    expect(verifiedPayment.body.data.payment.status).toBe('SUCCESS');
    expect(verifiedPayment.body.data.booking.status).toBe('CONFIRMED');
    expect(Razorpay).toHaveBeenCalled();

    const missingAuth = await request(app).get(`/api/v1/bookings/${bookingId}`);
    expect(missingAuth.status).toBe(401);

    const otherCustomer = await registerUser({ email: 'other-flow-customer@example.com' });
    const forbiddenBooking = await request(app)
      .get(`/api/v1/bookings/${bookingId}`)
      .set(bearer(otherCustomer.accessToken));
    expect(forbiddenBooking.status).toBe(403);

    const missingBooking = await request(app)
      .get(`/api/v1/bookings/${'c'.repeat(24)}`)
      .set(bearer(customer.accessToken));
    expect(missingBooking.status).toBe(404);

    const inProgress = await request(app)
      .patch(`/api/v1/bookings/${bookingId}/status`)
      .set(bearer(vendorUser.accessToken))
      .send({ status: 'IN_PROGRESS' });
    expect(inProgress.status).toBe(200);
    expect(inProgress.body.data.status).toBe('IN_PROGRESS');

    const completed = await request(app)
      .patch(`/api/v1/bookings/${bookingId}/status`)
      .set(bearer(vendorUser.accessToken))
      .send({ status: 'COMPLETED' });
    expect(completed.status).toBe(200);
    expect(completed.body.data.status).toBe('COMPLETED');

    const invalidReview = await request(app)
      .post('/api/v1/reviews')
      .set(bearer(customer.accessToken))
      .send({ bookingId, rating: 6, comment: 'Invalid rating' });
    expect(invalidReview.status).toBe(400);

    const review = await request(app)
      .post('/api/v1/reviews')
      .set(bearer(customer.accessToken))
      .send({ bookingId, rating: 5, comment: 'Excellent service' });
    expect(review.status).toBe(201);
    expect(review.body.data.review.bookingId).toBe(bookingId);
    expect(review.body.data.vendor.reviewCount).toBe(1);
  });
});
