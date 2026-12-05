import { Vendor } from './vendor.model.js';
import { Package } from './package.model.js';
import { Service } from '../catalog/service.model.js';
import { Category } from '../catalog/category.model.js';
import { Enquiry } from '../enquiries/enquiry.model.js';
import { Quote } from '../quotes/quote.model.js';
import { Booking } from '../bookings/booking.model.js';
import { Payment } from '../payments/payment.model.js';
import { Workspace } from '../workspaces/workspace.model.js';

export function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Resolves the active service IDs matching optional categoryId and serviceId filters.
 * Returns null when no catalog filtering is requested, or an array (possibly empty) of ObjectIds.
 */
export async function resolveCatalogServiceIds(categoryId, serviceId) {
  if (categoryId) {
    const category = await Category.findOne({ _id: categoryId, isActive: true })
      .select('_id')
      .lean();
    if (!category) {
      return [];
    }
  }

  if (categoryId && serviceId) {
    const service = await Service.findOne({
      _id: serviceId,
      categoryId,
      isActive: true
    }).select('_id').lean();
    return service ? [service._id] : [];
  }

  if (categoryId) {
    const services = await Service.find({ categoryId, isActive: true }).select('_id').lean();
    return services.map((service) => service._id);
  }

  if (serviceId) {
    const service = await Service.findOne({ _id: serviceId, isActive: true })
      .populate({ path: 'categoryId', match: { isActive: true }, select: '_id' })
      .select('_id')
      .lean();
    return service && service.categoryId ? [service._id] : [];
  }

  return null;
}

/**
 * Fetches the authenticated vendor's full profile (with populated packages), or null if not yet created.
 */
export async function getVendorProfileByUserId(userId) {
  const vendor = await Vendor.findOne({ userId }).lean();
  if (!vendor) {
    return null;
  }

  const packages = await Package.find({ vendorId: vendor._id })
    .populate({ path: 'serviceId', select: 'name slug categoryId eventTypes' })
    .sort({ createdAt: -1 })
    .lean();

  return { ...vendor, packages };
}

/**
 * Computes real-time operational metrics for the vendor dashboard overview.
 */
export async function getVendorOverviewMetrics(userId) {
  const vendor = await Vendor.findOne({ userId }).lean();
  if (!vendor) {
    return {
      hasProfile: false,
      verificationStatus: 'Not Created',
      totalEnquiries: 0,
      openEnquiries: 0,
      totalQuotes: 0,
      totalBookings: 0,
      pendingRequests: 0,
      activeBookings: 0,
      completedBookings: 0,
      totalRevenue: 0,
      packageCount: 0,
      workspaceCount: 0,
      ratingAvg: 0,
      reviewCount: 0
    };
  }

  const [
    totalEnquiries,
    openEnquiries,
    totalQuotes,
    bookingStats,
    paymentStats,
    packageCount,
    workspaceCount
  ] = await Promise.all([
    Enquiry.countDocuments({ vendorId: vendor._id }),
    Enquiry.countDocuments({ vendorId: vendor._id, status: 'OPEN' }),
    Quote.countDocuments({ vendorId: vendor._id }),
    Booking.aggregate([
      { $match: { vendorId: vendor._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]),
    Payment.aggregate([
      { $match: { vendorId: vendor._id, status: 'SUCCESS' } },
      { $group: { _id: null, total: { $sum: '$vendorAmount' } } }
    ]),
    Package.countDocuments({ vendorId: vendor._id }),
    Workspace.countDocuments({ vendorId: vendor._id })
  ]);

  const byStatus = Object.fromEntries(bookingStats.map((entry) => [entry._id, entry.count]));
  const totalBookings = bookingStats.reduce((sum, entry) => sum + entry.count, 0);

  return {
    hasProfile: true,
    vendorId: vendor._id,
    verificationStatus: vendor.verificationStatus,
    totalEnquiries,
    openEnquiries,
    totalQuotes,
    totalBookings,
    pendingRequests: byStatus.PAYMENT_PENDING || 0,
    activeBookings: (byStatus.CONFIRMED || 0) + (byStatus.IN_PROGRESS || 0),
    completedBookings: byStatus.COMPLETED || 0,
    totalRevenue: paymentStats[0]?.total || 0,
    packageCount,
    workspaceCount,
    ratingAvg: vendor.ratingAvg || 0,
    reviewCount: vendor.reviewCount || 0
  };
}
