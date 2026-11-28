# ESCAPE — a little world between the pages

ESCAPE is a cozy full-stack reading community for “dear escapers.” Readers can keep a personal page-number reading tracker, join genre clubs, share conversations, propose meetups, and arrange book exchanges. Community requests and sensitive actions are handled through the admin portal.

<p align="center">
  <img src="https://img.shields.io/badge/ESCAPE-Read%20%26%20Belong-cb526b?style=for-the-badge" alt="ESCAPE — Read and Belong" />
  <img src="https://img.shields.io/badge/React-Frontend-61dafb?style=for-the-badge&logo=react&logoColor=20232a" alt="React frontend" />
  <img src="https://img.shields.io/badge/Express-API-333333?style=for-the-badge&logo=express" alt="Express API" />
  <img src="https://img.shields.io/badge/MongoDB-Database-47a248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB database" />
  <img src="https://img.shields.io/badge/Socket.IO-Live%20chat-111111?style=for-the-badge&logo=socketdotio" alt="Socket.IO live chat" />
</p>

## ✨ Project at a glance

| Area | What dear escapers can do | What the project demonstrates |
|---|---|---|
| **My Books** | Save books, track reading status and page numbers, and keep private notes, quotes, ratings, and reviews | CRUD, forms, validation, user-owned data |
| **Clubs** | Discover genre groups, request membership, explore club shelves, post, comment, and suggest meetups | Relationships, approvals, role-based access, CRUD |
| **Chat** | Chat in the All Escapers room or an approved club room; trade chats are private to participants | Socket.IO, room access, file uploads |
| **Trade** | List books, exchange offers, confirm handoffs, and report a problem | REST workflows, authorization, state transitions |
| **Admin Portal** | Review requests and reports, manage active clubs, and inspect club conversations | Admin roles, review queues, activity records |

### How the pieces fit together

| Part | Technology or service | What it does | Connection |
|---|---|---|---|
| **Reader** | Browser | Uses ESCAPE to track books, join clubs, chat, arrange exchanges, and review the admin demo | Interacts with the React app |
| **Web app** | React + Vite | Displays the pages, forms, book shelves, and role-aware controls | Calls the API with REST/JSON and joins live chat with Socket.IO |
| **Application API** | Node.js + Express | Handles requests, authentication, permissions, uploads, and app workflows | Reads and writes MongoDB; emits and receives chat events |
| **Database** | MongoDB + Mongoose | Stores accounts, clubs, books, membership requests, posts, meetups, reports, and trades | Accessed by the Express API |
| **Live chat** | Socket.IO | Delivers room messages in real time | Connects the browser to the API; room access follows club membership |
| **Book covers** | Open Library | Supplies cover artwork for catalog books when an ISBN image is available | Loaded by the browser; designed covers are used as fallbacks |
| **Optional discussion prompts** | Gemini or OpenAI | Generates book-club discussion questions when configured | Called by the API only when an AI provider key is set |

### A typical ESCAPE journey

| Step | What happens | Result |
|---:|---|---|
| **1** | A reader creates an account and browses a genre club | They find a club that matches their reading interests |
| **2** | The reader requests to join | The host reviews the membership request |
| **3** | The host approves or declines | Approved readers can open that club’s books and chat; other club chats remain locked |
| **4** | The reader tracks pages in **My Books**, joins discussion, and suggests a meetup | Reading progress is saved; meetup proposals go to the admin for review |
| **5** | The reader offers or exchanges a book | Trade details and private chat stay limited to the participants; either participant can report a problem to the admin |
| **6** | The admin reviews submitted requests and reports | Decisions and moderation actions are handled in the protected admin portal |


## A. Problem Statement

Readers often keep reading progress, book recommendations, and book-club conversations in separate places. Finding people who enjoy the same genres and arranging a safe book exchange can also be difficult. ESCAPE brings those activities into one moderated space.

**Target users:** readers, club hosts, and an administrator. The real-world use case is a reader joining a genre club, tracking a book, discussing it, attending a meetup, and optionally arranging a book exchange with another member.

## B. Solution & Technology Stack

The interface is a responsive React application with a warm “strawberry picnic” visual theme. The Admin Portal is visible in the navigation for examiners and all visitors. Visitors see a clearly labeled, interactive Admin Portal demo with fictional sample records; its approval, report, club-removal, and chat actions affect demo data only and never display live requests or private chat. Signing in as an admin provides live controls and data protected by role-based API authorization. The portal includes approval queues for club requests, member invites, meetup proposals, member problem reports, club management, and a room-based view of all active club chats. Readers can see each active club in the chat sidebar; clubs without approved membership are shown as locked. The Express API uses MongoDB/Mongoose for stored data, JWT authentication for protected actions, Socket.IO for live chat, Multer for attachment uploads, and optional Gemini/OpenAI integration for discussion prompts.

