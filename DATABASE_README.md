# EventSaarthi — MongoDB Atlas Database Architecture & Schema Guide

This document is the single source of truth for the **EventSaarthi** MongoDB Atlas database design, database name, collection names, document schemas, indexes, relationships, and runtime lifecycle.

---

## 1. Atlas Cluster & Database Identity

| Property | Value / Source |
|---|---|
| **Deployment** | MongoDB Atlas Replica Set (`atlas-960vuo-shard-0`) |
| **Database Name** | `eventsaarthi` |
| **Database Name Resolution** | Configured in [backend/src/database/connection.js](backend/src/database/connection.js) via `MONGODB_DB_NAME` env var, URL path, or default `'eventsaarthi'` |
| **Connection Env Var** | `MONGODB_URI` in `backend/.env` |
| **Central Model Barrel** | [backend/src/database/models/index.js](backend/src/database/models/index.js) |
| **Startup Bootstrap** | [backend/src/database/bootstrapPlatform.js](backend/src/database/bootstrapPlatform.js) (predefined Admin + default service catalog) |

> **Design Rule:** No fake users, fake vendors, or mock bookings are seeded in MongoDB Atlas. On server startup, only the predefined Admin (`ADMIN_EMAIL` / `ADMIN_PASSWORD` from `backend/.env`) and base catalog `categories` / `services` (if empty) are ensured.

---

## 2. Database Separation Strategy

EventSaarthi separates **shared authentication identity** from **role-specific domain collections** so Customers, Multi-Type Vendors, and Admins each have clean, independent schemas while sharing unified login and real-time chat:

1. **Identity Layer (`users`)**: Single login/JWT source of truth (`CUSTOMER`, `VENDOR`, `ADMIN`), account suspension (`isSuspended`), and refresh token hashes.
2. **Customer Layer (`customers`)**: Dedicated `CustomerProfile` documents storing customer event plans, preferred cities, preferred event types, saved addresses, and favorite vendors.
3. **Vendor Layer (`vendors`, `packages`, `workspaces`)**: Dedicated vendor business profiles supporting **multiple simultaneous vendor types** (`professions[]`), itemized packages, and profession-specific workspaces using Mongoose Discriminators.
4. **Admin Layer (`admins`, `admin_audit_logs`)**: Dedicated administrator metadata and an immutable governance audit log recording every vendor verification, user access update, and package moderation action.
5. **Marketplace & Transaction Layer (`categories`, `services`, `enquiries`, `quotes`, `bookings`, `payments`, `reviews`)**: Full end-to-end event booking pipeline.
6. **Communication Layer (`conversations`, `messages`, `notifications`)**: Socket.IO real-time messaging and user notifications.

---

## 3. Entity-Relationship Diagram

```mermaid
erDiagram
  users ||--o| customers : "userId (CUSTOMER)"
  users ||--o| vendors : "userId (VENDOR)"
  users ||--o| admins : "userId (ADMIN)"
  users ||--o{ admin_audit_logs : "adminUserId"
  users ||--o{ notifications : "userId"

  vendors ||--o{ packages : "vendorId"
  vendors ||--o{ workspaces : "vendorId"
  categories ||--o{ services : "categoryId"
  services ||--o{ packages : "serviceId"

  users ||--o{ enquiries : "customerId"
  vendors ||--o{ enquiries : "vendorId"
  enquiries ||--o{ quotes : "enquiryId"
  quotes ||--o| bookings : "quoteId"

  bookings ||--o{ payments : "bookingId"
  bookings ||--o| reviews : "bookingId"
  bookings ||--o| conversations : "bookingRef"
  conversations ||--o{ messages : "conversationId"
```

---

## 4. Complete Collection Directory (`eventsaarthi` Database)

