# Eventora - Full-Stack Event Management System

Eventora is a professional, full-stack, backend-focused Event Management System designed as a standalone portfolio project for a Backend Development Internship. It features secure role-based access control, pessimistic transactional capacity controls to prevent booking race conditions, event discovery filtering, organizer listings metrics, and a modern, vibrant warm light-themed visual interface.

---

## Technical Stack

- **Backend**: Node.js, Express.js
- **Database**: MySQL (relational constraints, indices, transaction locks)
- **Authentication**: JSON Web Tokens (JWT) & `bcryptjs`
- **Frontend**: HTML5, Vanilla CSS3 (custom responsive design system, custom inputs, category-based branding, alerts, toast notifications, loading states), Vanilla JavaScript (Modular SPA, custom event triggers, API request layers)
- **Configuration**: `dotenv`

---

## Directory Structure

```text
eventora/
├── backend/
│   ├── config/
│   │   └── db.js            # MySQL connection pool
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── eventController.js
│   │   ├── registrationController.js
│   │   └── userController.js
│   ├── middleware/
│   │   ├── auth.js          # Authentication & authorization checks
│   │   └── error.js         # Centralized error handler
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── eventRoutes.js
│   │   ├── registrationRoutes.js
│   │   └── userRoutes.js
│   ├── utils/
│   │   ├── jwt.js           # JWT signature generator
│   │   └── password.js      # Bcrypt compare & hashing utilities
│   ├── validators/
│   │   └── inputValidators.js
│   └── app.js               # Express application configuration
│   └── server.js            # Entry point (database test & server starter)
│
├── database/
│   ├── schema.sql           # Database schema tables & indexes
│   └── seed.sql             # Realistic seed data (passwords hashed)
│
├── frontend/
│   ├── css/
│   │   └── style.css        # Custom Eventora styling system
│   ├── js/
│   │   ├── api.js           # Frontend client fetch routing
│   │   ├── app.js           # SPA routing & notifications
│   │   ├── auth.js          # Authentication UI views
│   │   ├── dashboard.js     # Admin, Organizer, Attendee dashboard views
│   │   └── events.js        # Listings rendering and details modal
│   └── index.html           # SPA entry point
│
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## Core Features

1. **Role-Based Authorization**:
   - **Attendee (User)**: Browse approved events, search by keyword/location/date, filter by categories, register, view registrations ticket stub, cancel registrations.
   - **Organizer**: Create events (defaults to `Pending`), view own events stats, see participant lists, edit events (resets status to `Pending` for safety), delete events.
   - **Admin**: Approve or reject pending event submissions, manage all platform events, view all registered users directory, check platform statistics.
2. **Race-Condition Safe Capacity Controls**:
   - Uses a strict database transaction block starting with `SELECT ... FOR UPDATE` on the event row. This blocks concurrent registration insertions from overtaking capacity slots, returning a clean `"Event is full"` response without overbooking.
3. **Normalized Database Schema**:
   - Multi-table schema with primary keys, foreign keys cascading deletes, database indexes on filter columns (`status`, `date`, `location`, `category`), and a `UNIQUE(user_id, event_id)` registration constraint.

---

## Database Design & Schema

### `users`
Represents platform members: Attendees, Organizers, and Admins.
- `id` (INT PK, Auto-increment)
- `name` (VARCHAR)
- `email` (VARCHAR, Unique Index)
- `password` (VARCHAR)
- `role` (ENUM: 'Attendee', 'Organizer', 'Admin')
- `timestamps`

### `events`
Represents listings created by Organizers:
- `id` (INT PK, Auto-increment)
- `organizer_id` (INT FK referencing users, Cascades on delete)
- `title` (VARCHAR)
- `description` (TEXT)
- `date` (DATE)
- `time` (TIME)
- `location` (VARCHAR - city name)
- `venue` (VARCHAR - exact address)
- `capacity` (INT)
- `category` (ENUM)
- `image_url` (VARCHAR)
- `status` (ENUM: 'Pending', 'Approved', 'Rejected', 'Cancelled', 'Completed')
- `timestamps`

### `registrations`
Tracks ticket bookings.
- `id` (INT PK, Auto-increment)
- `user_id` (INT FK referencing users, Cascaded on delete)
- `event_id` (INT FK referencing events, Cascaded on delete)
- `registered_at` (TIMESTAMP)
- `UNIQUE KEY unique_user_event(user_id, event_id)`

---

## Installation & Setup

### 1. Prerequisites
- Node.js (v18+)
- MySQL Server (v8.0+)

### 2. Dependencies Installation
Navigate to the root directory and run:
```bash
npm install
```

### 3. Database Initial Setup
Start your MySQL terminal or database client and execute the SQL scripts in order:

```bash
# 1. Create schema
mysql -u root -p < database/schema.sql

# 2. Seed realistic data
mysql -u root -p < database/seed.sql
```

*Or open your database tool (e.g. phpMyAdmin, DBeaver, MySQL Workbench) and run the contents of `database/schema.sql` and `database/seed.sql` manually.*

### 4. Environment Variables Setup
Create a `.env` file in the root directory (based on `.env.example`):
```text
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=eventora
DB_PORT=3306
JWT_SECRET=super_secret_eventora_token_key_123!
JWT_EXPIRES_IN=7d
```

---

## Running the Application

### Development Mode (with hot-reload)
```bash
npm run dev
```

### Production Mode
```bash
npm start
```
Once started, open your browser and navigate to:
**`http://localhost:5000`**

---

## Seed Test Accounts

All accounts seeded in the database use the password **`password123`** (which has been hashed and verified via bcrypt).

| Role | Email Address | Password |
|---|---|---|
| **Admin** | `admin@eventora.com` | `password123` |
| **Organizer (Tech)** | `sarah@eventora.com` | `password123` |
| **Organizer (Arts)** | `marcus@eventora.com` | `password123` |
| **Attendee (Alice)** | `alice@gmail.com` | `password123` |
| **Attendee (Bob)** | `bob@gmail.com` | `password123` |
| **Attendee (Charlie)** | `charlie@gmail.com` | `password123` |
