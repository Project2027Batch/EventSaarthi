import bcrypt from 'bcryptjs';
import { User } from '../modules/auth/user.model.js';
import { Category } from '../modules/catalog/category.model.js';
import { Service } from '../modules/catalog/service.model.js';
import { ensureAdminProfile } from './roleProfiles.js';

export const DEFAULT_CATALOG = [
  {
    name: 'Venue',
    slug: 'venue',
    description: 'Wedding, party, and corporate event venues.',
    services: [
      { name: 'Wedding Venue', slug: 'wedding-venue', eventTypes: ['Wedding'] },
      { name: 'Banquet Hall', slug: 'banquet-hall', eventTypes: ['Wedding', 'Birthday', 'Corporate'] },
      { name: 'Outdoor Venue', slug: 'outdoor-venue', eventTypes: ['Wedding', 'Birthday'] }
    ]
  },
  {
    name: 'Catering',
    slug: 'catering',
    description: 'Food and beverage services for events.',
    services: [
      { name: 'Wedding Catering', slug: 'wedding-catering', eventTypes: ['Wedding'] },
      { name: 'Buffet Catering', slug: 'buffet-catering', eventTypes: ['Wedding', 'Birthday', 'Corporate'] },
      { name: 'Corporate Catering', slug: 'corporate-catering', eventTypes: ['Corporate'] }
    ]
  },
  {
    name: 'Decoration',
    slug: 'decoration',
    description: 'Event themes, floral styling, and stage decoration.',
    services: [
      { name: 'Wedding Decoration', slug: 'wedding-decoration', eventTypes: ['Wedding'] },
      { name: 'Floral Decoration', slug: 'floral-decoration', eventTypes: ['Wedding', 'Birthday'] },
      { name: 'Stage Decoration', slug: 'stage-decoration', eventTypes: ['Wedding', 'Birthday', 'Corporate'] }
    ]
  },
  {
    name: 'Photography',
    slug: 'photography',
    description: 'Photography and videography services for celebrations and events.',
    services: [
      { name: 'Wedding Photography', slug: 'wedding-photography', eventTypes: ['Wedding'] },
      { name: 'Pre-Wedding Shoot', slug: 'pre-wedding-shoot', eventTypes: ['Wedding'] },
      { name: 'Event Photography', slug: 'event-photography', eventTypes: ['Birthday', 'Corporate'] }
    ]
  },
  {
    name: 'Entertainment',
    slug: 'entertainment',
    description: 'Music, DJs, and entertainment for memorable events.',
    services: [
      { name: 'DJ Services', slug: 'dj-services', eventTypes: ['Wedding', 'Birthday', 'Corporate'] },
      { name: 'Live Music', slug: 'live-music', eventTypes: ['Wedding', 'Corporate'] },
      { name: 'Event Anchoring', slug: 'event-anchoring', eventTypes: ['Wedding', 'Birthday', 'Corporate'] }
    ]
  },
  {
    name: 'Beauty & Styling',
    slug: 'beauty-styling',
    description: 'Makeup and styling services for event guests and wedding parties.',
    services: [
      { name: 'Bridal Makeup', slug: 'bridal-makeup', eventTypes: ['Wedding'] },
      { name: 'Hair Styling', slug: 'hair-styling', eventTypes: ['Wedding', 'Birthday'] },
      { name: 'Groom Styling', slug: 'groom-styling', eventTypes: ['Wedding'] }
    ]
  },
  {
    name: 'Transportation',
    slug: 'transportation',
    description: 'Guest shuttles, luxury wedding cars, and fleet logistics.',
    services: [
      { name: 'Luxury Bridal Car', slug: 'luxury-bridal-car', eventTypes: ['Wedding'] },
      { name: 'Guest Shuttle Bus', slug: 'guest-shuttle-bus', eventTypes: ['Wedding', 'Corporate'] }
    ]
  }
];

/**
 * Ensures the single predefined platform administrator exists based on .env credentials.
 */
export async function ensurePredefinedAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase() || 'admin@eventsaarthi.com';
  const password = process.env.ADMIN_PASSWORD || 'Admin@12345';
  const name = process.env.ADMIN_NAME?.trim() || 'EventSaarthi Admin';

  if (!email || !password) {
    return null;
  }

  const saltRounds = Number.parseInt(process.env.BCRYPT_SALT_ROUNDS || '12', 10);
  const passwordHash = await bcrypt.hash(password, saltRounds);

  const adminUser = await User.findOneAndUpdate(
    { email },
    {
      $set: {
        name,
        email,
        role: 'ADMIN',
        isVerified: true,
        isSuspended: false,
        passwordHash
      }
    },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );

  await ensureAdminProfile(adminUser._id);
  return adminUser;
}

/**
 * Seeds base marketplace service categories/services only when the catalog is empty.
 */
export async function ensureDefaultCatalog() {
  const existingCategories = await Category.countDocuments();
  if (existingCategories > 0) {
    return { createdCategories: 0, createdServices: 0 };
  }

  const categories = await Category.insertMany(
    DEFAULT_CATALOG.map(({ services, ...category }) => category)
  );
  const categoryBySlug = new Map(categories.map((category) => [category.slug, category]));
  const services = await Service.insertMany(
    DEFAULT_CATALOG.flatMap((category) =>
      category.services.map((service) => ({
        ...service,
        categoryId: categoryBySlug.get(category.slug)._id
      }))
    )
  );

  return {
    createdCategories: categories.length,
    createdServices: services.length
  };
}

export async function bootstrapPlatform() {
  const admin = await ensurePredefinedAdmin();
  const catalog = await ensureDefaultCatalog();
  if (admin) {
    console.log(`Predefined admin ready: ${admin.email}`);
  }
  if (catalog.createdCategories > 0) {
    console.log(`Initialized catalog: ${catalog.createdCategories} categories, ${catalog.createdServices} services`);
  }
}
