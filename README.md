# EventSaarthi

**EventSaarthi** is a full-stack, production-deployed event services marketplace built with the MERN stack (**MongoDB Atlas, Express.js, React, Node.js**), **Socket.IO** real-time communication, **Amazon Web Services (EC2, S3, VPC Security Groups, Terraform IaC)**, **Docker (Ubuntu 24.04)**, **Nginx**, **GitHub Actions CI/CD**, and **Cloudflare** DNS/HTTPS edge routing on **`https://eventsaarthi.cv`**.

For deep MongoDB collection schemas, indexes, and ER documentation, also see [DATABASE_README.md](./DATABASE_README.md).

---

## Table of Contents

1. [Platform Capabilities & User Roles](#1-platform-capabilities--user-roles)
2. [System Architecture](#2-system-architecture)
3. [Complete Technology Stack](#3-complete-technology-stack)
4. [Repository Structure](#4-repository-structure)
5. [MongoDB Atlas Database & Schema Architecture](#5-mongodb-atlas-database--schema-architecture)
6. [Backend API Modules (/api/v1) & Real-Time Socket.IO](#6-backend-api-modules-apiv1--real-time-socketio)
7. [AWS Cloud Infrastructure & Terraform IaC](#7-aws-cloud-infrastructure--terraform-iac)
8. [Docker & Nginx Production Architecture](#8-docker--nginx-production-architecture)
9. [Git Workflow & GitHub Actions CI/CD Pipeline](#9-git-workflow--github-actions-cicd-pipeline)
10. [Domain Hosting, DNS & HTTPS Setup](#10-domain-hosting-dns--https-setup)
11. [Environment Variables Reference](#11-environment-variables-reference)
12. [Local Development, Testing & Deployment](#12-local-development-testing--deployment)

---

## 1. Platform Roles, User Types, Vendor Categories & Admin Governance

EventSaarthi enforces strict role-based access control (`CUSTOMER`, `VENDOR`, `ADMIN`) in both Express middleware (`verifyJWT`, `authorizeRoles`) and React Router (`ProtectedRoute`, `GuestOnlyRoute`).

### 1.1 Public Visitor (Unauthenticated Discovery)

- **Public Routes:** `/` (Landing), `/vendors` & `/vendors/:category` (Category & City Search), `/vendor/:vendorId` (Public Vendor Portfolio), `/about`, `/privacy-policy`, `/refund-policy`, `/contact`
- **Public Capabilities:**
  - Hero service/city search bar and service category shortcuts (`Venue`, `Caterer`, `Decorator`, `Photographer`, `Transportation`, `DJ`).
  - **Celebration Moments** auto-scrolling vertical gallery (`ShowcaseImage`, up to 12 admin-curated slides with lightbox viewer).
  - Live vendor directory showing published vendor cover photos, reference galleries (`portfolio[]`), starting package prices, cities, and ratings.
  - **Get Call Request Popup** (`CallbackRequest` stored in MongoDB `callback_requests`) and interactive **Support Chatbot** widget (Email: `eventshaarthi@gmail.com`, Phone/WhatsApp: `+91 79030 63561`).

---

### 1.2 Customer Role (`CUSTOMER`)

- **Authentication Routes:** `/login`, `/register` (collects name, email, and password at sign-up; additional details managed in dashboard)
- **Dashboard Base Route:** `/dashboard/user`
- **MongoDB Collections Owned:** `users` (`role: "CUSTOMER"`), `customers` (`CustomerProfile`), plus linked `enquiries`, `quotes`, `bookings`, `payments`, `reviews`, `conversations`, `messages`, and `notifications`
- **Sidebar & Portal Pages:**
  - **Overview (`/dashboard/user`):** Clean account overview showing profile summary and active engagement counts.
  - **Profile (`/dashboard/user/profile`):** Update `name`, `phone`, `city`, and upload/crop profile avatar directly to Amazon S3 (`PATCH /api/v1/auth/me`, `PATCH /api/v1/users/profile`).
  - **Bookings (`/dashboard/user/bookings`):** Submit enquiries, review vendor quotes, accept quotes (`POST /api/v1/quotes/:id/accept`), complete payment checkout (`POST /api/v1/payments/create` & `/verify`), track statuses (`PAYMENT_PENDING` → `CONFIRMED` → `IN_PROGRESS` → `COMPLETED` / `CANCELLATION_REQUESTED` / `CANCELLED` / `REFUND_PENDING` / `REFUNDED`), and submit ratings/reviews.
  - **Messages (`/dashboard/user/messages`):** Real-time 1-to-1 chat threads with vendors powered by Socket.IO + REST persistence.
- **Additional Customer Profile Sub-Schemas (`CustomerProfile`):** `preferredCities[]`, `preferredEventTypes[]`, `savedAddresses[]`, `eventPlans[]` (`title`, `eventType`, `eventDate`, `city`, `guestCount`, `budget`, `notes`), and `favoriteVendors[]`.

---

### 1.3 Vendor Role (`VENDOR`) & All Vendor Categories

- **Authentication Route:** `/business-login` (Vendor login & single-category account registration)
- **Dashboard Base Route:** `/dashboard/vendor`
- **MongoDB Collections Owned:** `users` (`role: "VENDOR"`), `vendors` (`Vendor`), `packages` (`Package`), and `workspaces` (`Workspace` discriminators)
- **Sidebar & Portal Pages:**
  1. **Overview (`/dashboard/vendor`):** Business summary card (`verificationStatus`, category badge, city), live public visibility status (`Live in <Category>`), KPI metrics (Enquiries, Active Bookings, Packages, Total Revenue), Quick Actions, and direct link to live public portfolio.
  2. **Profile (`/dashboard/vendor/calendar`):** Maintain `businessName`, `city`, `state`, `address`, GeoJSON `[longitude, latitude]`, `experienceYears`, `about`, and date availability (`booked` / `blocked`).
  3. **Portfolio (`/dashboard/vendor/portfolio`):** Upload & crop **1 main Cover Image** and **up to 16 Reference Portfolio Images** stored on Amazon S3 (`vendors/covers`, `vendors/portfolio`).
  4. **Packages (`/dashboard/vendor/services`):** Manage the vendor's primary service offering (`Package`) with starting price, deliverables, and catalog `serviceId` mapping, plus **Publish Live** (`isLive: true`) so the portfolio immediately appears to customers in that vendor's category.
  5. **Bookings (`/dashboard/vendor/bookings`):** Review customer enquiries (`OPEN` → `QUOTED` → `CLOSED`), send itemized quotes (`QUOTE_SENT` → `NEGOTIATION` → `ACCEPTED` / `REJECTED`), and manage active bookings.
  6. **Messages (`/dashboard/vendor/messages`):** Real-time customer conversation workspace via Socket.IO.

#### All Vendor Categories & Specialized Workspace Discriminators (`Workspace` Model)

Each vendor is scoped to their selected category in the dashboard and backed by profession-specific Mongoose Discriminator schemas in `backend/src/modules/workspaces/workspace.model.js`:

| # | Vendor Category | Workspace Discriminator | Workspace UI Title | Specialized Domain Fields |
|---|---|---|---|---|
| 1 | **`Photographer`** | `PhotographerWorkspace` | *Studio & Shoot Workspace* | `equipment[]`, `deliverablesList[]`, `shootCalendar[]` (`date`, `clientName`, `notes`) |
| 2 | **`Caterer`** | `CatererWorkspace` | *Catering & Menu Desk* | `perPlatePricing` (`min`, `max`), `menuItems[]` (`name`, `category`, `isVeg`), `staffCount` |
| 3 | **`Decorator`** | `DecoratorWorkspace` | *Theme & Decor Configurator* | `themes[]` (`name`, `basePrice`, `images[]`), `materialsInventory[]` |
| 4 | **`Venue`** | `VenueWorkspace` | *Venue & Hall Operations* | `halls[]` (`name`, `capacity`, `pricePerDay`), `facilities[]` |
| 5 | **`Transportation`** | `TransportationWorkspace` | *Fleet & Logistics Desk* | `fleet[]` (`vehicleType`, `model`, `capacity`, `pricePerDay`), `serviceAreas[]` |
| 6 | **`DJ`** | `DjWorkspace` | *Audio & Entertainment Console* | `genres[]`, `soundEquipment[]`, `lightingIncluded`, `basePackageHours` |
| 7 | **`Makeup Artist`** *(legacy backend schema)* | `MakeupArtistWorkspace` | *Retained in Mongoose discriminator map* | `specialties[]`, `kitBrands[]`, `sessionRate`, `trialAvailable` *(removed from active public UI category filters)* |

---

### 1.4 Admin Role (`ADMIN`) — Platform Governance

- **Authentication:** Predefined administrator account seeded on server boot via `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `backend/.env` (`backend/src/database/bootstrapPlatform.js`); accessible at `/admin-login` (and Admin tab on `/login`).
- **Dashboard Base Route:** `/dashboard/admin`
- **MongoDB Collections Owned:** `users` (`role: "ADMIN"`), `admins` (`AdminProfile`), `admin_audit_logs` (`AdminAuditLog`), `showcaseimages` (`ShowcaseImage`), and moderation access across `vendors`, `users`, `packages`, `bookings`, `enquiries`, and `callback_requests`
- **Assigned Permissions (`AdminProfile.permissions[]`):**
  - `VERIFY_VENDORS` · `MANAGE_USERS` · `MODERATE_CATALOG` · `MANAGE_BOOKINGS` · `VIEW_ANALYTICS`
- **Sidebar & Governance Modules:**
  1. **Analytics (`/dashboard/admin`):** Real-time platform KPIs across customers, vendors by category/verification status, live packages, enquiries, bookings, and platform revenue (`GET /api/v1/admin/analytics`).
  2. **All Vendors (`/dashboard/admin/vendors`):** Filterable directory of every registered vendor across all categories; review verification documents and update `verificationStatus` (`Draft`, `Pending`, `Under Review`, `Verified`, `Rejected`, `Suspended`) with reason logging (`PATCH /api/v1/admin/vendors/:id/verify`).
  3. **All Users (`/dashboard/admin/users`):** Complete customer & account directory with ability to suspend or reactivate accounts (`PATCH /api/v1/admin/users/:id/status`).
  4. **Bookings & Catalog (`/dashboard/admin/oversight`):** Platform-wide visibility into all `bookings`, `enquiries`, `packages` (with moderation deletion), **Callback Requests** (`PENDING` → `CONTACTED` → `COMPLETED` → `CLOSED` with `adminNote`), and immutable **`AdminAuditLog`** records (`targetType`: `VENDOR`, `USER`, `BOOKING`, `PACKAGE`, `CATALOG`, `CALLBACK`).
  5. **Public View (`/dashboard/admin/public-view`):** Dedicated showcase CMS allowing the Admin to upload images with interactive aspect-ratio cropping directly to Amazon S3 (`showcase/`), set captions, reorder display `position` (`PATCH /api/v1/showcase/reorder`), and manage up to **12 live Celebration Moments slides** reflected immediately on `/`.

---

## 1A. Public & Role Route Map

| Access Scope | Route Pattern | Page Component |
|---|---|---|
| Public | `/`, `/vendors`, `/vendors/:category`, `/vendor/:vendorId` | `LandingPage`, `PublicVendorsPage`, `PublicVendorPortfolioPage` |
| Public Info | `/about`, `/privacy-policy`, `/refund-policy`, `/contact` | `AboutPage`, `PrivacyPolicyPage`, `RefundPolicyPage`, `ContactPage` |
| Guest Auth | `/login`, `/business-login`, `/admin-login`, `/register` | `LoginPage`, `RegisterPage` |
| Customer | `/dashboard/user`, `/profile`, `/bookings`, `/messages`, `/marketplace` | `UserOverviewPage`, `UserProfilePage`, `UserBookingsPage`, `MessagesWorkspace`, `UserMarketplacePage` |
| Vendor | `/dashboard/vendor`, `/calendar` (Profile), `/portfolio`, `/services` (Packages), `/bookings`, `/messages`, `/workspace` | `VendorOverviewPage`, `VendorCalendarVerificationPage`, `VendorPortfolioPage`, `VendorServicesPage`, `VendorBookingsPage`, `MessagesWorkspace`, `VendorWorkspacePage` |
| Admin | `/dashboard/admin`, `/vendors`, `/users`, `/oversight`, `/public-view` | `AdminOverviewPage`, `AdminVendorsPage`, `AdminUsersPage`, `AdminOversightPage`, `AdminPublicViewPage` |

---

## 2. System Architecture

```mermaid
flowchart LR
  User["Browser / Client\nhttps://eventsaarthi.cv"] --> CF["Cloudflare DNS & Edge SSL\n(christina & ishaan NS)"]
  CF -->|"HTTP Port 80\n(54.252.149.81)"| EC2["AWS EC2 t3.micro\nUbuntu 24.04 LTS (ap-southeast-2)"]

  subgraph EC2_Docker["Docker Compose Stack on EC2"]
    Nginx["eventsaarthi-frontend\nUbuntu 24.04 + Nginx (Port 80)\nReact SPA + Reverse Proxy"]
    API["eventsaarthi-backend\nUbuntu 24.04 + Node.js 22 (Port 5001)\nExpress + Socket.IO + Zod"]
    Nginx -->|"/api/*, /health, /socket.io/*"| API
  end

  API <-->|"Mongoose ODM\nTLS Connection"| Atlas[("MongoDB Atlas\nCluster: atlas-960vuo-shard-0\nDB: eventsaarthi")]
  API -->|"Presigned / SDK PutObject\n@aws-sdk/client-s3"| S3Prod[("Amazon S3 Prod\neventsaarthi-prod-media-740583319039")]
  User -->|"Direct HTTPS Media Fetch\n(Zero Mixed Content)"| S3Prod
```

---

## 3. Complete Technology Stack

### 3.1 Frontend (`frontend/`)

| Technology | Version | Purpose |
|---|---|---|
| **React** | `^18.3.1` | Component-based SPA UI library |
| **Vite** | `^6.0.5` | Dev server (`/api` & `/socket.io` proxy) and production bundler |
| **@vitejs/plugin-react** | `^4.3.4` | React Fast Refresh and JSX transform |
| **React Router DOM** | `^7.18.7` | Client-side routing across public, customer, vendor, and admin views |
| **Tailwind CSS** | `^4.3.5` | Utility-first styling via `@tailwindcss/vite` (`^4.3.5`) |
| **Axios** | `^1.22.0` | HTTP client with JWT Bearer injection, token refresh queue, `25s` timeout, and automatic retry (`GET`/`HEAD`) for transient timeouts/network errors |
| **Socket.IO Client** | `^4.8.4` | Real-time booking chat and live notification updates |
| **Lucide React** | `^1.87.0` | Clean vector UI icons |
| **ESLint** | `^10.16.0` | Static linting (`npm run lint`) |

### 3.2 Backend (`backend/`)

| Technology | Version | Purpose |
|---|---|---|
| **Node.js** | `22.x` | JavaScript runtime (`"type": "module"`, native ESM) |
| **Express.js** | `^4.21.2` | REST API framework (`/api/v1/...`) |
| **Mongoose** | `^8.9.5` | MongoDB ODM, schemas, validation, discriminators, and indexing |
| **Socket.IO** | `^4.8.1` | WebSocket real-time server for messaging and notifications |
| **JSON Web Token (`jsonwebtoken`)** | `^9.0.2` | Stateless Access & Refresh JWT authentication |
| **bcryptjs** | `^2.4.3` | Password & refresh token hashing |
| **Zod** | `^3.24.1` | Request body, query, and parameter schema validation middleware |
| **Helmet** | `^8.0.0` | HTTP security headers (`crossOriginResourcePolicy: 'cross-origin'`) |
| **CORS (`cors`)** | `^2.8.5` | Origin allowlist (`localhost`, EC2 IPs, `*.cloudfront.net`, `eventsaarthi.cv`, `www.eventsaarthi.cv`) |
| **express-rate-limit** | `^7.5.0` | API rate-limiting protection |
| **Morgan** | `^1.10.0` | HTTP request logging (`dev` locally, `combined` in production) |
| **Multer** | `^2.0.2` | Multipart/form-data file upload parsing |
| **AWS SDK S3 (`@aws-sdk/client-s3`)** | `^3.1187.0` | Uploading avatars, vendor cover images, portfolio photos, documents, and showcase banners to S3 |
| **Razorpay** | `^2.9.6` | Payment order creation & signature verification (with mock fallback in non-production checkout mode) |
| **Cloudinary** | `^2.7.0` | Optional fallback/legacy media storage provider config |
| **dotenv** | `^16.4.7` | Environment variable management |

### 3.3 Testing & Quality Assurance (`backend/tests/`)

| Tool | Version | Purpose |
|---|---|---|
| **Vitest** | `^5.1.2` | Fast test runner for backend integration suites (`7` test files, `15` integration tests) |
| **Supertest** | `^7.3.2` | HTTP assertions against Express app routes |
| **mongodb-memory-server** | `^11.4.0` | Ephemeral in-memory MongoDB instance for isolated CI & local testing |
| **@vitest/coverage-v8** | `^5.1.2` | V8 code coverage reporting |

---

## 4. Repository Structure

```text
eventsaarthi/
├── .github/
│   └── workflows/
│       └── ci-cd.yml                # GitHub Actions CI/CD (Vitest, ESLint/Vite, Docker GHCR, EC2 SSH deploy)
├── backend/
│   ├── Dockerfile                   # Ubuntu 24.04 + Node.js 22 production API image (port 5001)
│   ├── package.json
│   ├── src/
│   │   ├── app.js                   # Express app, Helmet, CORS, CDN URL rewriter, /health, /api/v1 mounts
│   │   ├── server.js                # Bootstrap DB, admin account, HTTP server & Socket.IO server
│   │   ├── config/                  # db, cors, env, s3, cloudinary, rateLimiter
│   │   ├── database/                # Atlas connection resolver, central model barrel, bootstrapPlatform
│   │   ├── middlewares/             # authMiddleware, roleMiddleware, validateMiddleware, errorHandler
│   │   ├── modules/                 # 16 domain modules (auth, users, vendors, workspaces, catalog, bookings, ...)
│   │   ├── scripts/seed.js          # Optional local dev data seeder
│   │   ├── sockets/                 # Socket.IO handlers
│   │   └── utils/                   # ApiError, ApiResponse, asyncHandler
│   └── tests/integration/           # Vitest + Supertest specs (auth, vendors, workspaces, bookingFlow, showcase, ...)
├── frontend/
│   ├── Dockerfile                   # Multi-stage Ubuntu 24.04 build + Nginx runtime (port 80)
│   ├── nginx.conf                   # SPA fallback, gzip, /assets cache, /api & /socket.io proxy, /media S3 cache
│   ├── vite.config.js               # React + Tailwind v4 + dev proxy to port 5001
│   ├── public/                      # Static root assets (favicon.svg, manifest)
│   └── src/
│       ├── assets/                  # Bundled hero, category, and auth fallback WebP/JPG/SVG assets
│       ├── components/              # Navbar, Footer, CallbackPopup, VerticalShowcaseSlideshow, Chat, Cropper, ...
│       ├── constants/               # Roles, vendor categories, statuses
│       ├── context/                 # AuthContext (JWT access + refresh rotation)
│       ├── pages/                   # Public marketplace + Customer, Vendor, and Admin dashboards
│       ├── services/                # Axios client + module API wrappers
│       └── utils/                   # Currency, date, query, and user-friendly error formatters
├── terraform/
│   ├── main.tf                      # AWS provider, Ubuntu 24.04 AMI lookup, EC2 t3.micro, Security Group
│   ├── s3.tf                        # Dev & Prod S3 buckets, public read policies, CORS, vendor banners
│   └── cloudfront.tf                # CloudFront CDN Terraform blueprint (PriceClass_200, S3 & EC2 origins)
├── DATABASE_README.md               # Detailed MongoDB Atlas ER & schema specification
├── docker-compose.yml               # Production multi-container stack (backend + frontend)
└── README.md                        # Comprehensive platform & engineering documentation (this file)
```

---

## 5. MongoDB Atlas Database & Schema Architecture

### 5.1 Cluster & Database Configuration

| Property | Value |
|---|---|
| **Deployment** | MongoDB Atlas Replica Set (`atlas-960vuo-shard-0`) |
| **Database Name** | `eventsaarthi` (resolved via `MONGODB_DB_NAME`, URI path, or `'eventsaarthi'` default in `backend/src/database/connection.js`) |
| **Platform Bootstrap** | `backend/src/database/bootstrapPlatform.js` initializes the predefined Admin (`ADMIN_EMAIL` / `ADMIN_PASSWORD`) and default catalog categories/services on startup without injecting fake users or fake vendors |

### 5.2 Entity-Relationship Overview

```mermaid
erDiagram
  users ||--o| customers : "userId (CUSTOMER)"
  users ||--o| vendors : "userId (VENDOR)"
  users ||--o| admins : "userId (ADMIN)"
  users ||--o{ admin_audit_logs : "adminUserId"
  users ||--o{ notifications : "userId"
  users ||--o{ showcaseimages : "createdBy"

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

### 5.3 Complete Collection & Schema Directory (`eventsaarthi` Database)

| # | Collection Name | Mongoose Model | Schema File | Purpose & Key Structure |
|---|---|---|---|---|
| 1 | `users` | `User` | `backend/src/modules/auth/user.model.js` | Shared identity & authentication (`name`, `email` unique, `phone`, `city`, `avatarUrl`, `role` [`CUSTOMER`/`VENDOR`/`ADMIN`], `passwordHash`, `refreshTokenHash`, `isSuspended`) |
| 2 | `customers` | `CustomerProfile` | `backend/src/database/models/customer.model.js` | Customer preferences, preferred event types, saved addresses, and `favoriteVendors` |
| 3 | `vendors` | `Vendor` | `backend/src/modules/vendors/vendor.model.js` | Vendor business profile (`businessName`, `logoUrl`, `coverImageUrl`, `about`, `professions[]` enum, GeoJSON `location.coordinates` with `2dsphere` index, `isLive`, `verificationStatus`, `documents[]`, `portfolio[]`, `availability[]`, `ratingAvg`, `reviewCount`; text + compound search indexes) |
| 4 | `packages` | `Package` | `backend/src/modules/vendors/package.model.js` | Vendor service packages linked to `vendorId` and catalog `serviceId` (pricing, deliverables, inclusions) |
| 5 | `workspaces` | `Workspace` | `backend/src/modules/workspaces/workspace.model.js` | Profession-specific metadata via Mongoose Discriminators (`Photographer`, `Caterer`, `Decorator`, `Venue`, `Makeup Artist`, `Transportation`, `DJ`) |
| 6 | `admins` | `AdminProfile` | `backend/src/database/models/admin.model.js` | Platform administrator metadata linked to `User` |
| 7 | `admin_audit_logs` | `AdminAuditLog` | `backend/src/database/models/admin.model.js` | Immutable audit trail recording vendor verification, user suspension, and moderation actions |
| 8 | `categories` | `Category` | `backend/src/modules/catalog/category.model.js` | Marketplace service categories (`name`, `slug`, `description`) |
| 9 | `services` | `Service` | `backend/src/modules/catalog/service.model.js` | Services under each category (`categoryId`, `name`, `slug`, `eventTypes[]`) |
| 10 | `enquiries` | `Enquiry` | `backend/src/modules/enquiries/enquiry.model.js` | Customer event requests sent to a vendor |
| 11 | `quotes` | `Quote` | `backend/src/modules/quotes/quote.model.js` | Itemized pricing quotes sent by vendors in response to enquiries |
| 12 | `bookings` | `Booking` | `backend/src/modules/bookings/booking.model.js` | Confirmed event engagements created from accepted quotes |
| 13 | `payments` | `Payment` | `backend/src/modules/payments/payment.model.js` | Payment orders, statuses, and Razorpay verification metadata |
| 14 | `reviews` | `Review` | `backend/src/modules/reviews/review.model.js` | Customer ratings and written reviews linked to completed bookings |
| 15 | `conversations` | `Conversation` | `backend/src/modules/messages/conversation.model.js` | Chat threads between customers and vendors |
| 16 | `messages` | `Message` | `backend/src/modules/messages/message.model.js` | Individual messages delivered via REST and Socket.IO |
| 17 | `notifications` | `Notification` | `backend/src/modules/notifications/notification.model.js` | User/vendor real-time system notifications |
| 18 | `showcaseimages` | `ShowcaseImage` | `backend/src/modules/showcase/showcase.model.js` | Public home page **Celebration Moments** slideshow images (`imageUrl`, `caption`, `position`, `createdBy`; indexed `{ position: 1, createdAt: 1 }`) |
| 19 | `callback_requests` | `CallbackRequest` | `backend/src/modules/callbacks/callback.model.js` | Customer callback popup submissions (`name`, `phone`, `email`, `eventType`, `city`, `preferredTime`, `notes`, `status` [`PENDING`/`CONTACTED`/`COMPLETED`/`CLOSED`], `adminNote`) |

---

## 6. Backend API Modules (`/api/v1`) & Real-Time Socket.IO

All REST endpoints are mounted under `/api/v1` in `backend/src/app.js` alongside the container health endpoint:

- **`GET /health`**: Service liveness probe (`{ status: 'ok' }`)
- **`/api/v1/auth`**: Registration, login, JWT refresh, `me` profile fetch/update
- **`/api/v1/users`**: Customer profile, saved favorite vendors
- **`/api/v1/vendors`**: Public live marketplace filtering (`profession`, `city`, `keyword`, `sortBy`, `liveOnly`), vendor profile creation/updates, single-package CRUD, publish live toggle, overview analytics
- **`/api/v1/workspaces`**: Profession-specific vendor workspace CRUD
- **`/api/v1/categories` & `/api/v1/services`**: Service catalog discovery
- **`/api/v1/enquiries`, `/api/v1/quotes`, `/api/v1/bookings`, `/api/v1/payments`, `/api/v1/reviews`**: Full booking lifecycle & Razorpay checkout verification
- **`/api/v1/messages` & `/api/v1/notifications`**: Persistent chat history and notification feeds, paired with `Socket.IO` WebSocket events (`/socket.io/`)
- **`/api/v1/uploads`**: Multipart image/document upload pipeline directly to **Amazon S3** (avatars, covers, portfolio galleries, showcase banners, verification docs)
- **`/api/v1/showcase`**: Public slideshow fetch + Admin upload, reorder, caption edit, delete
- **`/api/v1/callbacks`**: Public callback popup submission + Admin callback queue management
- **`/api/v1/admin`**: Admin dashboard analytics, user/vendor/package moderation, verification approval, audit logs

---

## 7. AWS Cloud Infrastructure & Terraform IaC

All AWS resources are codified under `terraform/` (`Terraform >= 1.5.0`, `hashicorp/aws ~> 5.0`) in region **`ap-southeast-2` (Asia Pacific — Sydney)**.

### 7.1 Compute & Networking (`terraform/main.tf`)

| AWS Resource | Resource Identifier / Spec | Configuration Details |
|---|---|---|
| **Amazon EC2 Instance** | `aws_instance.eventsaarthi_web` (`Name=eventsaarthi-ec2`) | `t3.micro`, latest Canonical **Ubuntu 24.04 LTS** AMI (`owner: 099720109477`, `ubuntu/images/hvm-ssd-gp3/ubuntu-noble-24.04-amd64-server-*`), key pair `eventsarthi2`, public IPv4 (`54.252.149.81`) |
| **Amazon EBS Volume** | Root block device | `20 GB` `gp3`, encrypted (`encrypted = true`) |
| **EC2 User Data** | Bootstrap script | Installs `docker.io`, `docker-compose-v2`, `git`, `curl`; enables Docker systemd service; adds `ubuntu` to `docker` group; creates `/home/ubuntu/eventsaarthi/backend` |
| **AWS Security Group** | `eventsaarthi-web-sg` | Inbound TCP `22` (SSH), `80` (HTTP), `443` (HTTPS), `5000` & `5001` (Backend API); outbound `-1` all traffic allowed |

### 7.2 Object Storage (`terraform/s3.tf`)

| AWS Service / Resource | Bucket / Resource Name | Configuration |
|---|---|---|
| **Amazon S3 (Development)** | `eventsaarthi-dev-media-740583319039` | Localhost media uploads (`BucketOwnerEnforced`, CORS for localhost `5173`/`3000`, public `s3:GetObject` policy on `vendors/*`, `categories/*`, `uploads/*`, `showcase/*`, `force_destroy = true`) |
| **Amazon S3 (Production)** | `eventsaarthi-prod-media-740583319039` | Production media storage with **S3 Versioning Enabled**, `BucketOwnerEnforced`, public `s3:GetObject` read policy for `vendors/*`, `categories/*`, `uploads/*`, `showcase/*`, CORS allowlist (`https://eventsaarthi.cv`, `https://www.eventsaarthi.cv`, `http://54.252.149.81`, `https://54.252.149.81`, `http://localhost:5173`) |
| **Terraform S3 Assets** | `aws_s3_object.*_vendor_banners` | Pre-uploads category banners (`vendors/{venue,caterer,decorator,photographer,dj,transportation}/banner.jpg`) with `Cache-Control: public, max-age=31536000, immutable` |

### 7.3 CDN Blueprint (`terraform/cloudfront.tf`)

- Defines `aws_cloudfront_distribution.prod_media` (`PriceClass_200`, IPv6 enabled, AWS Managed CachingOptimized & SimpleCORS policies) for global/India edge caching of S3 and EC2 origins when CloudFront provisioning is enabled on the AWS account.
- In runtime (`backend/src/config/s3.js`), setting `AWS_CLOUDFRONT_MEDIA_URL` / `AWS_CLOUDFRONT_DEV_MEDIA_URL` rewrites S3 URLs dynamically; leaving them blank serves direct **HTTPS S3 URLs** to avoid mixed-content errors and regional proxy stalls.

---

## 8. Docker & Nginx Production Architecture

### 8.1 Container Definitions

- **Backend (`backend/Dockerfile`)**: Base `ubuntu:24.04` + Node.js `22.x`, installs production dependencies via `npm ci --omit=dev`, exposes port `5001`, runs `node src/server.js`, and defines a Docker `HEALTHCHECK` against `http://127.0.0.1:5001/health`.
- **Frontend (`frontend/Dockerfile`)**: Two-stage `ubuntu:24.04` build.
  - **Builder stage**: Installs Node.js `22.x`, runs `npm ci && npm run build` to output static hashed Vite assets in `/app/dist`.
  - **Runtime stage**: Installs `nginx`, creates `/var/cache/nginx/media`, copies `nginx.conf` and `/app/dist`, exposes port `80`, and runs `nginx -g 'daemon off;'`.
- **Orchestration (`docker-compose.yml`)**: Starts `eventsaarthi-backend` (`5001:5001`, `env_file: ./backend/.env`) first and waits for `service_healthy` before starting `eventsaarthi-frontend` (`80:80`). Both containers use `restart: unless-stopped`.

### 8.2 Nginx Reverse Proxy & Caching (`frontend/nginx.conf`)

- **Gzip Compression**: Compresses HTML, CSS, JS, JSON, XML, and SVG (`gzip_comp_level 6`).
- **SPA Routing**: `try_files $uri $uri/ /index.html` supports all React Router client routes on hard refresh.
- **Immutable Asset Caching**: `/assets/` served with `expires 1y; Cache-Control "public, max-age=31536000, immutable"`.
- **Reverse Proxy Rules**:
  - `/health` → `http://backend:5001/health`
  - `/api/` → `http://backend:5001`
  - `/socket.io/` → `http://backend:5001` with `Upgrade` / `Connection "upgrade"` headers (`86400s` read timeout)
  - `/media/prod/` & `/media/dev/` → Optional Nginx `proxy_cache` (`s3_media`, `1 GB` disk cache in `/var/cache/nginx/media`, `365d` TTL) proxying S3 buckets.

---

## 9. Git Workflow, CI/CD Types & GitHub Actions Pipeline

### 9.1 Git Repository & Branching Model

- **Remote Repository:** `https://github.com/Project2027Batch/EventSaarthi.git` (`origin`)
- **Primary Branches:**
  - `main` — Protected production branch; pushing non-markdown code changes triggers full CI verification, GHCR container publishing, and live AWS EC2 deployment.
  - `suraj` / `dev` — Active integration & development branches synced alongside `main`.
  - Feature / UI branches (`feature/omchandra`, `krishna`, `ui/design-tokens`, `ui/event-saarthi-assets`) — Isolated feature and design-system development merged via Pull Requests.

---

### 9.2 Types of CI/CD Automation Used in EventSaarthi

| Pipeline Type | Scope & Trigger | Tools & Execution |
|---|---|---|
| **1. Continuous Integration (CI — Code Verification)** | Every push to any branch & every PR to `main`/`master` | Runs parallel **Vitest + Supertest + `mongodb-memory-server`** backend integration tests alongside **ESLint + Vite** frontend checks. |
| **2. Container CI/CD (Docker Matrix + GHCR)** | After CI passes (`backend-test` + `frontend-check`) | Builds multi-architecture/layer-cached **Ubuntu 24.04** Docker images (`backend`, `frontend`) in parallel via **Docker Buildx** and publishes to **GitHub Container Registry (`ghcr.io`)** on `main`/`master`. |
| **3. Continuous Deployment (CD — Live EC2 Rollout)** | Automatic on push to `main` (when EC2 secrets are present) | Connects via SSH to AWS EC2 (`ubuntu@$EC2_HOST`), fast-forward pulls `main`, runs `docker compose up -d --build --remove-orphans`, and verifies `/health` and `/` return HTTP `200`. |
| **4. Infrastructure CI/CD (Terraform IaC)** | Manual / controlled infra changes (`terraform/`) | Declaratively provisions AWS EC2 (`t3.micro`), Security Group (`eventsaarthi-web-sg`), Dev & Prod S3 buckets + CORS/banner objects, and CloudFront distribution blueprints. |

---

### 9.3 GitHub Actions Pipeline Flowchart (`.github/workflows/ci-cd.yml`)

```mermaid
flowchart TD
  Trigger["Git Push (any branch, excl. **.md)\nPR to main/master · workflow_dispatch"] --> CIParallel
  subgraph CIParallel["Stage 1: Parallel CI Verification (ubuntu-latest, Node 22)"]
    BT["backend-test\nnpm cache + mongodb-binaries cache\nnpm test (Vitest integration suite)"]
    FC["frontend-check\nnpm cache\nnpm run lint && npm run build"]
  end

  CIParallel --> DockerMatrix["Stage 2: docker-build-push (matrix: backend & frontend)\nDocker Buildx + type=gha layer cache"]
  DockerMatrix -->|"Push on main / master"| GHCR["Publish Images to ghcr.io\nTags: sha-<commit>, latest"]
  GHCR -->|"Push on refs/heads/main"| DeployEC2["Stage 3: deploy-ec2\nSSH -> git pull main -> docker compose up -d --build"]
  DeployEC2 --> Verify["Post-Deploy Verification\ncurl /health & curl / (HTTP 200)"]
```

---

### 9.4 Detailed GitHub Actions Workflow Specification

- **Workflow Name:** `EventSaarthi CI/CD` ([.github/workflows/ci-cd.yml](./.github/workflows/ci-cd.yml))
- **Runner Environment:** `ubuntu-latest` with Node.js `22` (`NODE_VERSION: "22"`) and Container Registry `ghcr.io`
- **Permissions:** `contents: read`, `packages: write`
- **Speed & Cost Optimizations:**
  - **Concurrency Cancellation:** `concurrency: { group: ${{ github.workflow }}-${{ github.ref }}, cancel-in-progress: true }` cancels outdated runs when pushing new commits quickly.
  - **Markdown Skip (`paths-ignore: ["**.md"]`):** Documentation-only commits (`README.md`, `DATABASE_README.md`) skip unnecessary test/Docker builds.
  - **3-Layer Caching:** Lockfile npm caches (`backend/package-lock.json`, `frontend/package-lock.json`), MongoDB Memory Server binary cache (`~/.cache/mongodb-binaries`), and Docker Buildx GitHub Actions cache (`type=gha`, `mode=max`, scoped per service).

#### Job-by-Job Breakdown & Actions Used

1. **Job 1 — `backend-test` (`Backend Integration Tests`)**
   - Actions: `actions/checkout@v4`, `actions/setup-node@v4` (Node `22`, npm cache), `actions/cache@v4` (caches `~/.cache/mongodb-binaries`).
   - Commands: `npm ci --prefer-offline --no-audit` → `npm test` inside `backend/`.
2. **Job 2 — `frontend-check` (`Frontend Lint & Build`)** *(runs in parallel with `backend-test`)*
   - Actions: `actions/checkout@v4`, `actions/setup-node@v4` (Node `22`, npm cache).
   - Commands: `npm ci --prefer-offline --no-audit` → `npm run lint` → `npm run build` inside `frontend/`.
3. **Job 3 — `docker-build-push` (`Docker Build (backend/frontend on Ubuntu 24.04)`)** *(depends on `[backend-test, frontend-check]`)*
   - Matrix (`fail-fast: false`): builds `./backend/Dockerfile` and `./frontend/Dockerfile` concurrently.
   - Actions: `actions/checkout@v4`, `docker/setup-buildx-action@v3`, `docker/login-action@v3` (authenticates to `ghcr.io` with `GITHUB_TOKEN`), `docker/metadata-action@v5` (`sha-` and `latest` tags), `docker/build-push-action@v6` (builds with `type=gha` cache and pushes on `main`/`master`).
4. **Job 4 — `deploy-ec2` (`Deploy to AWS EC2`)** *(depends on `[docker-build-push]`, runs on `push` to `refs/heads/main`)*
   - Reads GitHub Repository Secrets `EC2_HOST` and `EC2_SSH_KEY` (skips gracefully if not configured).
   - Configures `~/.ssh/deploy_key` (`chmod 600`) + `ssh-keyscan`, then executes over SSH (`ubuntu@${EC2_HOST}`):
     - Clones or fast-forward pulls `origin main` into `$HOME/eventsaarthi` (leaving EC2 `backend/.env` untouched).
     - Runs `docker compose up -d --build --remove-orphans`.
     - Verifies live endpoints `http://127.0.0.1/health` and `http://127.0.0.1/`.

#### Required GitHub Repository Secrets

| Secret / Token | Where Used | Purpose |
|---|---|---|
| `GITHUB_TOKEN` *(automatic)* | `docker-build-push` | Authenticates `docker/login-action@v3` to publish images to `ghcr.io` |
| `EC2_HOST` | `deploy-ec2` | Production EC2 public IPv4 (`54.252.149.81`) |
| `EC2_SSH_KEY` | `deploy-ec2` | Private PEM key (`eventsarthi2.pem`) for SSH deployment as `ubuntu` |

---

## 10. Domain Hosting, DNS & HTTPS Setup

| Layer | Configuration |
|---|---|
| **Primary Domain** | `https://eventsaarthi.cv` |
| **DNS & Edge Network** | Cloudflare DNS (`christina.ns.cloudflare.com`, `ishaan.ns.cloudflare.com`) fronting EC2 origin IP `54.252.149.81` |
| **TLS / HTTPS** | Cloudflare Edge SSL (`Flexible` mode terminating TLS at Cloudflare and forwarding HTTP port `80` to EC2 Nginx) |
| **CORS Protection** | Backend `cors.js` dynamically allows `eventsaarthi.cv`, `www.eventsaarthi.cv`, EC2 IPv4, `ec2-*.compute.amazonaws.com`, `*.cloudfront.net`, and `localhost` |
| **Media Delivery** | Direct HTTPS Amazon S3 URLs (`eventsaarthi-prod-media-740583319039` / `eventsaarthi-dev-media-740583319039`), ensuring zero browser mixed-content warnings on HTTPS pages |

---

## 11. Environment Variables Reference

Configure `backend/.env` locally and on EC2 (never commit `.env`, `*.pem`, or `terraform.tfstate` to Git):

| Variable | Purpose |
|---|---|
| `PORT` | Backend API port (`5001`) |
| `NODE_ENV` | Runtime mode (`development` or `production`) |
| `MONGODB_URI` | MongoDB Atlas SRV connection string (or local MongoDB URI) |
| `MONGODB_DB_NAME` | Target database name (`eventsaarthi`) |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | Signing secrets for access and refresh JWT tokens |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Predefined Admin credentials bootstrapped at startup |
| `CLIENT_ORIGIN` | Allowed frontend origin(s), e.g., `https://eventsaarthi.cv,https://www.eventsaarthi.cv,http://54.252.149.81` |
| `AWS_REGION` | AWS S3 region (`ap-southeast-2`) |
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | IAM credentials for backend S3 uploads |
| `AWS_S3_BUCKET` / `AWS_S3_BUCKET_DEV` / `AWS_S3_BUCKET_PROD` | S3 bucket targets (`eventsaarthi-dev-media-*`, `eventsaarthi-prod-media-*`) |
| `AWS_CLOUDFRONT_MEDIA_URL` / `AWS_CLOUDFRONT_DEV_MEDIA_URL` | Optional CDN/proxy origin override (leave blank for direct HTTPS S3 URLs) |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | Razorpay gateway credentials (optional in non-production mock payment mode) |

---

## 12. Local Development, Testing & Deployment

### Run Locally (Without Docker)

```bash
# Terminal 1: Start Backend API (port 5001)
cd backend
npm install
npm run dev

# Terminal 2: Start Frontend Dev Server (port 5173, proxies /api & /socket.io -> 5001)
cd frontend
npm install
npm run dev
```

### Run Tests, Linting & Production Build

```bash
# Backend integration tests (Vitest + Supertest + mongodb-memory-server)
cd backend && npm test

# Frontend lint & Vite production build
cd frontend && npm run lint && npm run build
```

### Run Production Containers Locally or on EC2

```bash
docker compose up -d --build
```

### Provision / Update AWS Infrastructure via Terraform

```bash
source terraform/.env
terraform -chdir=terraform init
terraform -chdir=terraform apply -auto-approve
```
