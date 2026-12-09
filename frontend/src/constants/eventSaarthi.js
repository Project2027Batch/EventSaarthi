export const USER_ROLES = {
  USER: "CUSTOMER",
  VENDOR: "VENDOR",
  ADMIN: "ADMIN",
};

export const ROLE_LABELS = {
  [USER_ROLES.USER]: "Customer",
  [USER_ROLES.VENDOR]: "Vendor",
  [USER_ROLES.ADMIN]: "Admin",
};

export const ROLE_DASHBOARD_HOME = {
  [USER_ROLES.USER]: "/dashboard/user",
  [USER_ROLES.VENDOR]: "/dashboard/vendor",
  [USER_ROLES.ADMIN]: "/dashboard/admin",
};

export const VENDOR_PROFESSIONS = {
  Photographer: {
    key: "Photographer",
    label: "Photographer",
    shortLabel: "Photographer",
    description:
      "Wedding, portrait, and event coverage with deliverable kits, gear lists, and shoot calendars.",
    workspaceTitle: "Studio & Shoot Workspace",
    workspaceSubtitle:
      "Manage camera gear, client deliverable checklists, and confirmed shoot calendar entries.",
  },
  Caterer: {
    key: "Caterer",
    label: "Caterer",
    shortLabel: "Caterer",
    description:
      "Custom regional and multi-cuisine menus, per-plate pricing tiers, and hospitality staff.",
    workspaceTitle: "Catering & Menu Desk",
    workspaceSubtitle:
      "Configure per-plate pricing ranges, curated veg/non-veg menu items, and service staff capacity.",
  },
  Decorator: {
    key: "Decorator",
    label: "Decorator",
    shortLabel: "Decorator",
    description:
      "Bespoke floral themes, stage installations, mandap concepts, and decor inventory.",
    workspaceTitle: "Theme & Decor Configurator",
    workspaceSubtitle:
      "Maintain signature decor themes with base pricing, reference galleries, and materials inventory.",
  },
  Venue: {
    key: "Venue",
    label: "Venue",
    shortLabel: "Venue",
    description:
      "Banquet halls, outdoor lawns, and celebration spaces with capacity and facility details.",
    workspaceTitle: "Venue & Hall Operations",
    workspaceSubtitle:
      "Configure available event halls, guest capacities, day rates, and on-site venue facilities.",
  },
  "Makeup Artist": {
    key: "Makeup Artist",
    label: "Makeup Artist",
    shortLabel: "Makeup Artist",
    description:
      "Bridal, party, and editorial styling with luxury kit brands and trial sessions.",
    workspaceTitle: "Beauty & Styling Studio",
    workspaceSubtitle:
      "Showcase makeup specialties, kit brands, session rates, and trial session availability.",
  },
  Transportation: {
    key: "Transportation",
    label: "Transportation",
    shortLabel: "Transportation",
    description:
      "Guest shuttles, luxury bridal cars, and fleet logistics across event cities.",
    workspaceTitle: "Fleet & Logistics Desk",
    workspaceSubtitle:
      "Manage vehicle fleet models, passenger capacities, day pricing, and operating service areas.",
  },
  DJ: {
    key: "DJ",
    label: "DJ",
    shortLabel: "DJ",
    description:
      "Live DJ sets, concert sound rigs, lighting production, and curated music genres.",
    workspaceTitle: "Audio & Entertainment Console",
    workspaceSubtitle:
      "List music genres, sound & lighting equipment, and standard performance durations.",
  },
};

export const VENDOR_PROFESSION_LIST = Object.values(VENDOR_PROFESSIONS);

export const VENDOR_VERIFICATION_STATUSES = [
  "Draft",
  "Pending",
  "Under Review",
  "Verified",
  "Rejected",
  "Suspended",
];

export const ENQUIRY_STATUSES = ["OPEN", "QUOTED", "CLOSED"];

export const QUOTE_STATUSES = ["QUOTE_SENT", "NEGOTIATION", "ACCEPTED", "REJECTED"];

export const BOOKING_STATUSES = [
  "PAYMENT_PENDING",
  "CONFIRMED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLATION_REQUESTED",
  "CANCELLED",
  "REFUND_PENDING",
  "REFUNDED",
];

export const STATUS_STYLES = {
  Draft: "bg-slate-100 text-slate-600 border-slate-200",
  Pending: "bg-amber-50 text-amber-700 border-amber-200",
  "Under Review": "bg-blue-50 text-blue-700 border-blue-200",
  Verified: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Rejected: "bg-rose-50 text-rose-700 border-rose-200",
  Suspended: "bg-rose-50 text-rose-700 border-rose-200",

  OPEN: "bg-blue-50 text-blue-700 border-blue-200",
  QUOTED: "bg-indigo-50 text-indigo-700 border-indigo-200",
  CLOSED: "bg-slate-100 text-slate-600 border-slate-200",

  QUOTE_SENT: "bg-indigo-50 text-indigo-700 border-indigo-200",
  NEGOTIATION: "bg-amber-50 text-amber-700 border-amber-200",
  ACCEPTED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  REJECTED: "bg-rose-50 text-rose-700 border-rose-200",

  PAYMENT_PENDING: "bg-amber-50 text-amber-700 border-amber-200",
  CONFIRMED: "bg-blue-50 text-blue-700 border-blue-200",
  IN_PROGRESS: "bg-indigo-50 text-indigo-700 border-indigo-200",
  COMPLETED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  CANCELLATION_REQUESTED: "bg-orange-50 text-orange-700 border-orange-200",
  CANCELLED: "bg-slate-100 text-slate-600 border-slate-200",
  REFUND_PENDING: "bg-amber-50 text-amber-700 border-amber-200",
  REFUNDED: "bg-slate-100 text-slate-700 border-slate-200",

  Active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Paused: "bg-slate-100 text-slate-600 border-slate-200",
  PENDING: "bg-amber-50 text-amber-700 border-amber-200",
  CONTACTED: "bg-blue-50 text-blue-700 border-blue-200",
  Unverified: "bg-slate-100 text-slate-600 border-slate-200",
  "Not Created": "bg-slate-100 text-slate-600 border-slate-200",
};
