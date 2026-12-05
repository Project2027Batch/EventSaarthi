import { Quote } from './quote.model.js';
import { Enquiry } from '../enquiries/enquiry.model.js';
import { Booking } from '../bookings/booking.model.js';
import { Vendor } from '../vendors/vendor.model.js';
import { ensureBookingConversation } from '../messages/messages.service.js';
import { createNotification } from '../notifications/notifications.service.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

function normalizeItems(items) {
  return items.map((item) => ({
    ...item,
    price: Math.round(item.price * 100) / 100
  }));
}

function calculateTotalAmount(items) {
  const totalPaise = items.reduce((total, item) => total + Math.round(item.price * 100), 0);
  return totalPaise / 100;
}

export const listQuotes = asyncHandler(async (req, res) => {
  let filter;
  if (req.user.role === 'CUSTOMER') {
    filter = { customerId: req.user._id };
  } else {
    const vendor = await Vendor.findOne({ userId: req.user._id }).select('_id');
    if (!vendor) {
      return res.status(200).json(new ApiResponse(200, [], 'Quotes retrieved'));
    }
    filter = { vendorId: vendor._id };
  }

  if (req.validated?.query?.enquiryId) {
    filter.enquiryId = req.validated.query.enquiryId;
  }

  const quotes = await Quote.find(filter)
    .populate('vendorId', 'businessName professions location.city')
    .populate('customerId', 'name email phone')
    .populate('enquiryId', 'eventType eventDate location guestCount status')
    .sort({ createdAt: -1 });

  res.status(200).json(new ApiResponse(200, quotes, 'Quotes retrieved'));
});

export const createQuote = asyncHandler(async (req, res) => {
  const { enquiryId, validUntil, ...quoteData } = req.validated.body;
  if (validUntil.getTime() <= Date.now()) {
    throw new ApiError(400, 'Quote validUntil must be in the future');
  }

  const vendor = await Vendor.findOne({
    userId: req.user._id,
    verificationStatus: 'Verified'
  }).select('_id businessName');
  if (!vendor) {
    throw new ApiError(403, 'A verified vendor profile is required to send quotes');
  }

  const enquiry = await Enquiry.findOne({
    _id: enquiryId,
    vendorId: vendor._id,
    status: { $in: ['OPEN', 'QUOTED'] }
  });
  if (!enquiry) {
    throw new ApiError(404, 'Open enquiry not found for this vendor');
  }

  const items = normalizeItems(quoteData.items);
  const totalAmount = calculateTotalAmount(items);
  if (totalAmount <= 0) {
    throw new ApiError(400, 'Quote total must be greater than zero');
  }

  const quote = await Quote.create({
    ...quoteData,
    items,
    totalAmount,
    validUntil,
    enquiryId: enquiry._id,
    vendorId: vendor._id,
    customerId: enquiry.customerId,
    status: 'QUOTE_SENT'
  });

  await Enquiry.updateOne(
    { _id: enquiry._id, status: 'OPEN' },
    { $set: { status: 'QUOTED' } }
  );
  await createNotification({
    userId: enquiry.customerId,
    title: 'New quote received',
    message: `${vendor.businessName} sent you a quote for your enquiry.`,
    type: 'QUOTE',
    referenceId: quote._id
  });
  res.status(201).json(new ApiResponse(201, quote, 'Quote sent'));
});

