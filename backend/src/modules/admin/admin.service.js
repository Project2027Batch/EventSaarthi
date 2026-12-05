import { User } from '../auth/user.model.js';
import { AdminAuditLog } from '../../database/models/admin.model.js';
import { CustomerProfile } from '../../database/models/customer.model.js';
import { Vendor } from '../vendors/vendor.model.js';
import { Package } from '../vendors/package.model.js';
import { Enquiry } from '../enquiries/enquiry.model.js';
import { Quote } from '../quotes/quote.model.js';
import { Booking } from '../bookings/booking.model.js';
import { Payment } from '../payments/payment.model.js';
import { escapeRegex } from '../vendors/vendors.service.js';

/**
 * Computes platform-wide analytics across users, vendors, bookings, and payments.
 */
export async function getPlatformAnalytics() {
  const [
    userRoleStats,
    suspendedUsers,
    vendorStatusStats,
    vendorsByProfession,
    bookingStatusStats,
    paymentTotals,
    totalEnquiries,
    totalQuotes,
    totalPackages,
    totalCustomerProfiles,
    auditLogCount
  ] = await Promise.all([
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    User.countDocuments({ isSuspended: true }),
    Vendor.aggregate([{ $group: { _id: '$verificationStatus', count: { $sum: 1 } } }]),
    Vendor.aggregate([
      { $unwind: '$professions' },
      { $group: { _id: '$professions', count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } }
    ]),
    Booking.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Payment.aggregate([
      { $match: { status: 'SUCCESS' } },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$amount' },
          platformFees: { $sum: '$platformFee' }
        }
      }
    ]),
    Enquiry.countDocuments(),
    Quote.countDocuments(),
    Package.countDocuments(),
    CustomerProfile.countDocuments(),
    AdminAuditLog.countDocuments()
  ]);

  const roleMap = Object.fromEntries(userRoleStats.map((entry) => [entry._id, entry.count]));
  const vendorStatusMap = Object.fromEntries(
    vendorStatusStats.map((entry) => [entry._id, entry.count])
  );
  const bookingStatusMap = Object.fromEntries(
    bookingStatusStats.map((entry) => [entry._id, entry.count])
  );

  const totalUsers = userRoleStats.reduce((sum, entry) => sum + entry.count, 0);
  const totalVendors = vendorStatusStats.reduce((sum, entry) => sum + entry.count, 0);
  const totalBookings = bookingStatusStats.reduce((sum, entry) => sum + entry.count, 0);

  return {
    totalUsers,
    suspendedUsers,
    usersByRole: {
      CUSTOMER: roleMap.CUSTOMER || 0,
      VENDOR: roleMap.VENDOR || 0,
      ADMIN: roleMap.ADMIN || 0
    },
    totalVendors,
    activeVendors: vendorStatusMap.Verified || 0,
    pendingVendors: (vendorStatusMap.Pending || 0) + (vendorStatusMap['Under Review'] || 0),
    suspendedVendors: vendorStatusMap.Suspended || 0,
    rejectedVendors: vendorStatusMap.Rejected || 0,
    vendorsByStatus: vendorStatusMap,
    vendorsByProfession: vendorsByProfession.map((item) => ({
      profession: item._id,
      count: item.count
    })),
    totalBookings,
    bookingsByStatus: bookingStatusMap,
    totalEnquiries,
    totalQuotes,
    totalPackages,
    totalCustomerProfiles,
    auditLogCount,
    totalRevenue: paymentTotals[0]?.totalRevenue || 0,
    platformFees: paymentTotals[0]?.platformFees || 0
  };
}

/**
 * Lists recent administrative governance audit logs from `admin_audit_logs`.
 */
export async function queryAdminAuditLogs({ page = 1, limit = 25 } = {}) {
  const [logs, total] = await Promise.all([
    AdminAuditLog.find()
      .populate('adminUserId', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    AdminAuditLog.countDocuments()
  ]);

  return {
    logs,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
}

/**
 * Lists all vendors for admin governance with search, status, profession, and pagination.
 */
export async function queryAllVendors({
  search,
  verificationStatus,
  profession,
  page,
  limit
}) {
  const filter = {};
  if (verificationStatus) {
    filter.verificationStatus = verificationStatus;
  }
  if (profession) {
    filter.professions = profession;
  }
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    const matchingUsers = await User.find({
      $or: [{ name: regex }, { email: regex }]
    }).select('_id').lean();
    const userIds = matchingUsers.map((user) => user._id);

    filter.$or = [
      { businessName: regex },
      { 'location.city': regex },
      ...(userIds.length > 0 ? [{ userId: { $in: userIds } }] : [])
    ];
  }

  const [vendors, total] = await Promise.all([
    Vendor.find(filter)
      .populate('userId', 'name email phone isSuspended')
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Vendor.countDocuments(filter)
  ]);

  const vendorIds = vendors.map((vendor) => vendor._id);
  const packageCounts = vendorIds.length
    ? await Package.aggregate([
      { $match: { vendorId: { $in: vendorIds } } },
      { $group: { _id: '$vendorId', count: { $sum: 1 } } }
    ])
    : [];
  const countMap = new Map(packageCounts.map((item) => [item._id.toString(), item.count]));

  return {
    vendors: vendors.map((vendor) => ({
      ...vendor,
      packageCount: countMap.get(vendor._id.toString()) || 0
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
}

/**
 * Lists all users for admin directory and access control.
 */
export async function queryAllUsers({ search, role, status, page, limit }) {
  const filter = {};
  if (role) {
    filter.role = role;
  }
  if (status === 'suspended') {
    filter.isSuspended = true;
  } else if (status === 'active') {
    filter.isSuspended = { $ne: true };
  }
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { city: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .select('-passwordHash -refreshToken')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    User.countDocuments(filter)
  ]);

  return {
    users,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
}

/**
 * Lists all bookings across the platform for admin oversight.
 */
export async function queryAllBookings({ status, page, limit }) {
  const filter = status ? { status } : {};

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate('customerId', 'name email phone')
      .populate('vendorId', 'businessName professions location.city')
      .populate('quoteId', 'items deliverables totalAmount')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Booking.countDocuments(filter)
  ]);

  return {
    bookings,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
}

/**
 * Lists all vendor packages across the platform for admin moderation.
 */
export async function queryAllPackages({ search, page, limit }) {
  const filter = {};
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: regex }, { description: regex }];
  }

  const [packages, total] = await Promise.all([
    Package.find(filter)
      .populate('vendorId', 'businessName location.city verificationStatus')
      .populate('serviceId', 'name slug')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Package.countDocuments(filter)
  ]);

  return {
    packages,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
}
