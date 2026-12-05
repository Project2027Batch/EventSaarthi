import { CustomerProfile } from './models/customer.model.js';
import { AdminProfile, AdminAuditLog } from './models/admin.model.js';

/**
 * Ensures a dedicated document exists in the `customers` collection for a CUSTOMER user.
 */
export async function ensureCustomerProfile(userId, seedFavorites = []) {
  return CustomerProfile.findOneAndUpdate(
    { userId },
    {
      $setOnInsert: {
        userId,
        ...(seedFavorites.length ? { favoriteVendors: seedFavorites } : {})
      }
    },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
}

/**
 * Ensures a dedicated document exists in the `admins` collection and refreshes lastLoginAt.
 */
export async function ensureAdminProfile(userId, { touchLogin = false } = {}) {
  const update = {
    $setOnInsert: { userId }
  };
  if (touchLogin) {
    update.$set = { lastLoginAt: new Date() };
  }
  return AdminProfile.findOneAndUpdate(
    { userId },
    update,
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
}

/**
 * Persists an administrative governance audit entry in `admin_audit_logs`.
 */
export async function recordAdminAudit({
  adminUserId,
  action,
  targetType,
  targetId,
  details
}) {
  return AdminAuditLog.create({
    adminUserId,
    action,
    targetType,
    targetId,
    details
  });
}
