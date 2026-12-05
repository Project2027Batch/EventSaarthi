import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import Razorpay from 'razorpay';
import { Booking } from '../bookings/booking.model.js';
import { Vendor } from '../vendors/vendor.model.js';
import { Payment } from './payment.model.js';
import { createNotification } from '../notifications/notifications.service.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

function getGatewayConfig() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (keyId && keySecret) {
    return {
      mode: 'razorpay',
      keyId,
      keySecret,
      gateway: new Razorpay({ key_id: keyId, key_secret: keySecret })
    };
  }
  if (keyId || keySecret || process.env.NODE_ENV === 'production') {
    throw new ApiError(503, 'Razorpay payment credentials are not fully configured');
  }

  return { mode: 'mock', keyId: null, keySecret: null, gateway: null };
}

function getMockSecret() {
  const secret = process.env.MOCK_PAYMENT_SECRET || process.env.JWT_ACCESS_SECRET;
  if (!secret) {
    throw new ApiError(503, 'MOCK_PAYMENT_SECRET or JWT_ACCESS_SECRET is required for mock payments');
  }
  return secret;
}

function signPayload(secret, payload) {
  return createHmac('sha256', secret).update(payload).digest('hex');
}

function signatureMatches(expected, received) {
  const expectedBuffer = Buffer.from(expected, 'hex');
  const receivedBuffer = Buffer.from(received, 'hex');
  return expectedBuffer.length === receivedBuffer.length
    && timingSafeEqual(expectedBuffer, receivedBuffer);
}

function roundToCents(amount) {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

function paymentOrderResponse(payment, mode, keyId) {
  const result = {
    paymentId: payment._id,
    gatewayOrderId: payment.gatewayOrderId,
    amount: Math.round(payment.amount * 100),
    currency: 'INR',
    keyId,
    mode
  };

  if (mode === 'mock') {
    result.mockVerification = {
      razorpay_payment_id: payment.mockPaymentId,
      razorpay_signature: signPayload(
        getMockSecret(),
        `${payment.gatewayOrderId}|${payment.mockPaymentId}`
      )
    };
  }

  return result;
}

async function finalizePayment(payment, transactionId) {
  if (payment.status === 'PENDING') {
    await Payment.updateOne(
      { _id: payment._id, status: 'PENDING' },
      { $set: { status: 'SUCCESS', transactionId } }
    );
    payment = await Payment.findById(payment._id);
  }

  if (!payment || payment.status !== 'SUCCESS' || payment.transactionId !== transactionId) {
    throw new ApiError(409, 'Payment is not in a verifiable state');
  }

  let booking = await Booking.findOneAndUpdate(
    { _id: payment.bookingId, status: 'PAYMENT_PENDING' },
    { $set: { status: 'CONFIRMED' } },
    { new: true, runValidators: true }
  );
  const newlyConfirmed = Boolean(booking);
  if (!booking) {
    booking = await Booking.findById(payment.bookingId);
  }
  if (!booking) {
    throw new ApiError(404, 'Booking for this payment was not found');
  }
  if (booking.status === 'CANCELLED') {
    booking = await Booking.findOneAndUpdate(
      { _id: booking._id, status: 'CANCELLED' },
      { $set: { status: 'REFUND_PENDING' } },
      { new: true, runValidators: true }
    ) || await Booking.findById(payment.bookingId);
  }

  if (newlyConfirmed) {
    const vendor = await Vendor.findById(payment.vendorId).select('userId');
    if (!vendor) {
      throw new ApiError(404, 'Vendor profile for this booking was not found');
    }
    await Promise.all([
      createNotification({
        userId: payment.customerId,
        title: 'Booking confirmed',
        message: 'Your payment was verified and your booking is confirmed.',
        type: 'BOOKING',
        referenceId: booking._id
      }),
      createNotification({
        userId: vendor.userId,
        title: 'Booking confirmed',
        message: 'A customer completed payment for a booking.',
        type: 'BOOKING',
        referenceId: booking._id
      })
    ]);
  }

  return { payment, booking };
}

export const createPayment = asyncHandler(async (req, res) => {
  const { bookingId } = req.validated.body;
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new ApiError(404, 'Booking not found');
  }
  if (!booking.customerId.equals(req.user._id)) {
    throw new ApiError(403, 'You are not allowed to pay for this booking');
  }
  if (booking.status !== 'PAYMENT_PENDING') {
    throw new ApiError(409, 'This booking is not awaiting payment');
  }

  const amount = roundToCents(booking.totalAmount);
  const amountInPaise = Math.round(amount * 100);
  if (amountInPaise <= 0) {
    throw new ApiError(400, 'Booking amount must be greater than zero');
  }

  const config = getGatewayConfig();
  const existingPayment = await Payment.findOne({
    bookingId: booking._id,
    status: 'PENDING',
    gatewayMode: config.mode
  }).sort({ createdAt: -1 }).select('+mockPaymentId');
  if (existingPayment) {
    return res.status(200).json(
      new ApiResponse(
        200,
        paymentOrderResponse(existingPayment, config.mode, config.keyId),
        'Payment order retrieved'
      )
    );
  }

  const platformFee = roundToCents(amount * 0.1);
  const vendorAmount = roundToCents(amount - platformFee);
  let gatewayOrderId;
  let mockPaymentId;

  if (config.mode === 'razorpay') {
    const order = await config.gateway.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: booking._id.toString()
    });
    gatewayOrderId = order.id;
  } else {
    gatewayOrderId = `mock_order_${randomUUID()}`;
    mockPaymentId = `mock_payment_${randomUUID()}`;
  }

  const payment = await Payment.create({
    bookingId: booking._id,
    customerId: booking.customerId,
    vendorId: booking.vendorId,
    gatewayOrderId,
    gatewayMode: config.mode,
    amount,
    platformFee,
    vendorAmount,
    status: 'PENDING',
    ...(mockPaymentId ? { mockPaymentId } : {})
  });
  if (mockPaymentId) {
    payment.mockPaymentId = mockPaymentId;
  }

  res.status(201).json(
    new ApiResponse(
      201,
      paymentOrderResponse(payment, config.mode, config.keyId),
      'Payment order created'
    )
  );
});

