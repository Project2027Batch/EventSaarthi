import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import '../config/loadEnv.js';
import { connectDB } from '../config/db.js';
import { User } from '../modules/auth/user.model.js';
import { CustomerProfile } from '../database/models/customer.model.js';
import { AdminProfile, AdminAuditLog } from '../database/models/admin.model.js';
import { Category } from '../modules/catalog/category.model.js';
import { Service } from '../modules/catalog/service.model.js';
import { Vendor } from '../modules/vendors/vendor.model.js';
import { Package } from '../modules/vendors/package.model.js';
import { Workspace, workspaceModels } from '../modules/workspaces/workspace.model.js';

const TEST_PASSWORD = 'Password123!';

const categoryData = [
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
    description: 'Photography services for celebrations and events.',
    services: [
      { name: 'Wedding Photography', slug: 'wedding-photography', eventTypes: ['Wedding'] },
      { name: 'Pre-Wedding Shoot', slug: 'pre-wedding-shoot', eventTypes: ['Wedding'] },
      { name: 'Event Photography', slug: 'event-photography', eventTypes: ['Birthday', 'Corporate'] }
    ]
  },
  {
    name: 'Entertainment',
    slug: 'entertainment',
    description: 'Music and entertainment for memorable events.',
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
  }
];

const userData = [
  { key: 'admin', name: 'EventSaarthi Admin', email: 'admin@eventsaarthi.com', role: 'ADMIN' },
  { key: 'customer', name: 'Demo Customer', email: 'customer@eventsaarthi.com', role: 'CUSTOMER' },
  { key: 'vendor', name: 'Aarav Sharma', email: 'vendor@eventsaarthi.com', role: 'VENDOR' },
  { key: 'vendorDelhi', name: 'Simran Kaur', email: 'vendor.delhi@eventsaarthi.com', role: 'VENDOR' },
  { key: 'vendorMumbai', name: 'Rohan Mehta', email: 'vendor.mumbai@eventsaarthi.com', role: 'VENDOR' },
  { key: 'vendorJaipur', name: 'Ishita Rathore', email: 'vendor.jaipur@eventsaarthi.com', role: 'VENDOR' }
];

