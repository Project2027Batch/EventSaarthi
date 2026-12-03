export const USER_ROLES = {
  USER: "user",
  VENDOR: "vendor",
  ADMIN: "admin",
};

export const ROLE_DASHBOARD_HOME = {
  [USER_ROLES.USER]: "/dashboard/user",
  [USER_ROLES.VENDOR]: "/dashboard/vendor",
  [USER_ROLES.ADMIN]: "/dashboard/admin",
};

export const VENDOR_SPECIALIZATIONS = {
  photographer_videographer: {
    key: "photographer_videographer",
    label: "Photographer & Videographer",
    shortLabel: "Photo & Video",
    description:
      "Commercial, wedding, and event coverage with deliverable packages, equipment specs, and shoot schedules.",
    workspaceTitle: "Studio & Shoot Workspace",
    workspaceSubtitle:
      "Manage portfolio galleries, deliverable package builders, and confirmed shoot schedules.",
    serviceFields: [
      {
        name: "coverageHours",
        label: "Coverage Duration (Hours)",
        type: "number",
        placeholder: "8",
        required: true,
      },
      {
        name: "editedPhotosCount",
        label: "Edited Photos Deliverable",
        type: "number",
        placeholder: "250",
        required: false,
      },
      {
        name: "videoDeliverable",
        label: "Video Deliverable Spec",
        type: "text",
        placeholder: "4K Highlight Reel + Full Documentary",
        required: false,
      },
      {
        name: "equipmentSummary",
        label: "Camera & Lighting Gear",
        type: "text",
        placeholder: "Dual Full-Frame Mirrorless, Gimbal, Drone",
        required: false,
      },
      {
        name: "droneIncluded",
        label: "Aerial Drone Coverage Included",
        type: "checkbox",
      },
    ],
  },
  birthday_party: {
    key: "birthday_party",
    label: "Birthday Party Vendor",
    shortLabel: "Birthday & Decor",
    description:
      "Themed celebrations, guest-tier packages, decor installations, entertainment add-ons, and venue setup.",
    workspaceTitle: "Theme & Party Configurator",
    workspaceSubtitle:
      "Configure theme packages, guest-count tiers, add-on checklists, and venue setup timelines.",
    serviceFields: [
      {
        name: "themeStyle",
        label: "Theme Concept",
        type: "text",
        placeholder: "Minimalist Botanical / Cosmic / Custom Backdrop",
        required: true,
      },
      {
        name: "minGuests",
        label: "Minimum Guest Capacity",
        type: "number",
        placeholder: "25",
        required: true,
      },
      {
        name: "maxGuests",
        label: "Maximum Guest Capacity",
        type: "number",
        placeholder: "150",
        required: true,
      },
      {
        name: "setupLeadHours",
        label: "Venue Setup Lead Time (Hours)",
        type: "number",
        placeholder: "4",
        required: false,
      },
      {
        name: "entertainmentIncluded",
        label: "Includes Entertainment / Host Add-ons",
        type: "checkbox",
      },
    ],
  },
  event_organizer: {
    key: "event_organizer",
    label: "Event Organizer (Full-Service)",
    shortLabel: "Full-Service Organizer",
    description:
      "End-to-end event production, multi-vendor coordination, milestone tracking, and bespoke quotations.",
    workspaceTitle: "Production & Proposal Command",
    workspaceSubtitle:
      "Coordinate multi-vendor tasks, track event milestones, and issue custom client quotations.",
    serviceFields: [
      {
        name: "eventScale",
        label: "Target Event Scale",
        type: "text",
        placeholder: "Corporate Summit / Multi-Day Wedding / Gala",
        required: true,
      },
      {
        name: "vendorStreamsCount",
        label: "Coordinated Vendor Streams",
        type: "number",
        placeholder: "6",
        required: false,
      },
      {
        name: "planningLeadDays",
        label: "Minimum Planning Lead Time (Days)",
        type: "number",
        placeholder: "30",
        required: false,
      },
      {
        name: "onSiteTeamSize",
        label: "On-Site Production Crew Size",
        type: "number",
        placeholder: "5",
        required: false,
      },
      {
        name: "customQuotationRequired",
        label: "Requires Custom Quotation After Consultation",
        type: "checkbox",
      },
    ],
  },
  event_guider: {
    key: "event_guider",
    label: "Event Guider / Coordinator",
    shortLabel: "Guider & Logistics",
    description:
      "On-ground flow management, consultation sessions, guest routing, and hourly or day-rate coordination.",
    workspaceTitle: "Consultation & Logistics Desk",
    workspaceSubtitle:
      "Manage consultation time slots, crowd routing itineraries, and hourly or day-rate bookings.",
    serviceFields: [
      {
        name: "rateModel",
        label: "Rate Structure",
        type: "select",
        options: [
          { value: "hourly", label: "Hourly Rate" },
          { value: "daily", label: "Full-Day Rate" },
          { value: "session", label: "Consultation Session" },
        ],
        required: true,
      },
      {
        name: "sessionDurationHours",
        label: "Minimum Engagement (Hours)",
        type: "number",
        placeholder: "4",
        required: true,
      },
      {
        name: "crowdCapacityHandled",
        label: "Max Crowd / Guest Volume Managed",
        type: "number",
        placeholder: "500",
        required: false,
      },
      {
        name: "languagesSpoken",
        label: "Coordination Languages",
        type: "text",
        placeholder: "English, Hindi",
        required: false,
      },
      {
        name: "preEventWalkthrough",
        label: "Includes Pre-Event Venue Walkthrough",
        type: "checkbox",
      },
    ],
  },
};

export const VENDOR_SPECIALIZATION_LIST = Object.values(VENDOR_SPECIALIZATIONS);

export const BOOKING_STATUSES = [
  "Pending",
  "Confirmed",
  "In Progress",
  "Completed",
  "Cancelled",
];

export const STATUS_STYLES = {
  Pending: "bg-amber-50 text-amber-700 border-amber-200",
  Confirmed: "bg-blue-50 text-blue-700 border-blue-200",
  "In Progress": "bg-indigo-50 text-indigo-700 border-indigo-200",
  Completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Cancelled: "bg-slate-100 text-slate-600 border-slate-200",
  Approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Verified: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Paused: "bg-slate-100 text-slate-600 border-slate-200",
  Suspended: "bg-rose-50 text-rose-700 border-rose-200",
  Rejected: "bg-rose-50 text-rose-700 border-rose-200",
  Flagged: "bg-rose-50 text-rose-700 border-rose-200",
  Disputed: "bg-amber-50 text-amber-700 border-amber-200",
  Unverified: "bg-slate-100 text-slate-600 border-slate-200",
};