| # | MongoDB Collection | Mongoose Model | Schema File | Domain |
|---|---|---|---|---|
| 1 | `users` | `User` | `backend/src/modules/auth/user.model.js` | Auth & Identity |
| 2 | `customers` | `CustomerProfile` | `backend/src/database/models/customer.model.js` | Customer |
| 3 | `vendors` | `Vendor` | `backend/src/modules/vendors/vendor.model.js` | Vendor |
| 4 | `packages` | `Package` | `backend/src/modules/vendors/package.model.js` | Vendor |
| 5 | `workspaces` | `Workspace` (+ 7 discriminators) | `backend/src/modules/workspaces/workspace.model.js` | Vendor |
| 6 | `admins` | `AdminProfile` | `backend/src/database/models/admin.model.js` | Admin |
| 7 | `admin_audit_logs` | `AdminAuditLog` | `backend/src/database/models/admin.model.js` | Admin |
| 8 | `categories` | `Category` | `backend/src/modules/catalog/category.model.js` | Catalog |
| 9 | `services` | `Service` | `backend/src/modules/catalog/service.model.js` | Catalog |
| 10 | `enquiries` | `Enquiry` | `backend/src/modules/enquiries/enquiry.model.js` | Transactions |
| 11 | `quotes` | `Quote` | `backend/src/modules/quotes/quote.model.js` | Transactions |
| 12 | `bookings` | `Booking` | `backend/src/modules/bookings/booking.model.js` | Transactions |
| 13 | `payments` | `Payment` | `backend/src/modules/payments/payment.model.js` | Transactions |
| 14 | `reviews` | `Review` | `backend/src/modules/reviews/review.model.js` | Transactions |
| 15 | `conversations` | `Conversation` | `backend/src/modules/messages/conversation.model.js` | Messaging |
| 16 | `messages` | `Message` | `backend/src/modules/messages/message.model.js` | Messaging |
| 17 | `notifications` | `Notification` | `backend/src/modules/notifications/notification.model.js` | Messaging |

---

## 5. Detailed Collection & Document Specifications

### 5.1 Identity & Role Collections

#### 1) `users` (`User`)
Stores login credentials and role identity for all accounts.

- **Fields:**
  - `_id`: `ObjectId`
  - `name`: `String` (required, trimmed, max 100)
  - `email`: `String` (required, unique, lowercase, trimmed)
  - `phone`: `String` (optional, trimmed)
  - `city`: `String` (optional, trimmed, max 100)
  - `avatarUrl`: `String` (optional, trimmed)
  - `passwordHash`: `String` (required, `select: false`)
  - `role`: `String` (`'CUSTOMER' | 'VENDOR' | 'ADMIN'`, default `'CUSTOMER'`)
  - `isVerified`: `Boolean` (default `false`)
  - `isSuspended`: `Boolean` (default `false`)
  - `refreshToken`: `String` (SHA-256 hash, `select: false`)
  - `favorites`: `[ObjectId -> Vendor]`
  - `createdAt`, `updatedAt`: `Date`
- **Indexes:** Unique index on `email`.

```json
{
  "_id": "67a1b2c3d4e5f60718293a01",
  "name": "Aarav Sharma",
  "email": "aarav@example.com",
  "phone": "+919876543210",
  "city": "Delhi",
  "role": "CUSTOMER",
  "isVerified": false,
  "isSuspended": false,
  "favorites": ["67a1b2c3d4e5f60718293b01"],
  "createdAt": "2026-12-06T01:00:00.000Z",
  "updatedAt": "2026-12-06T01:00:00.000Z"
}
```

---

#### 2) `customers` (`CustomerProfile`)
Dedicated collection for `CUSTOMER` users, created automatically upon customer registration/login via `ensureCustomerProfile()`.

- **Fields:**
  - `_id`: `ObjectId`
  - `userId`: `ObjectId -> User` (required, unique, indexed)
  - `preferredCities`: `[String]` (max 100 chars each)
  - `preferredEventTypes`: `[String]` (max 100 chars each)
  - `savedAddresses`: `[{ _id, label, city, state, address }]`
  - `eventPlans`: `[{ _id, title, eventType, eventDate, city, guestCount, budget, notes, createdAt, updatedAt }]`
  - `favoriteVendors`: `[ObjectId -> Vendor]` (kept synchronized with `users.favorites`)
  - `createdAt`, `updatedAt`: `Date`
- **Indexes:** Unique index on `userId`.

```json
{
  "_id": "67a1b2c3d4e5f60718293c01",
  "userId": "67a1b2c3d4e5f60718293a01",
  "preferredCities": ["Delhi", "Jaipur"],
  "preferredEventTypes": ["Wedding"],
  "savedAddresses": [],
  "eventPlans": [
    {
      "_id": "67a1b2c3d4e5f60718293c02",
      "title": "Winter Reception",
      "eventType": "Wedding",
      "eventDate": "2027-02-14T00:00:00.000Z",
      "city": "Delhi",
      "guestCount": 200,
      "budget": 350000,
      "notes": "Need candid photography and floral stage"
    }
  ],
  "favoriteVendors": ["67a1b2c3d4e5f60718293b01"]
}
```

