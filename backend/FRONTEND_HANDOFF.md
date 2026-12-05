# EventSaarthi Frontend Integration Guide

This guide documents the routes and payloads implemented in `src/`. All IDs and dates below are examples; replace IDs with MongoDB ObjectIds and provide dates accepted by the endpoint. Unless noted otherwise, successful API responses use the standard envelope described below.

## 1. Quick Start & Environment Setup

- Local server URL: `http://localhost:5000` (the default `PORT` is `5000`).
- API base URL: `http://localhost:5000/api/v1`.
- Health check: `GET http://localhost:5000/health` (outside the API prefix).
- Health-check response: `{"success":true,"statusCode":200,"data":{"status":"ok"},"message":"Service is healthy"}`.
- Install dependencies with `npm install`, copy `.env.example` to `.env`, then set `MONGODB_URI`, `JWT_ACCESS_SECRET`, and `JWT_REFRESH_SECRET`. Razorpay and Cloudinary credentials are only needed for those integrations; without Razorpay keys the non-production payment flow uses mock mode.
- Start the backend with `npm start`.
- CORS reads `CLIENT_ORIGIN`. The checked-in `.env.example` sets it to `http://localhost:3000`. If `CLIENT_ORIGIN` is unset, Express CORS reflects the requesting origin (`origin: true`). Socket.IO uses the same origin setting and allows `GET` and `POST`.
- To create the sample data, run `npm run seed` only against a database safe to reseed. The script clears the User, Category, Service, Vendor, Package, and Workspace collections, and refuses to run when `NODE_ENV=production`.

The seed script creates these accounts. All have password `Password123!`.

| Role | Email | Password |
|---|---|---|
| ADMIN | `admin@eventsaarthi.com` | `Password123!` |
| CUSTOMER | `customer@eventsaarthi.com` | `Password123!` |
| VENDOR | `vendor@eventsaarthi.com` | `Password123!` |
| VENDOR | `vendor.delhi@eventsaarthi.com` | `Password123!` |
| VENDOR | `vendor.mumbai@eventsaarthi.com` | `Password123!` |
| VENDOR | `vendor.jaipur@eventsaarthi.com` | `Password123!` |

The last three vendor accounts are additional seed accounts: the Vendor model requires a unique `userId` for each of the four seeded vendor profiles.

## 2. Authentication & Token Handling

- Register and login return `accessToken` and `refreshToken` in the JSON response body. Tokens are **not** set as cookies.
- Send the access token on protected HTTP requests as `Authorization: Bearer <accessToken>`.
- The access-token expiry defaults to `15m`; refresh-token expiry defaults to `7d`. Both are configurable through `JWT_ACCESS_EXPIRES_IN` and `JWT_REFRESH_EXPIRES_IN`.
- When a protected request returns `401`, submit the current refresh token in JSON to `POST /api/v1/auth/refresh`. A successful refresh rotates both tokens; replace both values and retry the original request once. If refresh fails, clear the local session and require login again.
- `POST /api/v1/auth/logout` requires the access token and removes the server-side refresh-token hash. It has no body. The frontend should also clear its locally held tokens.
- The refresh endpoint itself does not require an access-token header; it requires `{ "refreshToken": "..." }`.