export const verifyPayment = asyncHandler(async (req, res) => {
  const {
    razorpay_order_id: orderId,
    razorpay_payment_id: transactionId,
    razorpay_signature: signature
  } = req.validated.body;
  const payment = await Payment.findOne({
    gatewayOrderId: orderId,
    customerId: req.user._id
  }).select('+mockPaymentId');

  if (!payment) {
    throw new ApiError(404, 'Payment order not found');
  }

  let secret;
  if (payment.gatewayMode === 'razorpay') {
    const config = getGatewayConfig();
    if (config.mode !== 'razorpay') {
      throw new ApiError(503, 'Razorpay credentials are unavailable');
    }
    secret = config.keySecret;
  } else {
    secret = getMockSecret();
    if (payment.mockPaymentId !== transactionId) {
      throw new ApiError(400, 'Mock payment id does not match the payment order');
    }
  }

  const expectedSignature = signPayload(secret, `${orderId}|${transactionId}`);
  if (!signatureMatches(expectedSignature, signature)) {
    throw new ApiError(400, 'Payment signature verification failed');
  }

  if (payment.gatewayMode === 'razorpay') {
    const config = getGatewayConfig();
    const gatewayPayment = await config.gateway.payments.fetch(transactionId);
    if (
      gatewayPayment.order_id !== orderId
      || gatewayPayment.amount !== Math.round(payment.amount * 100)
      || gatewayPayment.currency !== 'INR'
      || gatewayPayment.status !== 'captured'
    ) {
      throw new ApiError(400, 'Gateway payment details do not match this order');
    }
  }

  const result = await finalizePayment(payment, transactionId);
  res.status(200).json(
    new ApiResponse(
      200,
      result,
      result.booking.status === 'CONFIRMED'
        ? 'Payment verified and booking confirmed'
        : 'Payment verified; booking requires cancellation or refund processing'
    )
  );
});

function webhookSecret() {
  const hasKeyId = Boolean(process.env.RAZORPAY_KEY_ID);
  const hasKeySecret = Boolean(process.env.RAZORPAY_KEY_SECRET);
  if (hasKeyId !== hasKeySecret) {
    throw new ApiError(503, 'Razorpay payment credentials are not fully configured');
  }
  if (hasKeyId && hasKeySecret) {
    if (!process.env.RAZORPAY_WEBHOOK_SECRET) {
      throw new ApiError(503, 'RAZORPAY_WEBHOOK_SECRET is not configured');
    }
    return process.env.RAZORPAY_WEBHOOK_SECRET;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new ApiError(503, 'Razorpay webhook credentials are not configured');
  }
  return process.env.RAZORPAY_WEBHOOK_SECRET || getMockSecret();
}

export const paymentWebhook = asyncHandler(async (req, res) => {
  if (!req.rawBody) {
    throw new ApiError(400, 'Webhook request body is unavailable');
  }
  const signature = req.headers['x-razorpay-signature'];
  if (typeof signature !== 'string' || !/^[a-f\d]{64}$/i.test(signature)) {
    throw new ApiError(401, 'Invalid webhook signature');
  }

  const expectedSignature = signPayload(webhookSecret(), req.rawBody);
  if (!signatureMatches(expectedSignature, signature)) {
    throw new ApiError(401, 'Webhook signature verification failed');
  }

  const event = req.body?.event;
  const entity = req.body?.payload?.payment?.entity;

  if (event === 'payment.captured' && entity?.order_id && entity?.id) {
    const payment = await Payment.findOne({ gatewayOrderId: entity.order_id })
      .select('+mockPaymentId');
    if (payment) {
      if (payment.gatewayMode === 'mock' && payment.mockPaymentId !== entity.id) {
        throw new ApiError(400, 'Webhook payment id does not match the mock order');
      }
      if (
        entity.amount !== Math.round(payment.amount * 100)
        || entity.currency !== 'INR'
      ) {
        throw new ApiError(400, 'Webhook payment amount does not match the order');
      }
      await finalizePayment(payment, entity.id);
    }
  } else if (event === 'payment.failed' && entity?.order_id) {
    await Payment.updateOne(
      { gatewayOrderId: entity.order_id, status: 'PENDING' },
      { $set: { status: 'FAILED', transactionId: entity.id } }
    );
  } else if (event === 'refund.processed') {
    const refund = req.body?.payload?.refund?.entity;
    if (refund?.payment_id) {
      const payment = await Payment.findOne({
        transactionId: refund.payment_id,
        status: 'SUCCESS'
      });
      if (payment && Number(refund.amount) === Math.round(payment.amount * 100)) {
        await Payment.updateOne(
          { _id: payment._id, status: 'SUCCESS' },
          {
            $set: {
              status: 'REFUNDED',
              refundDetails: {
                refundId: refund.id,
                amount: Number(refund.amount) / 100,
                processedAt: refund.created_at
                  ? new Date(Number(refund.created_at) * 1000)
                  : new Date()
              }
            }
          }
        );
        await Booking.updateOne(
          {
            _id: payment.bookingId,
            status: { $in: ['REFUND_PENDING', 'CANCELLED', 'CANCELLATION_REQUESTED'] }
          },
          { $set: { status: 'REFUNDED' } }
        );
      }
    }
  }

  res.status(200).json(new ApiResponse(200, { received: true }, 'Webhook processed'));
});