---

#### 3) `vendors` (`Vendor`)
Dedicated business profile collection for `VENDOR` users. Supports **1 to 7 simultaneous vendor professions**.

- **Fields:**
  - `_id`: `ObjectId`
  - `userId`: `ObjectId -> User` (required, unique, indexed)
  - `businessName`: `String` (required, trimmed, max 150)
  - `logoUrl`, `coverImageUrl`: `String`
  - `about`: `String` (max 3000)
  - `professions`: `[String]` (required, 1–7 values from: `'Photographer' | 'Caterer' | 'Decorator' | 'Venue' | 'Makeup Artist' | 'Transportation' | 'DJ'`)
  - `location`:
    - `city`, `state`, `address`: `String` (required)
    - `coordinates`: GeoJSON `{ type: 'Point', coordinates: [longitude, latitude] }`
  - `experienceYears`: `Number` (0–100, default `0`)
  - `verificationStatus`: `'Draft' | 'Pending' | 'Under Review' | 'Verified' | 'Rejected' | 'Suspended'` (default `'Draft'`)
  - `verificationReason`: `String` (max 1000)
  - `documents`: `[{ type, url }]`
  - `portfolio`: `[{ url, type }]`
  - `availability`: `[{ date, status: 'booked' | 'blocked' }]`
  - `ratingAvg`: `Number` (0–5, default `0`)
  - `reviewCount`: `Number` (default `0`)
  - `createdAt`, `updatedAt`: `Date`
- **Indexes:**
  - `userId` (unique)
  - `location.coordinates` (`2dsphere`)
  - `businessName`, `about` (`text`)
  - Compound `{ 'location.city': 1, professions: 1, verificationStatus: 1, ratingAvg: -1 }`

```json
{
  "_id": "67a1b2c3d4e5f60718293b01",
  "userId": "67a1b2c3d4e5f60718293a02",
  "businessName": "Prism Events & Studio",
  "professions": ["Photographer", "Decorator", "DJ"],
  "location": {
    "city": "Mumbai",
    "state": "Maharashtra",
    "address": "Bandra West",
    "coordinates": { "type": "Point", "coordinates": [72.8777, 19.076] }
  },
  "experienceYears": 6,
  "verificationStatus": "Verified",
  "documents": [{ "type": "BUSINESS_LICENSE", "url": "https://example.com/license.pdf" }],
  "portfolio": [{ "url": "https://example.com/work1.jpg", "type": "image" }],
  "availability": [],
  "ratingAvg": 4.8,
  "reviewCount": 12
}
```

---

#### 4) `packages` (`Package`)
Service packages published by vendors and linked to catalog `services`.

- **Fields:**
  - `_id`: `ObjectId`
  - `vendorId`: `ObjectId -> Vendor` (required, indexed)
  - `serviceId`: `ObjectId -> Service` (required)
  - `title`: `String` (required, max 150)
  - `description`: `String` (max 3000)
  - `price`: `Number` (required, `>= 0`)
  - `duration`: `String` (required, max 100)
  - `deliverables`: `[String]` (max 300 chars each)
  - `createdAt`, `updatedAt`: `Date`

---

#### 5) `workspaces` (`Workspace` — Mongoose Discriminator Collection)
Allows a single vendor to maintain **one specialized workspace per active profession**. Discriminator key: `professionType`.

- **Base Fields:**
  - `_id`: `ObjectId`
  - `vendorId`: `ObjectId -> Vendor` (required, indexed)
  - `professionType`: `'Photographer' | 'Caterer' | 'Venue' | 'Decorator' | 'Makeup Artist' | 'Transportation' | 'DJ'` (required)
  - `isActive`: `Boolean` (default `true`)
  - `createdAt`, `updatedAt`: `Date`