const vendorData = [
  {
    userKey: 'vendor',
    businessName: 'Himalayan Frames & Events',
    about: 'Wedding photography, candid storytelling, and curated floral stage styling.',
    professions: ['Photographer', 'Decorator'],
    location: {
      city: 'Chandigarh',
      state: 'Chandigarh',
      address: 'Sector 17, Chandigarh',
      coordinates: { type: 'Point', coordinates: [76.7794, 30.7333] }
    },
    experienceYears: 8,
    ratingAvg: 4.8,
    reviewCount: 42,
    portfolio: [
      { url: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80', type: 'image' },
      { url: 'https://images.unsplash.com/photo-1537633552985-df8429e8048b?auto=format&fit=crop&w=1200&q=80', type: 'image' }
    ],
    packages: [
      { serviceSlug: 'wedding-photography', title: 'Wedding Story', description: 'Candid coverage for your wedding day.', price: 85000, duration: '8 hours', deliverables: ['Two photographers', 'Edited digital gallery', 'Highlight film'] },
      { serviceSlug: 'pre-wedding-shoot', title: 'Pre-Wedding Session', description: 'A relaxed couple portrait session at one location.', price: 30000, duration: '4 hours', deliverables: ['One photographer', '40 edited images', 'Online gallery'] },
      { serviceSlug: 'stage-decoration', title: 'Himalayan Floral Stage', description: 'Minimal botanical stage styling for evening receptions.', price: 55000, duration: 'Event day', deliverables: ['Backdrop installation', 'Fresh florals', 'Ambient uplighting'] }
    ],
    workspaces: [
      {
        professionType: 'Photographer',
        equipment: ['Full-frame cameras', 'Prime lenses', 'Drone'],
        deliverablesList: ['Edited photographs', 'Online gallery', 'Highlight film'],
        shootCalendar: []
      },
      {
        professionType: 'Decorator',
        themes: [
          { name: 'Botanical Minimal', basePrice: 55000, images: ['https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=1200&q=80'] }
        ],
        materialsInventory: ['Timber arches', 'Warm string lights', 'Seasonal florals']
      }
    ]
  },
  {
    userKey: 'vendorDelhi',
    businessName: 'Dilli Dawat Caterers',
    about: 'North Indian menus and attentive catering for weddings and corporate events.',
    profession: 'Caterer',
    location: {
      city: 'Delhi',
      state: 'Delhi',
      address: 'Connaught Place, New Delhi',
      coordinates: { type: 'Point', coordinates: [77.209, 28.6139] }
    },
    experienceYears: 12,
    ratingAvg: 4.7,
    reviewCount: 68,
    portfolio: [
      { url: 'https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=1200&q=80', type: 'image' },
      { url: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1200&q=80', type: 'image' }
    ],
    packages: [
      { serviceSlug: 'wedding-catering', title: 'Celebration Feast', description: 'A flexible North Indian wedding menu.', price: 1200, duration: 'Per guest', deliverables: ['Welcome drinks', 'Four-course buffet', 'Service staff'] },
      { serviceSlug: 'corporate-catering', title: 'Boardroom Lunch', description: 'A polished meal service for corporate gatherings.', price: 850, duration: 'Per guest', deliverables: ['Seasonal menu', 'Delivery and setup', 'Dietary labels'] }
    ],
    workspace: {
      perPlatePricing: { min: 850, max: 1800 },
      menuItems: [
        { name: 'Paneer tikka', category: 'Starter', isVeg: true },
        { name: 'Chicken biryani', category: 'Main course', isVeg: false }
      ],
      staffCount: 35
    }
  },
  {
    userKey: 'vendorMumbai',
    businessName: 'Mumbai Grand Banquets',
    about: 'Elegant indoor halls with full-service event support in the heart of Mumbai.',
    profession: 'Venue',
    location: {
      city: 'Mumbai',
      state: 'Maharashtra',
      address: 'Bandra West, Mumbai',
      coordinates: { type: 'Point', coordinates: [72.8777, 19.076] }
    },
    experienceYears: 15,
    ratingAvg: 4.6,
    reviewCount: 53,
    portfolio: [
      { url: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=80', type: 'image' },
      { url: 'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=1200&q=80', type: 'image' }
    ],
    packages: [
      { serviceSlug: 'wedding-venue', title: 'Grand Wedding Hall', description: 'An elegant hall for a full-day wedding celebration.', price: 250000, duration: '12 hours', deliverables: ['Main hall access', 'Basic lighting', 'Guest seating'] },
      { serviceSlug: 'banquet-hall', title: 'Intimate Celebration', description: 'A comfortable space for smaller events.', price: 120000, duration: '8 hours', deliverables: ['Banquet hall access', 'Tables and chairs', 'Event coordinator'] }
    ],
    workspace: {
      halls: [
        { name: 'Grand Ballroom', capacity: 600, pricePerDay: 250000 },
        { name: 'Garden Hall', capacity: 180, pricePerDay: 120000 }
      ],
      facilities: ['Air conditioning', 'Parking', 'Stage', 'Wheelchair access']
    }
  },
  {
    userKey: 'vendorJaipur',
    businessName: 'Jaipur Royal Decor',
    about: 'Thoughtful floral styling and traditional Rajasthani wedding decor.',
    profession: 'Decorator',
    location: {
      city: 'Jaipur',
      state: 'Rajasthan',
      address: 'Civil Lines, Jaipur',
      coordinates: { type: 'Point', coordinates: [75.7873, 26.9124] }
    },
    experienceYears: 10,
    ratingAvg: 4.9,
    reviewCount: 37,
    portfolio: [
      { url: 'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=1200&q=80', type: 'image' },
      { url: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=1200&q=80', type: 'image' }
    ],
    packages: [
      { serviceSlug: 'wedding-decoration', title: 'Royal Wedding Theme', description: 'A coordinated floral and traditional wedding setup.', price: 180000, duration: 'Event day', deliverables: ['Mandap decor', 'Entry installation', 'Fresh floral styling'] },
      { serviceSlug: 'stage-decoration', title: 'Signature Stage', description: 'A custom stage design for celebrations and receptions.', price: 65000, duration: 'Event day', deliverables: ['Stage backdrop', 'Floral accents', 'Setup and teardown'] }
    ],
    workspace: {
      themes: [
        { name: 'Royal Marigold', basePrice: 180000, images: ['https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=1200&q=80'] },
        { name: 'Desert Rose', basePrice: 145000, images: ['https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=1200&q=80'] }
      ],
      materialsInventory: ['Marigold garlands', 'Brass lanterns', 'Floral arches']
    }
  }
];

async function clearSeedCollections() {
  await Package.deleteMany({});
  await Workspace.deleteMany({});
  await Vendor.deleteMany({});
  await CustomerProfile.deleteMany({});
  await AdminProfile.deleteMany({});
  await AdminAuditLog.deleteMany({});
  await Service.deleteMany({});
  await Category.deleteMany({});
  await User.deleteMany({});
}

async function createSeedData() {
  await clearSeedCollections();

  const categories = await Category.insertMany(
    categoryData.map(({ services, ...category }) => category)
  );
  const categoryBySlug = new Map(categories.map((category) => [category.slug, category]));
  const services = await Service.insertMany(
    categoryData.flatMap((category) => category.services.map((service) => ({
      ...service,
      categoryId: categoryBySlug.get(category.slug)._id
    })))
  );
  const serviceBySlug = new Map(services.map((service) => [service.slug, service]));

  const passwordHash = await bcrypt.hash(TEST_PASSWORD, 12);
  const users = await User.insertMany(userData.map(({ key, ...user }) => ({
    ...user,
    passwordHash,
    isVerified: true
  })));
  const userByKey = new Map(userData.map((user, index) => [user.key, users[index]]));

  const vendors = await Vendor.insertMany(vendorData.map((vendor) => {
    const { userKey, profession, professions, packages, workspace, workspaces, ...profile } = vendor;
    return {
      ...profile,
      userId: userByKey.get(userKey)._id,
      professions: professions || [profession],
      verificationStatus: 'Verified',
      logoUrl: profile.portfolio[0].url,
      coverImageUrl: profile.portfolio[1].url,
      documents: [{
        type: 'BUSINESS_LICENSE',
        url: `https://example.com/demo-documents/${userKey}.pdf`
      }],
      availability: []
    };
  }));
  const vendorByUserKey = new Map(vendorData.map((vendor, index) => [vendor.userKey, vendors[index]]));

  const packageDocs = await Package.insertMany(vendorData.flatMap((vendor) => vendor.packages.map((vendorPackage) => ({
    ...vendorPackage,
    vendorId: vendorByUserKey.get(vendor.userKey)._id,
    serviceId: serviceBySlug.get(vendorPackage.serviceSlug)._id
  }))));

  const workspaceCreates = vendorData.flatMap((vendor) => {
    const vendorId = vendorByUserKey.get(vendor.userKey)._id;
    if (Array.isArray(vendor.workspaces)) {
      return vendor.workspaces.map(({ professionType, ...wsData }) =>
        workspaceModels[professionType].create({
          vendorId,
          professionType,
          ...wsData
        })
      );
    }
    const workspaceModel = workspaceModels[vendor.profession];
    return [
      workspaceModel.create({
        vendorId,
        professionType: vendor.profession,
        ...vendor.workspace
      })
    ];
  });

  await Promise.all(workspaceCreates);

  const adminUser = userByKey.get('admin');
  const customerUser = userByKey.get('customer');
  await CustomerProfile.create({
    userId: customerUser._id,
    preferredCities: ['Delhi', 'Chandigarh'],
    preferredEventTypes: ['Wedding', 'Birthday'],
    eventPlans: [
      {
        title: 'Winter Wedding Celebration',
        eventType: 'Wedding',
        eventDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
        city: 'Delhi',
        guestCount: 250,
        budget: 500000,
        notes: 'Looking for candid photography and floral stage decor.'
      }
    ]
  });

  await AdminProfile.create({
    userId: adminUser._id,
    department: 'Platform Governance',
    lastLoginAt: new Date()
  });

  await AdminAuditLog.create(
    vendors.map((vendor) => ({
      adminUserId: adminUser._id,
      action: 'VENDOR_VERIFIED',
      targetType: 'VENDOR',
      targetId: vendor._id,
      details: { verificationStatus: 'Verified', reason: 'Initial platform verification' }
    }))
  );

  return {
    categories,
    services,
    users,
    vendors,
    packageCount: packageDocs.length,
    workspaceCount: workspaceCreates.length
  };
}

function getSafeErrorMessage(error) {
  const message = error instanceof Error ? error.message : String(error);
  const uri = process.env.MONGODB_URI;

  if (uri && message.includes(uri)) {
    return message.split(uri).join('[MongoDB URI redacted]');
  }

  return message.replace(/mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi, '[MongoDB URI redacted]');
}

async function runSeed() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to clear seed collections when NODE_ENV is production.');
  }

  let connected = false;
  try {
    await connectDB();
    connected = true;
    const { categories, services, users, vendors, packageCount, workspaceCount } = await createSeedData();
    console.log(`Seed complete: ${users.length} users, ${categories.length} categories, ${services.length} services, ${vendors.length} vendors, ${packageCount} packages, ${workspaceCount} workspaces.`);
    console.log(`Test credentials (password for all accounts: ${TEST_PASSWORD})`);
    console.log(`Admin: ${userData[0].email}`);
    console.log(`Customer: ${userData[1].email}`);
    console.log('Vendors:');
    for (const user of userData.filter(({ role }) => role === 'VENDOR')) {
      console.log(`- ${user.email}`);
    }
  } catch (error) {
    console.error(`Database seeding failed: ${getSafeErrorMessage(error)}`);
    process.exitCode = 1;
  } finally {
    if (connected) await mongoose.disconnect();
  }
}

const isDirectExecution = process.argv[1]
  && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;

if (isDirectExecution) {
  await runSeed();
}
