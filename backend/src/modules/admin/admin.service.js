import { User } from '../auth/user.model.js';
import { AdminAuditLog, AdminProfile } from '../../database/models/admin.model.js';
import { CustomerProfile } from '../../database/models/customer.model.js';
import { Vendor } from '../vendors/vendor.model.js';
import { Package } from '../vendors/package.model.js';
import { Workspace } from '../workspaces/workspace.model.js';
import { Enquiry } from '../enquiries/enquiry.model.js';
import { Quote } from '../quotes/quote.model.js';
import { Booking } from '../bookings/booking.model.js';
import { Payment } from '../payments/payment.model.js';
import { CallbackRequest } from '../callbacks/callback.model.js';
import { escapeRegex } from '../vendors/vendors.service.js';

/**
 * Computes platform-wide analytics and recent live activity across all collections.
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
    totalWorkspaces,
    totalCustomerProfiles,
    auditLogCount,
    pendingCallbacks,
    recentUsers,
    recentVendors,
    recentBookings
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
    Workspace.countDocuments(),
    CustomerProfile.countDocuments(),
    AdminAuditLog.countDocuments(),
    CallbackRequest.countDocuments({ status: 'PENDING' }),
    User.find()
      .select('name email role city isSuspended createdAt')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Vendor.find()
      .populate('userId', 'name email')
      .select('businessName professions verificationStatus location.city createdAt userId')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Booking.find()
      .populate('customerId', 'name email')
      .populate('vendorId', 'businessName')
      .select('customerId vendorId eventDate totalAmount status createdAt')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean()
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
    draftVendors: vendorStatusMap.Draft || 0,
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
    totalWorkspaces,
    totalCustomerProfiles,
    auditLogCount,
    pendingCallbacks,
    totalRevenue: paymentTotals[0]?.totalRevenue || 0,
    platformFees: paymentTotals[0]?.platformFees || 0,
    recentUsers,
    recentVendors,
    recentBookings
  };
}

/**
 * Lists all vendors with owner details, published packages, and multi-profession workspaces.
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
  const [packages, workspaces, enquiryCounts, bookingCounts] = vendorIds.length
    ? await Promise.all([
      Package.find({ vendorId: { $in: vendorIds } })
        .populate('serviceId', 'name slug')
        .sort({ createdAt: -1 })
        .lean(),
      Workspace.find({ vendorId: { $in: vendorIds } }).lean(),
      Enquiry.aggregate([
        { $match: { vendorId: { $in: vendorIds } } },
        { $group: { _id: '$vendorId', count: { $sum: 1 } } }
      ]),
      Booking.aggregate([
        { $match: { vendorId: { $in: vendorIds } } },
        { $group: { _id: '$vendorId', count: { $sum: 1 } } }
      ])
    ])
    : [[], [], [], []];

  const packagesByVendor = new Map();
  for (const pkg of packages) {
    const key = pkg.vendorId.toString();
    if (!packagesByVendor.has(key)) packagesByVendor.set(key, []);
    packagesByVendor.get(key).push(pkg);
  }

  const workspacesByVendor = new Map();
  for (const ws of workspaces) {
    const key = ws.vendorId.toString();
    if (!workspacesByVendor.has(key)) workspacesByVendor.set(key, []);
    workspacesByVendor.get(key).push(ws);
  }

  const enquiriesMap = new Map(enquiryCounts.map((e) => [e._id.toString(), e.count]));
  const bookingsMap = new Map(bookingCounts.map((b) => [b._id.toString(), b.count]));

  return {
    vendors: vendors.map((vendor) => {
      const id = vendor._id.toString();
      const vendorPackages = packagesByVendor.get(id) || [];
      const vendorWorkspaces = workspacesByVendor.get(id) || [];
      return {
        ...vendor,
        packages: vendorPackages,
        packageCount: vendorPackages.length,
        workspaces: vendorWorkspaces,
        workspaceCount: vendorWorkspaces.length,
        enquiryCount: enquiriesMap.get(id) || 0,
        bookingCount: bookingsMap.get(id) || 0
      };
    }),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
}

/**
 * Lists all users enriched with their CustomerProfile, Vendor profile, or AdminProfile data.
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

  const userIds = users.map((user) => user._id);
  const [customerProfiles, vendorProfiles, adminProfiles] = userIds.length
    ? await Promise.all([
      CustomerProfile.find({ userId: { $in: userIds } }).lean(),
      Vendor.find({ userId: { $in: userIds } })
        .select('userId businessName professions verificationStatus location.city')
        .lean(),
      AdminProfile.find({ userId: { $in: userIds } }).lean()
    ])
    : [[], [], []];

  const customerMap = new Map(customerProfiles.map((c) => [c.userId.toString(), c]));
  const vendorMap = new Map(vendorProfiles.map((v) => [v.userId.toString(), v]));
  const adminMap = new Map(adminProfiles.map((a) => [a.userId.toString(), a]));

  return {
    users: users.map((user) => {
      const id = user._id.toString();
      return {
        ...user,
        customerProfile: customerMap.get(id) || null,
        vendorProfile: vendorMap.get(id) || null,
        adminProfile: adminMap.get(id) || null
      };
    }),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
}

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

export async function queryAllEnquiries({ status, page = 1, limit = 20 }) {
  const filter = status ? { status } : {};
  const [enquiries, total] = await Promise.all([
    Enquiry.find(filter)
      .populate('customerId', 'name email phone')
      .populate('vendorId', 'businessName professions location.city')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Enquiry.countDocuments(filter)
  ]);

  return {
    enquiries,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
}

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
 * Lists callback requests submitted by visitors/customers for admin follow-up.
 */
export async function queryCallbackRequests({ status, page = 1, limit = 20 } = {}) {
  const filter = status ? { status } : {};
  const [callbacks, total] = await Promise.all([
    CallbackRequest.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    CallbackRequest.countDocuments(filter)
  ]);

  return {
    callbacks,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
}