Implemented areas include account registration, refresh-token rotation and logout; a shared book catalog; personal reading status, page progress, private notes, ratings, reviews and quotes; five seeded genre clubs; club membership and club creation requests; club posts and comments; online/offline meetup proposals and RSVPs; real-time room chat with file attachments; book listings and private trade offers with dual confirmation/reporting; admin review flows; activity records; and optional AI discussion prompts. See the API reference below for available endpoints. Club shelves include real published titles with ISBN-linked Open Library cover images and book-record links; if a cover is unavailable, ESCAPE displays its designed fallback cover. Running `npm run seed` again safely adds these titles and club shelf entries to an existing seeded database.

### Seeded real-book shelves

- **Happily Ever After (Love story):** *Pride and Prejudice*; *The Notebook*
- **The Unsaid Unsolved (Suspense):** *The Silent Patient*; *Gone Girl*
- **The Shadow Left Behind (Murder mystery):** *And Then There Were None*; *Murder on the Orient Express*
- **Chills and Thrills (Horror):** *The Haunting of Hill House*; *The Shining*
- **Smiles Between the Pages (Humour):** *Good Omens*; *The Hitchhiker’s Guide to the Galaxy*

These are catalog records and links to public book records, not book text. Cover artwork is requested from Open Library by ISBN with a designed-cover fallback.

### Technologies

- Frontend: React, Vite, `socket.io-client`, Lucide icons, CSS
- Backend: Node.js, Express, Socket.IO
- Database: MongoDB with Mongoose
- Authentication: bcrypt password hashing and JSON Web Tokens
- Uploads: Multer (configured for image and text/PDF attachments, maximum 5 MB)
- Optional AI: Gemini or OpenAI, configured with environment variables

## C. How to Run the Application

### Prerequisites

- Node.js 20.19+ or 22.12+ and npm
- MongoDB running locally, or a MongoDB connection URI
- Git (if cloning from a repository)

### Setup

1. Clone the repository and enter its root folder:

   ```bash
   git clone <your-github-repository-url>
   cd escape-capstone
   ```

2. Create `backend/.env` based on `backend/.env.example`. Set `MONGODB_URI` to your MongoDB connection string. Use your own long random JWT secrets. The frontend uses `http://localhost:5001/api` by default; set `VITE_API_URL` in `frontend/.env` only if the API is hosted elsewhere.

3. Install dependencies:

   ```bash
   npm run install:all
   ```

4. Start MongoDB, then seed sample clubs and demo accounts:

   ```bash
   npm run seed
   ```

   The seeded local demo password is `EscapePassword123!`. Sign in as `admin@escape.club` to use live approval tools locally. Visitors who are not admins can use the interactive sample preview; its controls change fictional demo data only. Demo account emails are `admin@escape.club`, `priya@escape.club`, and the host accounts `amara@escape.club`, `june@escape.club`, `rowan@escape.club`, `sana@escape.club`, and `isha@escape.club`.

5. Start both development servers from the project root:

   ```bash
   npm run dev
   ```

   Or run `npm run dev:backend` and `npm run dev:frontend` in separate terminals. The combined `npm run dev` command reuses an already running ESCAPE Vite frontend or backend instead of starting a duplicate. Keep the server terminal(s) open while using the app.