Example Axios client (in-memory token storage; persist tokens only according to the frontend application's security policy):

```js
import axios from "axios";

const baseURL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api/v1";

export const api = axios.create({ baseURL });
const refreshClient = axios.create({ baseURL });

let accessToken = null;
let refreshToken = null;
let refreshRequest = null;

export function setAuthTokens(tokens) {
  accessToken = tokens?.accessToken ?? null;
  refreshToken = tokens?.refreshToken ?? null;
}

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (
      error.response?.status !== 401 ||
      !original ||
      original._retried ||
      /\/auth\/(login|register|refresh)$/.test(original.url || "") ||
      !refreshToken
    ) {
      return Promise.reject(error);
    }

    original._retried = true;
    try {
      if (!refreshRequest) {
        refreshRequest = refreshClient
          .post("/auth/refresh", { refreshToken })
          .then(({ data }) => {
            const tokens = {
              accessToken: data.data.accessToken,
              refreshToken: data.data.refreshToken,
            };
            setAuthTokens(tokens);
            return tokens.accessToken;
          })
          .finally(() => {
            refreshRequest = null;
          });
      }

      const newAccessToken = await refreshRequest;
      original.headers = original.headers || {};
      original.headers.Authorization = `Bearer ${newAccessToken}`;
      return api(original);
    } catch (refreshError) {
      setAuthTokens(null);
      return Promise.reject(refreshError);
    }
  },
);
```

After login or registration, pass `response.data.data` to `setAuthTokens`. The interceptor refreshes once per failed request and does not retry if there is no refresh token.

## 3. Standard Response & Error Formats

Successful endpoints return the `ApiResponse` envelope:

```json
{
  "success": true,
  "statusCode": 200,
  "data": {},
  "message": "Success"
}
```

`data` and `message` vary by endpoint. `errors` is omitted when empty.
Request objects validated by strict Zod schemas reject unknown keys; optional fields and defaults are called out in the endpoint entries.

Errors use the same envelope with `success: false` and `data: null`:

```json
{
  "success": false,
  "statusCode": 400,
  "data": null,
  "message": "Request validation failed",
  "errors": [
    { "path": "email", "message": "Invalid email" }
  ]
}
```

Zod validation errors are arrays of `{ "path": "<dot-separated request path>", "message": "<Zod issue message>" }`. Database validation errors use `message: "Database validation failed"` and an `errors` array of strings. Duplicate-key errors return `409`, `message: "A record with this value already exists"`, and `errors` containing the duplicate field names. Internal `5xx` responses hide implementation details and return `message: "Internal server error"`.

The authentication rate limiter returns this shape at `429`:

```json
{
  "success": false,
  "statusCode": 429,
  "data": null,
  "message": "Too many authentication requests"
}
```

| Status | Meaning in this API |
|---|---|
| `200` | Successful read, update, delete, logout, token refresh, or payment verification |
| `201` | Resource created (registration, vendor/package, enquiry/quote, booking acceptance, review, upload) |
| `400` | Request validation or business-rule input failure |
| `401` | Missing/invalid/expired access or refresh token; invalid credentials |
| `403` | Authenticated user has the wrong role or does not own the resource |
| `404` | Route or requested resource not found |
| `409` | Duplicate, conflicting state, or invalid status transition |
| `429` | More than 100 authentication requests in the 15-minute window |
| `500` | Unexpected server error |
| `413` | Upload exceeds the 5 MB file-size limit |
| `415` | Upload type or file signature is not accepted |
| `503` | Payment or Cloudinary configuration is unavailable |

## 4. Complete API Endpoint Reference

### Response data shapes

The response entries below name these exact serialized shapes. Mongoose document responses include `_id`, `__v`, `createdAt`, and `updatedAt` unless the controller uses an aggregate or projects/populates fields; optional properties may be absent when unset. Dates serialize as ISO strings and ObjectIds as strings.
In endpoint response examples, names such as `CategoryDoc` and `VendorProfile` refer to the concrete JSON shapes below, not literal string values.

```json
{
  "UserPublic": {
    "id": "<ObjectId>",
    "name": "A User",
    "email": "user@example.com",
    "phone": "<optional string>",
    "role": "CUSTOMER",
    "isVerified": false
  },
  "CategoryDoc": {
    "_id": "<ObjectId>",
    "name": "Venue",
    "slug": "venue",
    "description": "Description",
    "iconUrl": "https://example.com/icon.png",
    "isActive": true,
    "createdAt": "<ISO date>",
    "updatedAt": "<ISO date>",
    "__v": 0
  },
  "ServiceDoc": {
    "_id": "<ObjectId>",
    "name": "Wedding Venue",
    "slug": "wedding-venue",
    "categoryId": "<ObjectId or populated category>",
    "eventTypes": ["Wedding"],
    "isActive": true,
    "createdAt": "<ISO date>",
    "updatedAt": "<ISO date>",
    "__v": 0
  },
  "VendorDoc": {
    "_id": "<ObjectId>",
    "userId": "<ObjectId>",
    "businessName": "Example Events",
    "logoUrl": "https://example.com/logo.png",
    "coverImageUrl": "https://example.com/cover.png",
    "about": "About the business",
    "professions": ["Photographer"],
    "location": {
      "city": "Chandigarh",
      "state": "Chandigarh",
      "address": "Sector 17",
      "coordinates": {
        "type": "Point",
        "coordinates": [76.7794, 30.7333]
      }
    },
    "experienceYears": 5,
    "verificationStatus": "Verified",
    "verificationReason": "<optional string>",
    "documents": [{ "type": "BUSINESS_LICENSE", "url": "https://example.com/license.pdf" }],
    "portfolio": [{ "url": "https://example.com/photo.jpg", "type": "image" }],
    "availability": [{ "date": "<ISO date>", "status": "blocked" }],
    "ratingAvg": 4.5,
    "reviewCount": 10,
    "createdAt": "<ISO date>",
    "updatedAt": "<ISO date>",
    "__v": 0
  },
  "PackageDoc": {
    "_id": "<ObjectId>",
    "vendorId": "<ObjectId>",
    "serviceId": "<ObjectId or populated service>",
    "title": "Wedding Package",
    "description": "Package description",
    "price": 50000,
    "duration": "8 hours",
    "deliverables": ["Edited gallery"],
    "createdAt": "<ISO date>",
    "updatedAt": "<ISO date>",
    "__v": 0
  },
  "EnquiryDoc": {
    "_id": "<ObjectId>",
    "customerId": "<ObjectId>",
    "vendorId": "<ObjectId>",
    "eventType": "Wedding",
    "eventDate": "<ISO date>",
    "location": { "city": "Delhi", "state": "Delhi", "address": "Connaught Place" },
    "guestCount": 100,
    "serviceRequirements": ["Candid photography"],
    "status": "OPEN",
    "createdAt": "<ISO date>",
    "updatedAt": "<ISO date>",
    "__v": 0
  },
  "QuoteDoc": {
    "_id": "<ObjectId>",
    "enquiryId": "<ObjectId>",
    "vendorId": "<ObjectId>",
    "customerId": "<ObjectId>",
    "items": [{ "title": "Photography", "description": "Full-day coverage", "price": 50000 }],
    "totalAmount": 50000,
    "deliverables": ["Edited gallery"],
    "validUntil": "<ISO date>",
    "status": "QUOTE_SENT",
    "customerRequest": "<optional string>",
    "createdAt": "<ISO date>",
    "updatedAt": "<ISO date>",
    "__v": 0
  },
  "BookingDoc": {
    "_id": "<ObjectId>",
    "quoteId": "<ObjectId>",
    "customerId": "<ObjectId>",
    "vendorId": "<ObjectId>",
    "eventDate": "<ISO date>",
    "totalAmount": 50000,
    "status": "PAYMENT_PENDING",
    "cancellationReason": "<optional string>",
    "createdAt": "<ISO date>",
    "updatedAt": "<ISO date>",
    "__v": 0
  },
  "PaymentDoc": {
    "_id": "<ObjectId>",
    "bookingId": "<ObjectId>",
    "customerId": "<ObjectId>",
    "vendorId": "<ObjectId>",
    "transactionId": "<optional string>",
    "gatewayOrderId": "order_example",
    "gatewayMode": "mock",
    "amount": 50000,
    "platformFee": 5000,
    "vendorAmount": 45000,
    "status": "PENDING",
    "refundDetails": {
      "refundId": "refund_example",
      "amount": 50000,
      "reason": "Optional reason",
      "processedAt": "<ISO date>"
    },
    "createdAt": "<ISO date>",
    "updatedAt": "<ISO date>",
    "__v": 0
  },
  "WorkspaceDoc": {
    "_id": "<ObjectId>",
    "vendorId": "<ObjectId>",
    "professionType": "Photographer",
    "isActive": true,
    "equipment": ["Full-frame camera"],
    "deliverablesList": ["Edited photographs"],
    "shootCalendar": [],
    "createdAt": "<ISO date>",
    "updatedAt": "<ISO date>",
    "__v": 0
  },
  "ConversationDoc": {
    "_id": "<ObjectId>",
    "participants": ["<ObjectId or populated { _id, name, role }>"],
    "bookingRef": "<optional ObjectId>",
    "lastMessage": "Hello",
    "createdAt": "<ISO date>",
    "updatedAt": "<ISO date>",
    "__v": 0
  },
  "MessageDoc": {
    "_id": "<ObjectId>",
    "conversationId": "<ObjectId>",
    "senderId": "<ObjectId or populated { _id, name, role }>",
    "text": "Hello",
    "attachmentUrl": "<optional URL>",
    "quoteRef": "<optional ObjectId>",
    "isRead": false,
    "createdAt": "<ISO date>",
    "updatedAt": "<ISO date>",
    "__v": 0
  },
  "ReviewDoc": {
    "_id": "<ObjectId>",
    "bookingId": "<ObjectId>",
    "customerId": "<ObjectId or populated { _id, name }>",
    "vendorId": "<ObjectId>",
    "rating": 5,
    "comment": "Excellent service",
    "createdAt": "<ISO date>",
    "updatedAt": "<ISO date>",
    "__v": 0
  },
  "NotificationDoc": {
    "_id": "<ObjectId>",
    "userId": "<ObjectId>",
    "title": "New quote received",
    "message": "A vendor sent you a quote.",
    "type": "QUOTE",
    "referenceId": "<optional ObjectId>",
    "isRead": false,
    "createdAt": "<ISO date>",
    "updatedAt": "<ISO date>",
    "__v": 0
  }
}
```

`VendorPublic` is `VendorDoc` without `documents` and `verificationReason`; that redacted shape is used for public vendor detail, comparison, and favorites. `VendorSearchResult` is `VendorPublic` plus `packageCount`, and optional `minPackagePrice` and `maxPackagePrice`. `VendorProfile` is `VendorPublic` plus `packages`; each package's `serviceId` is populated with `{ "_id", "name", "slug", "categoryId", "eventTypes" }`. The package-list endpoint populates the same `serviceId` fields. `AdminVendorDoc` is `VendorDoc` with `userId` populated as `{ "_id", "name", "email", "phone" }`.

### Authentication

All four auth endpoints share a rate limit of 100 requests per 15 minutes.

| Method & full path | Access | Path/query | Request body | Success response |
|---|---|---|---|---|
| `POST /api/v1/auth/register` | Public | — | `{"name":"Taylor","email":"taylor@example.com","phone":"555-0100","password":"Password123!","role":"CUSTOMER"}`. Required: `name` (1–100 chars), `email`, `password` (8–128 chars). `phone` optional (max 30 chars); `role` optional and defaults to `CUSTOMER`; only `CUSTOMER` or `VENDOR` can self-register. | `201 {"success":true,"statusCode":201,"data":{"user":UserPublic,"accessToken":"<JWT>","refreshToken":"<JWT>"},"message":"Registration successful"}` |
| `POST /api/v1/auth/login` | Public | — | `{"email":"customer@eventsaarthi.com","password":"Password123!"}`. Both fields required; password length 1–128. | `200 {"success":true,"statusCode":200,"data":{"user":UserPublic,"accessToken":"<JWT>","refreshToken":"<JWT>"},"message":"Login successful"}` |
| `POST /api/v1/auth/logout` | Protected: any authenticated role | — | No body | `200 {"success":true,"statusCode":200,"data":null,"message":"Logout successful"}` |
| `POST /api/v1/auth/refresh` | Public; valid refresh token required | — | `{"refreshToken":"<current refresh JWT>"}`. Required, non-empty string. | `200 {"success":true,"statusCode":200,"data":{"user":UserPublic,"accessToken":"<new JWT>","refreshToken":"<rotated JWT>"},"message":"Token refreshed"}` |

### Catalog: categories and services

| Method & full path | Access | Path/query | Request body | Success response |
|---|---|---|---|---|
| `GET /api/v1/categories` | Public | — | No body | `200 {"success":true,"statusCode":200,"data":[CategoryDoc],"message":"Categories retrieved"}` (active categories, name ascending) |
| `GET /api/v1/categories/:id` | Public | `id`: 24-character hex ObjectId | No body | `200 {"success":true,"statusCode":200,"data":CategoryDoc,"message":"Category retrieved"}` |
| `POST /api/v1/categories` | Protected: `ADMIN` | — | `{"name":"Venue","slug":"venue","description":"Event venues","iconUrl":"https://example.com/venue.png","isActive":true}`. Required: `name`, `slug`; others optional. | `201 {"success":true,"statusCode":201,"data":CategoryDoc,"message":"Category created"}` |
| `PATCH /api/v1/categories/:id` | Protected: `ADMIN` | `id`: ObjectId | Same category fields, all optional; at least one field required. | `200 {"success":true,"statusCode":200,"data":CategoryDoc,"message":"Category updated"}` |
| `DELETE /api/v1/categories/:id` | Protected: `ADMIN` | `id`: ObjectId | No body | `200 {"success":true,"statusCode":200,"data":CategoryDoc,"message":"Category deleted"}`. Returns `409` while services reference the category. |
| `GET /api/v1/services` | Public | Optional query: `categoryId` (ObjectId), `eventType` (string) | No body | `200 {"success":true,"statusCode":200,"data":[ServiceDoc],"message":"Services retrieved"}`. `categoryId` is populated as `{ "_id", "name", "slug" }`. |
| `GET /api/v1/services/:id` | Public | `id`: ObjectId | No body | `200 {"success":true,"statusCode":200,"data":ServiceDoc,"message":"Service retrieved"}`; active `categoryId` is populated as `{ "_id", "name", "slug" }`. |
| `POST /api/v1/services` | Protected: `ADMIN` | — | `{"name":"Wedding Venue","slug":"wedding-venue","categoryId":"<ObjectId>","eventTypes":["Wedding"],"isActive":true}`. Required: `name`, `slug`, `categoryId`; others optional. | `201 {"success":true,"statusCode":201,"data":ServiceDoc,"message":"Service created"}` (`categoryId` is an ObjectId string). |
| `PATCH /api/v1/services/:id` | Protected: `ADMIN` | `id`: ObjectId | Same service fields, all optional; at least one field required. | `200 {"success":true,"statusCode":200,"data":ServiceDoc,"message":"Service updated"}` |
| `DELETE /api/v1/services/:id` | Protected: `ADMIN` | `id`: ObjectId | No body | `200 {"success":true,"statusCode":200,"data":ServiceDoc,"message":"Service deleted"}`. Returns `409` while vendor packages reference the service. |

### Vendors: discovery, profiles, packages, and comparison

`GET /api/v1/vendors` accepts these validated query parameters:

| Parameter | Type / behavior |
|---|---|
| `keyword` | Optional non-empty string, max 100; text search against indexed business name/about |
| `city` | Optional city string; case-insensitive exact match |
| `categoryId` | Optional ObjectId; matches vendors with packages using an active service in the category |
| `serviceId` | Optional ObjectId; matches vendors with packages for that active service; when combined with `categoryId`, the service must belong to it |
| `profession` | Optional exact vendor-profession value |
| `minPrice`, `maxPrice` | Optional nonnegative numbers; filter package prices inclusively; `minPrice <= maxPrice` |
| `minRating` | Optional number from 0 to 5 |
| `verifiedOnly` | Boolean; defaults to `true`. Send `false` to include unverified vendors |
| `availableDate` | Optional date; excludes a vendor if any booked or blocked availability entry falls on that UTC date |
| `sortBy` | `rating` (default), `price_asc`, `price_desc`, or `experience` |
| `page` | Integer >= 1; defaults to `1` |
| `limit` | Integer 1–100; defaults to `20` |

| Method & full path | Access | Path/query | Request body | Success response |
|---|---|---|---|---|
| `GET /api/v1/vendors` | Public | Query parameters above | No body | `200 {"success":true,"statusCode":200,"data":{"vendors":[VendorSearchResult],"pagination":{"page":1,"limit":20,"total":1,"totalPages":1}},"message":"Vendors retrieved"}`. `verifiedOnly=false` removes the verification-status filter, so every status can be included. |
| `POST /api/v1/vendors/compare` | Public | — | `{"vendorIds":["<ObjectId-1>","<ObjectId-2>"]}`. 2–4 unique ObjectIds. | `200 {"success":true,"statusCode":200,"data":{"vendors":[{"vendorId":"<ObjectId>","businessName":"Example Events","priceRange":{"min":30000,"max":50000},"ratingAvg":4.5,"reviewCount":10,"experienceYears":5,"professions":["Photographer"],"city":"Chandigarh","verificationStatus":"Verified","packagesCount":2}]},"message":"Vendor comparison retrieved"}` |
| `POST /api/v1/vendors` | Protected: `VENDOR` | — | `{"businessName":"Example Events","professions":["Photographer"],"location":{"city":"Chandigarh","state":"Chandigarh","address":"Sector 17","coordinates":{"type":"Point","coordinates":[76.7794,30.7333]}},"experienceYears":5,"portfolio":[{"url":"https://example.com/photo.jpg","type":"image"}]}`. Required: `businessName`, `professions` (1–7), `location`; other supported fields: `logoUrl`, `coverImageUrl`, `about`, `experienceYears`, `documents`, `portfolio`, `availability`. | `201 {"success":true,"statusCode":201,"data":VendorDoc,"message":"Vendor profile created"}` |
| `PATCH /api/v1/vendors/:id` | Protected: `VENDOR`, owner only | `id`: vendor ObjectId | Partial vendor fields from create, plus `submitForVerification` boolean. `logoUrl`, `coverImageUrl`, and `about` also accept `null`; at least one property is required. | `200 {"success":true,"statusCode":200,"data":VendorDoc,"message":"Vendor profile updated"}`. `submitForVerification:true` moves eligible `Draft`/`Rejected` profiles to `Pending`; requires business name, profession, complete location, and at least one document. |
| `GET /api/v1/vendors/:id` | Public | `id`: vendor ObjectId | No body | `200 {"success":true,"statusCode":200,"data":VendorProfile,"message":"Vendor profile retrieved"}`. Includes packages; excludes `documents` and `verificationReason`. |
| `POST /api/v1/vendors/:id/packages` | Protected: `VENDOR`, owner only | `id`: vendor ObjectId | `{"serviceId":"<ObjectId>","title":"Wedding Package","description":"Full-day coverage","price":50000,"duration":"8 hours","deliverables":["Edited gallery"]}`. Required: `serviceId`, `title`, finite nonnegative `price`, `duration`; `description` and `deliverables` optional. | `201 {"success":true,"statusCode":201,"data":PackageDoc,"message":"Package created"}` |
| `GET /api/v1/vendors/:id/packages` | Public | `id`: vendor ObjectId | No body | `200 {"success":true,"statusCode":200,"data":[PackageDoc],"message":"Packages retrieved"}`; `serviceId` is populated with service `name`, `slug`, `categoryId`, and `eventTypes`. |

### Users: favorites

| Method & full path | Access | Path/query | Request body | Success response |
|---|---|---|---|---|
| `POST /api/v1/users/favorites/:vendorId` | Protected: `CUSTOMER` | `vendorId`: vendor ObjectId | No body | `200 {"success":true,"statusCode":200,"data":{"vendorId":"<ObjectId>","isFavorite":true},"message":"Favorite updated"}`. Calling again toggles it off. |
| `GET /api/v1/users/favorites` | Protected: `CUSTOMER` | — | No body | `200 {"success":true,"statusCode":200,"data":[VendorPublic],"message":"Favorites retrieved"}`. This response does not include search-only package statistics. |

### Enquiries

| Method & full path | Access | Path/query | Request body | Success response |
|---|---|---|---|---|
| `POST /api/v1/enquiries` | Protected: `CUSTOMER` | — | `{"vendorId":"<ObjectId>","eventType":"Wedding","eventDate":"<future ISO date>","location":{"city":"Delhi","state":"Delhi","address":"Connaught Place"},"guestCount":100,"serviceRequirements":["Candid photography"]}`. Required: `vendorId`, `eventType`, future `eventDate`, all `location` fields, and integer `guestCount` (1–100000). `serviceRequirements` optional (max 50 strings). | `201 {"success":true,"statusCode":201,"data":EnquiryDoc,"message":"Enquiry created"}`. Notifies the vendor. |
| `GET /api/v1/enquiries` | Protected: `CUSTOMER` or `VENDOR` | — | No body | `200 {"success":true,"statusCode":200,"data":[EnquiryDoc],"message":"Enquiries retrieved"}`. Customer sees sent enquiries; vendor sees received enquiries. A vendor without a profile receives an empty array. |
| `GET /api/v1/enquiries/:id` | Protected: `CUSTOMER` or `VENDOR`; participant only | `id`: enquiry ObjectId | No body | `200 {"success":true,"statusCode":200,"data":EnquiryDoc,"message":"Enquiry retrieved"}` |

### Quotes

| Method & full path | Access | Path/query | Request body | Success response |
|---|---|---|---|---|
| `POST /api/v1/quotes` | Protected: `VENDOR` with a verified vendor profile | — | `{"enquiryId":"<ObjectId>","items":[{"title":"Photography","description":"Full-day coverage","price":50000}],"deliverables":["Edited gallery"],"validUntil":"<future ISO date>"}`. Required: `enquiryId`, 1–100 `items`, and `validUntil` (must be future). Each item requires `title` and positive `price`; `description` optional. `deliverables` optional (max 100). `totalAmount` is calculated by the server. | `201 {"success":true,"statusCode":201,"data":QuoteDoc,"message":"Quote sent"}`. Notifies customer and changes an `OPEN` enquiry to `QUOTED`. |
| `PATCH /api/v1/quotes/:id` | Protected: `VENDOR` (quote owner) or `CUSTOMER` (quote customer) | `id`: quote ObjectId | Vendor body: `{"items":[{"title":"Photography","price":55000}],"deliverables":["Edited gallery"],"validUntil":"<future ISO date>"}`; at least one vendor field. Customer negotiation body: `{"status":"NEGOTIATION","message":"Can you include an album?"}`. | `200 {"success":true,"statusCode":200,"data":QuoteDoc,"message":"Quote updated"}` |
| `POST /api/v1/quotes/:id/accept` | Protected: `CUSTOMER`, quote customer | `id`: quote ObjectId | No body | New acceptance: `201 {"success":true,"statusCode":201,"data":BookingDoc,"message":"Quote accepted; booking created"}`. An idempotent retry for an already accepted quote returns `200` with the existing booking and message `"Quote already accepted"`. |
| `POST /api/v1/quotes/:id/reject` | Protected: `CUSTOMER`, quote customer | `id`: quote ObjectId | No body | `200 {"success":true,"statusCode":200,"data":QuoteDoc,"message":"Quote rejected"}` |

### Bookings

| Method & full path | Access | Path/query | Request body | Success response |
|---|---|---|---|---|
| `GET /api/v1/bookings` | Protected: `CUSTOMER`, `VENDOR`, or `ADMIN` | — | No body | `200 {"success":true,"statusCode":200,"data":[BookingDoc],"message":"Bookings retrieved"}`. Customer/vendor see their own; admin sees all. |
| `GET /api/v1/bookings/:id` | Protected: `CUSTOMER`, `VENDOR`, or `ADMIN`; participant unless admin | `id`: booking ObjectId | No body | `200 {"success":true,"statusCode":200,"data":BookingDoc,"message":"Booking retrieved"}` |
| `PATCH /api/v1/bookings/:id/status` | Protected: `CUSTOMER`, `VENDOR`, or `ADMIN`; participant unless admin | `id`: booking ObjectId | `{"status":"IN_PROGRESS","cancellationReason":"<optional when requesting cancellation>"}`. `status` required; `cancellationReason` optional except a cancellation request needs a reason. | `200 {"success":true,"statusCode":200,"data":BookingDoc,"message":"Booking status updated"}` |
| `POST /api/v1/bookings/:id/cancel` | Protected: `CUSTOMER`, booking owner | `id`: booking ObjectId | `{"reason":"Event plans changed"}`. Required, trimmed string of 1–2000 characters. | `200 {"success":true,"statusCode":200,"data":BookingDoc,"message":"Booking cancellation updated"}` |

Transitions, authorization, and payment restrictions are detailed in [Enums, Constants & State Machines](#5-enums-constants--state-machines). Status updates cannot set `CONFIRMED` or `REFUNDED`; those are updated by verified payment/refund events.

### Payments

| Method & full path | Access | Path/query | Request body | Success response |
|---|---|---|---|---|
| `POST /api/v1/payments/create` | Protected: `CUSTOMER`, booking owner | — | `{"bookingId":"<ObjectId>"}` | `201 {"success":true,"statusCode":201,"data":{"paymentId":"<ObjectId>","gatewayOrderId":"<gateway order id>","amount":5000000,"currency":"INR","keyId":"<Razorpay key id or null>","mode":"razorpay"},"message":"Payment order created"}`. `amount` is paise. In mock mode, `data` also contains `mockVerification` as documented in the Payment Flow section. An existing pending order returns `200` and message `"Payment order retrieved"`. |
| `POST /api/v1/payments/verify` | Protected: `CUSTOMER`, payment owner | — | `{"razorpay_order_id":"<gatewayOrderId>","razorpay_payment_id":"<payment id>","razorpay_signature":"<64-character hex signature>"}` | `200 {"success":true,"statusCode":200,"data":{"payment":PaymentDoc,"booking":BookingDoc},"message":"Payment verified and booking confirmed"}`. If the booking had already been cancelled, the message indicates cancellation/refund processing instead. |
| `POST /api/v1/payments/webhook` | Public route; requires valid `X-Razorpay-Signature` | — | Razorpay webhook JSON. Captured-event example: `{"event":"payment.captured","payload":{"payment":{"entity":{"order_id":"<gatewayOrderId>","id":"<paymentId>","amount":5000000,"currency":"INR"}}}}`. The handler also processes `payment.failed` and `refund.processed`. | `200 {"success":true,"statusCode":200,"data":{"received":true},"message":"Webhook processed"}` |

### Workspaces

All workspace routes require a protected `VENDOR` account and an existing vendor profile. The workspace profession must also be listed on that vendor's profile.

| Method & full path | Access | Path/query | Request body | Success response |
|---|---|---|---|---|
| `GET /api/v1/workspaces/my-workspaces` | Protected: `VENDOR` | — | No body | `200 {"success":true,"statusCode":200,"data":[WorkspaceDoc],"message":"Workspaces retrieved"}` |
| `POST /api/v1/workspaces` | Protected: `VENDOR` | — | Discriminated by `professionType`. Photographer: `{"professionType":"Photographer","equipment":["Full-frame camera"],"deliverablesList":["Edited photos"],"shootCalendar":[{"date":"<ISO date>","clientName":"Client","notes":"Optional"}]}`. Caterer requires `perPlatePricing:{"min":500,"max":1200}` and `staffCount`; optional `menuItems:[{"name":"Paneer tikka","category":"Starter","isVeg":true}]`. Venue accepts optional `halls:[{"name":"Main Hall","capacity":200,"pricePerDay":50000}]` and `facilities:["Parking"]`. Decorator accepts optional `themes:[{"name":"Floral","basePrice":50000,"images":["https://example.com/theme.jpg"]}]` and `materialsInventory:["Flowers"]`. | `201 {"success":true,"statusCode":201,"data":WorkspaceDoc,"message":"Workspace created"}` |
| `PATCH /api/v1/workspaces/:id` | Protected: `VENDOR`, workspace owner | `id`: workspace ObjectId | Partial profession-specific fields only (same field names and inner shapes as create, excluding `professionType`); at least one field required. | `200 {"success":true,"statusCode":200,"data":WorkspaceDoc,"message":"Workspace updated"}` |

### Messages (REST)

Messages are sent through Socket.IO; REST is read-only.

| Method & full path | Access | Path/query | Request body | Success response |
|---|---|---|---|---|
| `GET /api/v1/messages/conversations` | Protected: any authenticated role | — | No body | `200 {"success":true,"statusCode":200,"data":[ConversationDoc],"message":"Conversations retrieved"}`. `participants` are populated with `{ "_id", "name", "role" }`. |
| `GET /api/v1/messages/:conversationId/messages` | Protected: any authenticated role; conversation participant only | `conversationId`: ObjectId. Query `page` integer >= 1, default `1`; `limit` 1–100, default `50`. | No body | `200 {"success":true,"statusCode":200,"data":{"messages":[MessageDoc],"pagination":{"page":1,"limit":50,"total":1,"totalPages":1}},"message":"Messages retrieved"}`. Messages are chronological; `senderId` is populated with `{ "_id", "name", "role" }`. |

### Reviews

| Method & full path | Access | Path/query | Request body | Success response |
|---|---|---|---|---|
| `POST /api/v1/reviews` | Protected: `CUSTOMER`, booking owner; booking must be `COMPLETED` | — | `{"bookingId":"<ObjectId>","rating":5,"comment":"Excellent service"}`. All fields required; `rating` integer 1–5 and `comment` 1–3000 characters. | `201 {"success":true,"statusCode":201,"data":{"review":ReviewDoc,"vendor":{"_id":"<ObjectId>","ratingAvg":4.8,"reviewCount":11}},"message":"Review submitted"}` |
| `GET /api/v1/reviews/vendor/:vendorId` | Public | `vendorId`: ObjectId. Query `page` integer >= 1, default `1`; `limit` 1–100, default `20`. | No body | `200 {"success":true,"statusCode":200,"data":{"reviews":[ReviewDoc],"pagination":{"page":1,"limit":20,"total":1,"totalPages":1}},"message":"Vendor reviews retrieved"}`. `customerId` is populated with `{ "_id", "name" }`. |

### Uploads

| Method & full path | Access | Path/query | Request body | Success response |
|---|---|---|---|---|
| `POST /api/v1/uploads` | Protected: any authenticated role | — | `multipart/form-data`, one file field named `file` | `201 {"success":true,"statusCode":201,"data":{"url":"https://res.cloudinary.com/...","publicId":"eventsaarthi/...","format":"jpg","size":12345},"message":"File uploaded"}` |

### Notifications

| Method & full path | Access | Path/query | Request body | Success response |
|---|---|---|---|---|
| `GET /api/v1/notifications` | Protected: any authenticated role | Query `page` integer >= 1, default `1`; `limit` 1–100, default `30` | No body | `200 {"success":true,"statusCode":200,"data":{"notifications":[NotificationDoc],"unreadCount":1,"pagination":{"page":1,"limit":30,"total":1,"totalPages":1}},"message":"Notifications retrieved"}` |
| `PATCH /api/v1/notifications/:id/read` | Protected: any authenticated role; own notification only | `id`: notification ObjectId | No body | `200 {"success":true,"statusCode":200,"data":NotificationDoc,"message":"Notification marked as read"}` |
| `PATCH /api/v1/notifications/read-all` | Protected: any authenticated role | — | No body | `200 {"success":true,"statusCode":200,"data":{"updatedCount":1},"message":"Notifications marked as read"}` |

### Admin

| Method & full path | Access | Path/query | Request body | Success response |
|---|---|---|---|---|
| `GET /api/v1/admin/vendors/pending` | Protected: `ADMIN` | — | No body | `200 {"success":true,"statusCode":200,"data":[AdminVendorDoc],"message":"Pending vendors retrieved"}`. Includes vendors in `Pending` or `Under Review`. |
| `PATCH /api/v1/admin/vendors/:id/verify` | Protected: `ADMIN` | `id`: vendor ObjectId | `{"verificationStatus":"Verified","reason":"Documents checked"}`. `verificationStatus` required and must be `Verified`, `Rejected`, or `Suspended`; `reason` optional (max 1000 characters). | `200 {"success":true,"statusCode":200,"data":AdminVendorDoc,"message":"Vendor verification updated"}` |

### Additional request validation details

These are the relevant Zod constraints beyond the example bodies above. String fields marked `.trim()` are trimmed before the controller receives them; email is lowercased. Coerced date fields accept values parsed by JavaScript `Date`.

- **IDs and slugs:** IDs are 24-character hexadecimal strings. Catalog slugs are 1–120 characters matching lowercase letters/digits separated by single hyphens (`^[a-z0-9]+(?:-[a-z0-9]+)*$`).
- **Categories:** `name` 1–100 characters; `description` max 1000; `iconUrl` must be a URL; `isActive` is boolean. Create requires name/slug; patch is non-empty.
- **Services:** `name` 1–100; `eventTypes` is optional, max 30 strings of 1–60 characters; `isActive` boolean. Create requires name/slug/categoryId; patch is non-empty.
- **Vendor profile:** `businessName` 1–150; `about` max 3000; professions is 1–7 values from the Vendor Professions enum; city/state 1–100 and address 1–500; GeoJSON `type` is `Point` and coordinates are `[longitude, latitude]` with ranges `[-180,180]` and `[-90,90]`. `experienceYears` is integer 0–100. Documents: max 30, type 1–100 and URL. Portfolio: max 100, URL and type 1–60. Availability: max 500, date and status `booked`/`blocked`. Patch allows `logoUrl`, `coverImageUrl`, and `about` to be null; patch is non-empty.
- **Packages:** title 1–150, description max 3000, finite price >= 0, duration 1–100; deliverables max 50 strings of 1–300 characters.
- **Enquiries:** eventType 1–100; eventDate must be future; location limits are the same city/state/address lengths above; guestCount integer 1–100000; serviceRequirements max 50 strings of 1–500.
- **Quotes:** 1–100 items; item title 1–150, description max 1000, price finite and greater than 0. Deliverables max 100 strings of 1–300. `validUntil` must be future. Customer negotiation message is 1–2000 characters.
- **Booking changes:** `cancellationReason` and cancellation `reason` are 1–2000 characters. Status must be a Booking Status enum value, subject to the role/state rules below.
- **Workspaces:** Photographer string lists max 100 entries of 1–200 characters; shoot calendar max 500 entries, with clientName 1–150 and notes max 1000. Caterer pricing values are finite and nonnegative with `min <= max`; menu max 500 entries (name 1–150, category 1–100); staffCount integer 0–10000. Venue halls max 100 (name 1–150, capacity integer 1–100000, pricePerDay finite and nonnegative); Decorator themes max 100 (name 1–150, basePrice finite and nonnegative, images max 50 valid URLs). Venue facilities, Photographer lists, and Decorator materials lists use max 100 strings of 1–200 characters.
- **Messages:** text is optional, trimmed, max 5000; attachmentUrl is optional URL max 2048; at least one must be non-empty. `quoteRef` and `conversationId` are ObjectIds. `mark_read.messageIds` is optional, max 100 ObjectIds.
- **Reviews:** rating integer 1–5; comment 1–3000 characters. A unique index allows one review per booking.
- **Pagination:** notification, message history, and review queries require integer `page >= 1`; their `limit` maxima/defaults are listed at their endpoints.

## 5. Enums, Constants & State Machines

### Model enums

| Field | Exact values |
|---|---|
| User roles | `CUSTOMER`, `VENDOR`, `ADMIN` |
| Vendor professions | `Photographer`, `Caterer`, `Decorator`, `Venue`, `Makeup Artist`, `Transportation`, `DJ` |
| Workspace discriminator types (supported) | `Photographer`, `Caterer`, `Venue`, `Decorator` |
| Vendor verification status | `Draft`, `Pending`, `Under Review`, `Verified`, `Rejected`, `Suspended` |
| Availability status | `booked`, `blocked` |
| Enquiry status | `OPEN`, `QUOTED`, `CLOSED` |
| Quote status | `QUOTE_SENT`, `NEGOTIATION`, `ACCEPTED`, `REJECTED` |
| Booking status | `PAYMENT_PENDING`, `CONFIRMED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLATION_REQUESTED`, `CANCELLED`, `REFUND_PENDING`, `REFUNDED` |
| Payment status | `PENDING`, `SUCCESS`, `FAILED`, `REFUNDED` |
| Payment gateway mode | `razorpay`, `mock` |
| Notification type | `ENQUIRY`, `QUOTE`, `BOOKING`, `PAYMENT`, `MESSAGE`, `SYSTEM` |

The database does not constrain `Service.eventTypes` or `Enquiry.eventType` to an enum. Seed examples use `Wedding`, `Birthday`, and `Corporate`.

### Profession workspace fields

These are the profession-specific schema fields accepted by workspace create/patch. Lists are arrays; nested members use the exact names shown.

| Workspace | Fields |
|---|---|
| `Photographer` | `equipment: string[]`; `deliverablesList: string[]`; `shootCalendar: { date, clientName, notes? }[]` |
| `Caterer` | `perPlatePricing: { min, max }`; `menuItems: { name, category, isVeg }[]`; `staffCount: number` |
| `Venue` | `halls: { name, capacity, pricePerDay }[]`; `facilities: string[]` |
| `Decorator` | `themes: { name, basePrice, images: string[] }[]`; `materialsInventory: string[]` |

For workspace creation, Caterer requires `perPlatePricing` and `staffCount`; the other workspace-specific fields are optional. The Zod patch schemas require at least one field. Nested limits and numeric constraints are enforced by the endpoint schemas.

### Booking transitions by role

Use `PATCH /api/v1/bookings/:id/status` only for the transitions listed. `POST /api/v1/bookings/:id/cancel` is the customer cancellation route and requires `{ "reason": "..." }`.

| Role | Current status | Allowed next status |
|---|---|---|
| CUSTOMER | `PAYMENT_PENDING` | `CANCELLED` |
| CUSTOMER | `CONFIRMED`, `IN_PROGRESS` | `CANCELLATION_REQUESTED` |
| VENDOR | `CONFIRMED` | `IN_PROGRESS` |
| VENDOR | `IN_PROGRESS` | `COMPLETED` |
| VENDOR | `CANCELLATION_REQUESTED` | No status update is accepted through this endpoint |
| ADMIN | `PAYMENT_PENDING` | `CANCELLED` |
| ADMIN | `CONFIRMED` | `IN_PROGRESS`, `CANCELLATION_REQUESTED` |
| ADMIN | `IN_PROGRESS` | `COMPLETED`, `CANCELLATION_REQUESTED` |
| ADMIN | `CANCELLATION_REQUESTED` | `CANCELLED`, `REFUND_PENDING` |
| ADMIN | `CANCELLED` | `REFUND_PENDING` |

Additional guards: a `CANCELLATION_REQUESTED` status requires a cancellation reason. A successfully paid booking cannot be moved directly to `CANCELLED`; it must go through `REFUND_PENDING`. Customers cannot cancel other statuses. The controller rejects attempts to set `CONFIRMED` or `REFUNDED` through the status endpoint for every role; verified payment/refund gateway events control those states. This also means the model transition map's `CANCELLATION_REQUESTED` → `CONFIRMED` entries for vendor/admin are not reachable through this route.

## 6. File Uploads Guide (Cloudinary)

- Endpoint: `POST /api/v1/uploads`
- Authentication: `Authorization: Bearer <accessToken>`.
- Content type: `multipart/form-data`.
- Exact Multer field name: `file` (one file).
- Maximum size: `5 * 1024 * 1024` bytes (5 MB).
- Allowed MIME types: `image/jpeg`, `image/png`, `image/gif`, `image/webp`, `application/pdf`. The server also checks the file signature, so changing only the MIME type is insufficient.
- Response data: `{ "url", "publicId", "format", "size" }`.
- Cloudinary must have `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` configured.

```js
const formData = new FormData();
formData.append("file", fileInput.files[0]);

const response = await api.post("/uploads", formData);
console.log(response.data.data); // { url, publicId, format, size }
```

Let Axios/browser set the multipart boundary; do not manually set a boundary header.

## 7. Payment Flow Guide (Razorpay / Mock Mode)

1. A customer accepts a quote with `POST /api/v1/quotes/:id/accept`. The response contains a booking with status `PAYMENT_PENDING`; a conversation is also created for the booking.
2. Create an order with `POST /api/v1/payments/create`, body `{"bookingId":"<booking ObjectId>"}`. The backend checks ownership and booking status, calculates the 10% platform fee and vendor amount, and returns `gatewayOrderId`, amount in paise, currency, `keyId`, and `mode`.
3. If `mode` is `razorpay`, open Razorpay Checkout with the returned fields:

   ```js
   const order = response.data.data;
   const checkout = new window.Razorpay({
     key: order.keyId,
     amount: order.amount,
     currency: order.currency,
     order_id: order.gatewayOrderId,
     handler: async (razorpayResult) => {
       await api.post("/payments/verify", razorpayResult);
     },
   });
   checkout.open();
   ```

   The standard Razorpay Checkout result contains the three fields expected by the verify endpoint: `razorpay_order_id`, `razorpay_payment_id`, and `razorpay_signature`.
4. On Checkout success, send its `razorpay_order_id`, `razorpay_payment_id`, and `razorpay_signature` to `POST /api/v1/payments/verify`. The backend verifies the HMAC and fetches the gateway payment to confirm its order, amount, INR currency, and captured status. A successful verification changes the booking to `CONFIRMED` and notifies the customer and vendor.
5. In local mock mode, do not open Razorpay Checkout. If both Razorpay key variables are absent and `NODE_ENV` is not `production`, the create response includes:

   ```json
   {
     "mockVerification": {
       "razorpay_payment_id": "mock_payment_<generated UUID>",
       "razorpay_signature": "<generated 64-character hex signature>"
     }
   }
   ```

   Send the returned values to `/payments/verify`, using `gatewayOrderId` as `razorpay_order_id`. Mock verification requires `MOCK_PAYMENT_SECRET` or `JWT_ACCESS_SECRET`.

If only one Razorpay credential is configured, or production has no Razorpay credentials, order creation fails with `503`. The signed webhook endpoint supports captured, failed, and processed-refund events; browser clients should use `/verify` after Checkout, not call the webhook.

## 8. Real-Time Socket.IO Integration

- Connect to the server origin, not the `/api/v1` prefix: `http://localhost:5000`.
- Authenticate with the access JWT as `io(BASE_URL, { auth: { token: accessToken } })`. The server also accepts a `Bearer ` prefix in `auth.token` or an `Authorization` handshake header.
- On connection, the socket automatically joins the current user's notification room. To send/receive conversation messages, first emit `join_conversation`.
- Socket event payloads are validated on the server. Event acknowledgements are optional.

### Client → Server

| Event | Payload | Acknowledgement / result |
|---|---|---|
| `join_conversation` | `{"conversationId":"<ObjectId>"}` | `{ "success": true, "conversationId": "<ObjectId>" }`; failure is `{ "success": false, "message": "..." }` |
| `send_message` | `{"conversationId":"<ObjectId>","text":"Hello","attachmentUrl":"https://example.com/file.jpg","quoteRef":"<optional ObjectId>"}`. `text` and `attachmentUrl` are individually optional, but at least one is required. `quoteRef` must be the quote linked to the booking conversation. | `{ "success": true, "data": MessageDoc }`; emitted message also arrives as `receive_message` to clients in the joined room |
| `mark_read` | `{"conversationId":"<ObjectId>","messageIds":["<optional ObjectId>"]}`. Omit `messageIds` to mark all unread messages sent by the other participant; max 100 IDs when provided. | `{ "success": true, "data": { "conversationId": "...", "readerId": "...", "messageIds": ["..."] } }`; server also emits `mark_read` to the other room members |

### Server → Client

| Event | Payload |
|---|---|
| `receive_message` | The saved Message document; `senderId` is populated as `{ "_id", "name", "role" }`. |
| `mark_read` | `{ "conversationId": "<ObjectId>", "readerId": "<ObjectId>", "messageIds": ["<ObjectId>"] }`. |
| `new_notification` | Saved Notification document with `userId`, `title`, `message`, `type`, `referenceId?`, `isRead`, timestamps, `_id`, and `__v`. |
| `message_error` | `{ "success": false, "message": "<error message>" }`; the same shape is sent through an event acknowledgement when supplied. |
| `connect_error` | Socket.IO connection error; server messages include `Authentication required`, `User no longer exists`, `Invalid or expired access token`, or `Socket authentication unavailable`. |

Current notification triggers are new enquiry (`ENQUIRY`), quote sent (`QUOTE`), newly confirmed booking to both parties (`BOOKING`), and new review (`SYSTEM`).

```js
import { io } from "socket.io-client";

const socket = io("http://localhost:5000", {
  auth: { token: accessToken },
});

socket.on("connect_error", (error) => console.error(error.message));
socket.on("new_notification", (notification) => console.log(notification));
socket.on("receive_message", (message) => console.log(message));
socket.on("mark_read", (receipt) => console.log(receipt));
socket.on("message_error", (error) => console.error(error.message));

socket.emit("join_conversation", { conversationId }, (ack) => {
  if (!ack.success) console.error(ack.message);
});

socket.emit(
  "send_message",
  { conversationId, text: "Hello!" },
  (ack) => {
    if (ack.success) console.log(ack.data);
    else console.error(ack.message);
  },
);

socket.emit("mark_read", { conversationId }, (ack) => {
  if (ack.success) console.log(ack.data);
});
```

## 9. End-to-End Frontend Flow Cheat Sheet

1. **Authenticate:** `POST /api/v1/auth/login`; retain both returned tokens.
2. **Search:** `GET /api/v1/vendors?city=Chandigarh&profession=Photographer&sortBy=rating`.
3. **View a profile:** `GET /api/v1/vendors/:id`; use the returned package and service IDs.
4. **Send an enquiry:** as `CUSTOMER`, `POST /api/v1/enquiries` with the vendor ID, future event date, location, guest count, and optional requirements.
5. **Vendor reviews leads and sends a quote:** as the vendor, `GET /api/v1/enquiries`, then `POST /api/v1/quotes` with that enquiry ID, items, and future `validUntil`.
6. **Customer accepts:** as the customer, optionally negotiate with `PATCH /api/v1/quotes/:id`, then `POST /api/v1/quotes/:id/accept`. The response is a `PAYMENT_PENDING` booking; a conversation is created automatically.
7. **Pay:** call `POST /api/v1/payments/create` with the booking ID. Use Razorpay Checkout when `mode` is `razorpay`; in `mock` mode, pass the returned `mockVerification` values directly to `POST /api/v1/payments/verify`.
8. **Chat:** call `GET /api/v1/messages/conversations` to find the booking conversation, connect Socket.IO with the access token, `join_conversation`, then use `send_message` and `mark_read`.
9. **Complete booking:** vendor advances `CONFIRMED` → `IN_PROGRESS` → `COMPLETED` with `PATCH /api/v1/bookings/:id/status`.
10. **Review:** the customer submits `POST /api/v1/reviews` with the completed booking ID, integer rating 1–5, and comment.