- **Unique Compound Index:** `{ vendorId: 1, professionType: 1 }` (one workspace per profession per vendor)
- **Discriminator-Specific Fields:**
  - **`Photographer`**: `equipment: [String]`, `deliverablesList: [String]`, `shootCalendar: [{ date, clientName, notes }]`
  - **`Caterer`**: `perPlatePricing: { min, max }`, `menuItems: [{ name, category, isVeg }]`, `staffCount: Number`
  - **`Venue`**: `halls: [{ name, capacity, pricePerDay }]`, `facilities: [String]`
  - **`Decorator`**: `themes: [{ name, basePrice, images: [String] }]`, `materialsInventory: [String]`
  - **`Makeup Artist`**: `specialties: [String]`, `kitBrands: [String]`, `sessionRate: Number`, `trialAvailable: Boolean`
  - **`Transportation`**: `fleet: [{ vehicleType, model, capacity, pricePerDay }]`, `serviceAreas: [String]`
  - **`DJ`**: `genres: [String]`, `soundEquipment: [String]`, `lightingIncluded: Boolean`, `basePackageHours: Number`

---

#### 6) `admins` (`AdminProfile`)
Dedicated collection for `ADMIN` accounts, ensured on startup via `bootstrapPlatform()` and updated on login.

- **Fields:**
  - `_id`: `ObjectId`
  - `userId`: `ObjectId -> User` (required, unique, indexed)
  - `department`: `String` (default `'Platform Governance'`)
  - `permissions`: `['VERIFY_VENDORS' | 'MANAGE_USERS' | 'MODERATE_CATALOG' | 'MANAGE_BOOKINGS' | 'VIEW_ANALYTICS']`
  - `lastLoginAt`: `Date`
  - `createdAt`, `updatedAt`: `Date`

---

#### 7) `admin_audit_logs` (`AdminAuditLog`)
Immutable audit trail written whenever an admin verifies/suspends/rejects a vendor, updates user roles/access, or removes a package.

- **Fields:**
  - `_id`: `ObjectId`
  - `adminUserId`: `ObjectId -> User` (required, indexed)
  - `action`: `String` (e.g., `'VENDOR_VERIFIED'`, `'USER_ACCESS_UPDATED'`, `'PACKAGE_REMOVED'`)
  - `targetType`: `'VENDOR' | 'USER' | 'BOOKING' | 'PACKAGE' | 'CATALOG'` (required, indexed)
  - `targetId`: `ObjectId` (required, indexed)
  - `details`: `Mixed`
  - `createdAt`, `updatedAt`: `Date`
- **Indexes:** `{ createdAt: -1 }`

---

### 5.2 Catalog Collections

#### 8) `categories` (`Category`)
- **Fields:** `name`, `slug` (unique, lowercase), `description`, `iconUrl`, `isActive` (default `true`), timestamps.

#### 9) `services` (`Service`)
- **Fields:** `name`, `slug` (unique, lowercase), `categoryId` (`ObjectId -> Category`, indexed), `eventTypes` (`[String]`), `isActive` (default `true`), timestamps.

---

### 5.3 Booking & Transaction Collections

#### 10) `enquiries` (`Enquiry`)
Customer event request sent to a verified vendor.
- **Fields:** `customerId` (`ObjectId -> User`, indexed), `vendorId` (`ObjectId -> Vendor`, indexed), `eventType`, `eventDate`, `location: { city, state, address }`, `guestCount` (`>= 1`), `serviceRequirements` (`[String]`), `status` (`'OPEN' | 'QUOTED' | 'CLOSED'`, default `'OPEN'`), timestamps.

#### 11) `quotes` (`Quote`)
Itemized vendor proposal responding to an enquiry.
- **Fields:** `enquiryId` (`ObjectId -> Enquiry`), `vendorId` (`ObjectId -> Vendor`, indexed), `customerId` (`ObjectId -> User`, indexed), `items: [{ title, description, price }]`, `totalAmount` (server-calculated), `deliverables: [String]`, `validUntil` (`Date`), `status` (`'QUOTE_SENT' | 'NEGOTIATION' | 'ACCEPTED' | 'REJECTED'`, default `'QUOTE_SENT'`), `customerRequest`, timestamps.
- **Indexes:**
  - Unique `{ enquiryId: 1, vendorId: 1 }`
  - Partial unique `{ enquiryId: 1 }` where `status: 'ACCEPTED'` (prevents double-accepting quotes for the same enquiry)

