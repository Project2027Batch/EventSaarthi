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

## 1. Platform Capabilities & User Roles

EventSaarthi provides strict role separation across public discovery and three authenticated portals:

| Portal / Role | Key Features |
|---|---|
| **Public Marketplace** | Hero search by service & city, category browsing (`Venue`, `Caterer`, `Decorator`, `Photographer`, `Transportation`, `DJ`), auto-scrolling **Celebration Moments** vertical gallery (`ShowcaseImage`), vendor portfolio pages, callback request popup (`CallbackRequest`), floating support chatbot, and policy/contact pages. |
| **Customer (`CUSTOMER`)** | Profile management with image-cropped S3 avatar upload, booking tracking (`bookings`), quote acceptance, Razorpay/mock checkout flow, reviews, and live vendor chat (`Socket.IO`). |
| **Vendor (`VENDOR`)** | Single-category vendor onboarding & dashboard (`Overview`, `Profile`, `Portfolio`, `Packages`, `Bookings`, `Messages`). Supports **1 cover image + up to 16 reference portfolio images** with crop tool, single primary service package (`Package`), availability calendar management, quote submission, and **Publish Live** visibility directly into the vendor's public category listing. |
| **Admin (`ADMIN`)** | Predefined platform administrator (`ADMIN_EMAIL` / `ADMIN_PASSWORD`), user & vendor management, vendor verification workflow (`Draft` / `Pending` / `Under Review` / `Verified` / `Rejected` / `Suspended`), **Public View Showcase Manager** (upload, crop, reorder up to 12 live home gallery slides), callback request management, analytics, and immutable audit logs (`AdminAuditLog`). |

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

## 9. Git Workflow & GitHub Actions CI/CD Pipeline

### 9.1 Git Repository & Branches

- **Remote:** `https://github.com/Project2027Batch/EventSaarthi.git` (`origin`)
- **Primary Branches:** `main` (production deploy trigger), `suraj`, `dev`

### 9.2 Automated CI/CD Pipeline (`.github/workflows/ci-cd.yml`)

Triggered on pushes (`branches: ["**"]`, skipping markdown-only commits via `paths-ignore: ["**.md"]`), pull requests to `main`/`master`, and manual `workflow_dispatch`. Uses `concurrency` with `cancel-in-progress: true`.

1. **`backend-test` (`ubuntu-latest`, Node 22)**
   - Caches `backend/package-lock.json` npm store and `~/.cache/mongodb-binaries` (`mongodb-memory-server`).
   - Runs `npm ci --prefer-offline --no-audit` and `npm test` (Vitest + Supertest integration suite).
2. **`frontend-check` (`ubuntu-latest`, Node 22)**
   - Runs in parallel with `backend-test`.
   - Installs dependencies, runs `npm run lint` (ESLint) and `npm run build` (Vite).
3. **`docker-build-push` (`needs: [backend-test, frontend-check]`)**
   - Matrix builds both `./backend/Dockerfile` and `./frontend/Dockerfile` (`ubuntu:24.04`) with **Docker Buildx** and GitHub Actions layer caching (`cache-from: type=gha`, `cache-to: type=gha,mode=max`).
   - Logs in to **GitHub Container Registry (`ghcr.io`)** using `GITHUB_TOKEN` and pushes tagged images (`sha-<commit>` and `latest`) when pushing to `main`/`master`.
4. **`deploy-ec2` (`needs: [docker-build-push]`, `if: push to refs/heads/main`)**
   - Connects over SSH to `ubuntu@$EC2_HOST` using GitHub Secrets (`EC2_HOST`, `EC2_SSH_KEY`).
   - Pulls `origin main` into `$HOME/eventsaarthi` (never overwriting EC2's local `backend/.env`), rebuilds and restarts containers via `docker compose up -d --build --remove-orphans`, and verifies HTTP `200` on `http://127.0.0.1/health` and `http://127.0.0.1/`.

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