6. Open the exact local URL printed by Vite (usually **http://localhost:5173**; if that port is occupied it selects the next free port). The API health endpoint is **http://localhost:5001/api/health**. Development CORS permits localhost ports 5173 and 5174; for another port, add it to `CLIENT_ORIGIN` and restart the backend.

### Environment variables

The backend template is `backend/.env.example`. Key values are `PORT`, `CLIENT_ORIGIN`, `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_ACCESS_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN`, `UPLOAD_DIR`, `MAX_UPLOAD_BYTES`, `AI_PROVIDER`, and the optional AI provider key/model. Never commit `.env` files. In production, the backend refuses to start without strong, distinct JWT secrets, a database URI, and an HTTPS `CLIENT_ORIGIN`; local development keeps convenient defaults.

## D. Actors / User Roles

- **Reader:** registers, manages a personal collection and private reading notes, requests club membership, participates after approval, proposes meetups, chats, lists books, makes/accepts trade offers, confirms exchanges, and reports problems.
- **Club host:** all reader capabilities, plus maintains their own club’s details and shelf and may approve or decline membership requests for that club.
- **Admin:** approves or declines member club-creation requests and meetup proposals, can review community activity, inspect reported trade conversations, and archive active clubs from public browsing and club chats. Admin decisions are available through the protected admin API.

## E. Actor-Wise API Documentation

All API paths are relative to `http://localhost:5001/api`. Protected routes require `Authorization: Bearer <access-token>`. JSON request/response examples are abbreviated to the relevant fields; errors use the API error handler. IDs are MongoDB document IDs.

### Public and authenticated reader endpoints

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| GET | `/health` | API health check | Public |
| POST | `/auth/register` | Create reader account | Public |
| POST | `/auth/login` | Sign in | Public |
| POST | `/auth/refresh` | Refresh session token | Session token/cookie |
| POST | `/auth/logout` | End session | Public/session |
| GET | `/auth/me` | Current account | Signed in |
| GET | `/books?q=&genre=` | Search book catalog | Public |
| GET | `/books/:id` | Read catalog book | Public |
| POST | `/books` | Add a manually entered book | Signed in |
| GET | `/collection/me` | Read personal collection and stats | Signed in |
| POST | `/collection/me` | Add book to personal collection | Signed in |
| PATCH | `/collection/:id` | Update status/page/rating/private notes | Owner |
| DELETE | `/collection/:id` | Remove personal book | Owner |
| POST | `/collection/:id/quotes` | Add private quote | Owner |
| DELETE | `/collection/:id/quotes/:quoteId` | Delete private quote | Owner |
| GET | `/clubs` | List clubs | Public |
| GET | `/clubs/:id` | Club details and shelf | Public |
| POST | `/clubs/:id/join` | Request club membership | Signed in |
| GET | `/clubs/requests/mine` | View own club requests | Signed in |
| POST | `/clubs/requests` | Request a new club | Signed in |
| GET | `/clubs/:clubId/posts` | Read club posts | Approved member/admin |
| POST | `/clubs/:clubId/posts` | Create a post | Approved member/admin |
| PATCH/DELETE | `/clubs/:clubId/posts/:postId` | Edit/delete own post | Post owner/admin rules |
| POST | `/clubs/:clubId/posts/:postId/comments` | Comment on a post | Approved member/admin |
| PATCH/DELETE | `/clubs/:clubId/posts/:postId/comments/:commentId` | Edit/delete own comment | Comment owner/admin rules |
| GET | `/clubs/:clubId/meetups` | List meetups | Approved member/admin |
| POST | `/clubs/:clubId/meetups` | Propose online/offline meetup | Approved member/admin |
| POST | `/clubs/:clubId/meetups/:meetupId/rsvp` | RSVP to meetup | Approved member/admin |
| DELETE | `/clubs/:clubId/meetups/:meetupId` | Delete meetup | Authorized member/host/admin |
| GET | `/chat/rooms` | List accessible chat rooms | Signed in |
| GET | `/chat/rooms/:roomId/messages` | Read messages | Authorized room member/admin |
| POST | `/chat/rooms/:roomId/messages` | Send message/attachments | Authorized room member/admin |
| PATCH/DELETE | `/chat/messages/:messageId` | Edit/delete own message | Message owner/admin rules |
| GET | `/trades/listings` | Browse available listings | Signed in |
| POST | `/trades/listings` | Offer a book for exchange | Signed in |
| PATCH | `/trades/listings/:id/close` | Close own listing | Listing owner |
| GET | `/trades/offers/mine` | View own trade offers | Signed in |
| POST | `/trades/offers` | Offer a book in exchange | Signed in |
| PATCH | `/trades/offers/:offerId/decision` | Accept/decline received offer | Offer recipient |
| POST | `/trades/offers/:offerId/confirm` | Confirm exchange completion | Trade participant |
| POST | `/trades/offers/:offerId/report` | Report a trade issue | Trade participant |
| POST | `/reports` | Send a problem report from Home, My Books, Clubs, Chat, or Trade | Signed in |
| GET | `/ai/status` | Check optional AI availability | Public |
| POST | `/ai/discussion-prompts` | Generate discussion prompts | Signed in |

### Club host endpoints

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| PATCH | `/clubs/:id` | Update own club details | Club host |
| POST | `/clubs/:id/books` | Add book to club shelf | Club host |
| PATCH/DELETE | `/clubs/:id/books/:clubBookId` | Update/remove club shelf entry | Club host |
| GET | `/clubs/:id/members` | View membership requests/members | Host/admin |
| PATCH | `/clubs/:id/members/:membershipId/decision` | Approve/decline join request | Host/admin |
| DELETE | `/clubs/:id/members/:membershipId` | Remove club member | Host/admin |

### Admin endpoints

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| GET | `/admin/dashboard` | Review club requests, memberships, meetups, reports, activity | Admin |
| GET | `/admin/clubs` | List active clubs for management | Admin |
| DELETE | `/admin/clubs/:id` | Archive a club (hides it from club browsing and chat, retaining its records) | Admin |
| PATCH | `/admin/club-requests/:requestId/decision` | Approve/decline club request | Admin |
| PATCH | `/admin/meetups/:meetupId/decision` | Approve/decline meetup | Admin |
| PATCH | `/admin/clubs/:id/members/:membershipId/decision` | Decide membership request | Admin |
| GET | `/admin/trades/:offerId/chat` | Review reported trade chat | Admin; reported trade only |
| PATCH | `/admin/trade-reports/:reportId` | Resolve trade report | Admin |
| GET | `/admin/member-reports` | View member problem reports from site tabs | Admin |
| PATCH | `/admin/member-reports/:reportId` | Mark a member report reviewed or resolved | Admin |

### Example requests

Register:

```http
POST /api/auth/register
Content-Type: application/json
```

```json
{"name":"A reader","email":"reader@example.com","password":"a-long-password"}
```

Add a book to My Books:

```http
POST /api/collection/me
Authorization: Bearer <access-token>
Content-Type: application/json
```

```json
{"manualBook":{"title":"A Story","author":"A. Writer","genre":"Mystery"},"status":"Currently reading","currentPage":18,"totalPages":240}
```

Propose a meetup:

```json
{"title":"Sunday reading circle","mode":"online","meetingLink":"https://example.com/meet","scheduledAt":"2026-12-05T10:00:00.000Z","description":"Bring your current book."}
```

Create a trade listing (use either a catalog `bookId` or `manualBook`):

```http
POST /api/trades/listings
Authorization: Bearer <access-token>
Content-Type: application/json
```

```json
{"manualBook":{"title":"Pride and Prejudice","author":"Jane Austen","genre":"Love story","totalPages":448},"condition":"gently read","note":"Clean pages and a pressed flower bookmark."}
```

Send a trade offer (the recipient must accept before the private trade chat opens):

```http
POST /api/trades/offers
Authorization: Bearer <access-token>
Content-Type: application/json
```

```json
{"listingId":"<listing-id>","offeredBookId":"<book-id>","note":"Would you like to exchange these two stories?"}
```

Accept or decline an incoming offer with `PATCH /api/trades/offers/:offerId/decision` and `{"decision":"accept"}` or `{"decision":"decline"}`. After acceptance, both readers can use the private chat and each must call `POST /api/trades/offers/:offerId/confirm` to mark the handoff complete. A participant can report a problem with `POST /api/trades/offers/:offerId/report` and `{"reason":"The agreed handoff did not happen."}`.

Successful responses use a resource envelope such as `{"listing":{...}}` or `{"offer":{...}}`. Errors use `{"error":{"code":"...","message":"..."}}` with standard HTTP status codes (400 validation, 401 unauthenticated, 403 forbidden, 404 missing resource, 409 duplicate/conflict).

## Course Concepts Map

The project demonstrates client/server separation, component-based UI, forms and client/server validation, REST APIs, HTTP methods and status codes, CRUD, routing, access/refresh authentication, password hashing, role-based and ownership authorization, environment configuration, Mongoose schemas/relations/indexes, filtering/search and bounded catalog queries, plus aggregation, file uploads and MIME/size checks, real-time Socket.IO rooms and events, error middleware, activity logs, trade state workflows, optional AI API integration, responsive layouts, unit tests, source control readiness, and API/README documentation. The browser UI exposes the main reader, club discussion, meetup, chat, trade lifecycle, and examiner review flows. Less frequent CRUD operations (such as editing/deleting older posts and managing a club shelf as host) remain available as documented API endpoints. Match exact course topic names to your instructor’s Web Dev III slides before submission; this map does not claim topics absent from the course materials.

## Verification

Run `npm test` for backend domain/model unit tests and `npm run build:frontend` for the production frontend build. Database-backed end-to-end flows require MongoDB to be running; seed the database with `npm run seed` before testing sign-in, clubs, chat, trades, or the examiner portal.

## Project structure

```text
escape-capstone/
├── frontend/       # React + Vite client
├── backend/        # Express API + Socket.IO + Mongoose models
└── README.md
```