#### 12) `bookings` (`Booking`)
Created automatically when a customer accepts a quote.
- **Fields:** `quoteId` (`ObjectId -> Quote`, unique), `customerId` (`ObjectId -> User`, indexed), `vendorId` (`ObjectId -> Vendor`, indexed), `eventDate`, `totalAmount`, `status` (`'PAYMENT_PENDING' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLATION_REQUESTED' | 'CANCELLED' | 'REFUND_PENDING' | 'REFUNDED'`, default `'PAYMENT_PENDING'`), `cancellationReason`, timestamps.

#### 13) `payments` (`Payment`)
Tracks Razorpay and non-production mock payment orders, 10% platform fee splits, and refunds.
- **Fields:** `bookingId` (`ObjectId -> Booking`, indexed), `customerId` (`ObjectId -> User`, indexed), `vendorId` (`ObjectId -> Vendor`, indexed), `transactionId` (unique sparse), `gatewayOrderId` (unique), `gatewayMode` (`'razorpay' | 'mock'`), `amount`, `platformFee`, `vendorAmount`, `status` (`'PENDING' | 'SUCCESS' | 'FAILED' | 'REFUNDED'`), `refundDetails: { refundId, amount, reason, processedAt }`, `mockPaymentId` (`select: false`), timestamps.

#### 14) `reviews` (`Review`)
Customer rating submitted after a booking reaches `COMPLETED`.
- **Fields:** `bookingId` (`ObjectId -> Booking`, unique), `customerId` (`ObjectId -> User`, indexed), `vendorId` (`ObjectId -> Vendor`, indexed), `rating` (`1–5`), `comment` (max 3000), timestamps.
- **Indexes:** `{ vendorId: 1, createdAt: -1 }`.

---

### 5.4 Real-Time Communication Collections

#### 15) `conversations` (`Conversation`)
Created automatically upon quote acceptance (`ensureBookingConversation`).
- **Fields:** `participants` (`[ObjectId -> User]`, exact length 2 distinct users), `bookingRef` (`ObjectId -> Booking`, unique sparse), `lastMessage`, timestamps.
- **Indexes:** `{ participants: 1, updatedAt: -1 }`.

#### 16) `messages` (`Message`)
Persisted chat messages delivered over Socket.IO.
- **Fields:** `conversationId` (`ObjectId -> Conversation`, indexed), `senderId` (`ObjectId -> User`, indexed), `text`, `attachmentUrl`, `quoteRef` (`ObjectId -> Quote`), `isRead` (default `false`), timestamps.
- **Indexes:** `{ conversationId: 1, createdAt: 1 }`.

#### 17) `notifications` (`Notification`)
User-scoped alerts pushed over Socket.IO and fetched via REST.
- **Fields:** `userId` (`ObjectId -> User`, indexed), `title`, `message`, `type` (`'ENQUIRY' | 'QUOTE' | 'BOOKING' | 'PAYMENT' | 'MESSAGE' | 'SYSTEM'`), `referenceId` (`ObjectId`), `isRead` (default `false`), timestamps.
- **Indexes:** `{ userId: 1, createdAt: -1 }`.

---

## 6. End-to-End Data Lifecycle

1. **Server Startup:** `bootstrapPlatform()` ensures the predefined `ADMIN` exists in `users` + `admins` and base catalog documents exist in `categories` + `services`.
2. **Customer Registers:** Inserts into `users` (`role: 'CUSTOMER'`) and `customers` (`CustomerProfile`). Admin Dashboard immediately displays the customer in `All Users`.
3. **Vendor Registers (Multi-Type):** Inserts into `users` (`role: 'VENDOR'`) and `vendors` (`professions: [...]`, `verificationStatus: 'Draft'`). Vendor activates profession workspaces in `workspaces` and publishes packages in `packages`. Admin inspects all of these in `All Vendors`, verifies the vendor (`verificationStatus: 'Verified'`), and logs an entry in `admin_audit_logs`.
4. **Booking & Payment Flow:** Customer searches `vendors` → submits `enquiries` → Vendor responds in `quotes` → Customer accepts (`bookings` created in `PAYMENT_PENDING` + `conversations` initialized) → Customer verifies `payments` (`bookings` moves to `CONFIRMED`) → Vendor completes booking (`IN_PROGRESS` → `COMPLETED`) → Customer posts `reviews` (updating `vendors.ratingAvg` and `vendors.reviewCount`).