export const updateQuote = asyncHandler(async (req, res) => {
  const quote = await Quote.findById(req.validated.params.id);
  if (!quote) {
    throw new ApiError(404, 'Quote not found');
  }
  if (!['QUOTE_SENT', 'NEGOTIATION'].includes(quote.status)) {
    throw new ApiError(409, 'This quote can no longer be updated');
  }
  if (quote.validUntil.getTime() <= Date.now()) {
    throw new ApiError(409, 'This quote has expired');
  }

  const updates = req.validated.body;
  if (req.user.role === 'VENDOR') {
    const vendor = await Vendor.findOne({ userId: req.user._id }).select('_id');
    if (!vendor || !quote.vendorId.equals(vendor._id)) {
      throw new ApiError(403, 'You are not allowed to update this quote');
    }

    if (updates.validUntil && updates.validUntil.getTime() <= Date.now()) {
      throw new ApiError(400, 'Quote validUntil must be in the future');
    }

    if (updates.items) {
      quote.items = normalizeItems(updates.items);
      quote.totalAmount = calculateTotalAmount(quote.items);
      if (quote.totalAmount <= 0) {
        throw new ApiError(400, 'Quote total must be greater than zero');
      }
    }
    if (updates.deliverables) quote.deliverables = updates.deliverables;
    if (updates.validUntil) quote.validUntil = updates.validUntil;
    quote.status = 'QUOTE_SENT';
    quote.customerRequest = undefined;
  } else {
    if (!quote.customerId.equals(req.user._id)) {
      throw new ApiError(403, 'You are not allowed to request changes to this quote');
    }
    quote.status = 'NEGOTIATION';
    quote.customerRequest = updates.message;
  }

  await quote.save();
  res.status(200).json(new ApiResponse(200, quote, 'Quote updated'));
});

export const acceptQuote = asyncHandler(async (req, res) => {
  const quote = await Quote.findOne({
    _id: req.validated.params.id,
    customerId: req.user._id
  });
  if (!quote) {
    throw new ApiError(404, 'Quote not found');
  }

  if (quote.status === 'ACCEPTED') {
    const existingBooking = await Booking.findOne({ quoteId: quote._id });
    if (existingBooking) {
      await ensureBookingConversation(existingBooking);
      return res.status(200).json(
        new ApiResponse(200, existingBooking, 'Quote already accepted')
      );
    }
  }
  if (!['QUOTE_SENT', 'NEGOTIATION'].includes(quote.status)) {
    throw new ApiError(409, 'This quote cannot be accepted');
  }
  if (quote.validUntil.getTime() <= Date.now()) {
    throw new ApiError(409, 'This quote has expired');
  }
  if (await Quote.exists({ enquiryId: quote.enquiryId, status: 'ACCEPTED' })) {
    throw new ApiError(409, 'Another quote for this enquiry has already been accepted');
  }

  const enquiry = await Enquiry.findById(quote.enquiryId).select('eventDate');
  if (!enquiry) {
    throw new ApiError(404, 'Enquiry not found');
  }
  if (enquiry.eventDate.getTime() <= Date.now()) {
    throw new ApiError(409, 'The event date has passed');
  }

  const booking = await Booking.create({
    quoteId: quote._id,
    customerId: quote.customerId,
    vendorId: quote.vendorId,
    eventDate: enquiry.eventDate,
    totalAmount: quote.totalAmount,
    status: 'PAYMENT_PENDING'
  });

  let acceptedQuote;
  try {
    acceptedQuote = await Quote.findOneAndUpdate(
      {
        _id: quote._id,
        status: quote.status,
        validUntil: { $gt: new Date() }
      },
      { $set: { status: 'ACCEPTED' } },
      { new: true, runValidators: true }
    );
  } catch (error) {
    await Booking.deleteOne({ _id: booking._id, status: 'PAYMENT_PENDING' });
    if (error.code === 11000) {
      throw new ApiError(409, 'Another quote for this enquiry has already been accepted');
    }
    throw error;
  }

  if (!acceptedQuote) {
    await Booking.deleteOne({ _id: booking._id, status: 'PAYMENT_PENDING' });
    throw new ApiError(409, 'This quote is no longer available to accept');
  }

  await Enquiry.updateOne({ _id: enquiry._id }, { $set: { status: 'CLOSED' } });
  await ensureBookingConversation(booking);
  res.status(201).json(new ApiResponse(201, booking, 'Quote accepted; booking created'));
});

export const rejectQuote = asyncHandler(async (req, res) => {
  const quote = await Quote.findOneAndUpdate(
    {
      _id: req.validated.params.id,
      customerId: req.user._id,
      status: { $in: ['QUOTE_SENT', 'NEGOTIATION'] }
    },
    { $set: { status: 'REJECTED' } },
    { new: true, runValidators: true }
  );
  if (!quote) {
    throw new ApiError(404, 'Open quote not found');
  }
  res.status(200).json(new ApiResponse(200, quote, 'Quote rejected'));
});
