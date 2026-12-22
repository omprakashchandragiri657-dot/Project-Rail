# RAILRESERVE – BACKEND TEAM DOCUMENT

## 1. Team Objective

Develop the server-side application responsible for authentication, business logic, REST APIs, reservation processing, seat allocation, and communication with MongoDB.

The backend is the central processing layer of RailReserve.

## 2. Technology Stack

- Node.js
- Express.js
- JavaScript
- MongoDB
- Mongoose
- JWT
- bcrypt
- dotenv
- Express middleware

## 3. Modules to Develop

### Module 1: Authentication and Authorization
- Customer registration.
- User login.
- Password hashing.
- JWT generation and verification.
- Role-based authorization.
- Protected routes.
- Admin account provisioning.

### Module 2: Train Management
- Retrieve train records.
- Search trains between any two stops on a route, including intermediate stations.
- Retrieve train details.
- Add trains.
- Update train information.
- Remove eligible train records.

### Module 3: Station Management
- Retrieve station records.
- Search stations.
- Manage station master records.

### Module 4: Schedule Management
- Create schedules.
- Retrieve schedules.
- Update schedules.
- Cancel eligible schedules, refunding all their bookings in full.
- Validate journey dates.

### Module 5: Booking Management
- Create bookings.
- Generate unique PNR.
- Calculate fares on the server: reservation charge + (rate per km × distance), per passenger.
- Close booking at chart preparation (default 8 hours before the train leaves its origin).
- Store passenger information.
- Retrieve booking history.
- Retrieve booking details.

### Module 6: Seat Allocation
- Check seat availability on every segment between boarding and destination.
- Allocate available seats, reusing a seat on segments that do not overlap.
- Prevent duplicate seat allocation.
- Support coach categories.
- Release seats after cancellation.
- Maintain booking consistency.

Use appropriate MongoDB transactions and unique constraints, and retry on write conflicts. Customers must not change seat records directly.

### Module 7: Waitlist Management
- Record passengers as RAC while the RAC limit has room, then as waitlisted (WL).
- Maintain status and queue position for each passenger.
- Promote RAC, then WL passengers automatically when seats are freed before chart preparation.
- Skip a passenger whose full journey has no free seat, keeping their place.
- Retrieve waitlist information.
- Maintain booking status.

### Module 8: Cancellation Management
- Validate cancellation requests.
- Verify booking ownership.
- Update booking status.
- Release allocated seats.
- Calculate simulated refund amounts.
- Maintain cancellation records.
- Run cancellation and the resulting promotions in one transaction.

Refund rules (project assumptions, not official railway rules):

- Confirmed, 48 hours or more before departure: 75%.
- Confirmed, 12 up to 48 hours before: 50%.
- Confirmed, less than 12 hours before: no refund.
- RAC or waitlisted: full fare less ₹60 per passenger. Unconfirmed WL passengers are cancelled at chart preparation.
- Schedule cancelled by admin: full refund.

### Module 9: Intelligent Journey Services
- Retrieve historical waitlist records.
- Provide a prediction-service interface.
- Identify alternative trains.
- Compare journey options.

The machine-learning implementation is deferred. Until then, estimate confirmation as the share of similar past records (same train, coach category, position range and days before journey) that were confirmed. Return the counts. With fewer than 20 records, return "Not enough data". Flag simulated history. Do not invent confirmation probabilities.

### Module 10: Admin Services
- Dashboard statistics.
- User listing.
- Booking monitoring.
- Train and schedule management.
- Record the admin, time, action and record for every change affecting bookings.

## 4. Suggested Backend Folder Structure

backend/
  config/
  models/
  controllers/
  routes/
  middleware/
  services/
  validators/
  utils/
  app.js
  server.js

## 5. Backend API Standards

Base URL:

http://localhost:5000/api/v1

API groups:

- /auth
- /users
- /stations
- /trains
- /schedules
- /bookings
- /passengers
- /seats
- /waitlist
- /recommendations
- /admin

Use JSON request and response formats.

Standard success response:

{
  "success": true,
  "message": "Operation successful",
  "data": {}
}

Standard error response:

{
  "success": false,
  "message": "Request failed"
}

## 6. Backend Development Rules

1. Use controllers for HTTP request handling.
2. Use services for business logic.
3. Use routes for endpoint definitions.
4. Use middleware for authentication and authorization.
5. Use validators for incoming requests.
6. Never store plaintext passwords.
7. Never expose password hashes.
8. Never trust frontend fare calculations.
9. Protect administrative endpoints.
10. Handle errors centrally.
11. Use transactions for operations requiring atomicity.
12. Follow the agreed database schemas.
13. Never create duplicate or conflicting models independently.

## 7. Expected Deliverables

- Express server.
- MongoDB connection integration.
- Authentication APIs.
- Train and station APIs.
- Schedule APIs.
- Booking APIs.
- Passenger APIs.
- Seat allocation functionality.
- Waitlist functionality.
- Cancellation functionality.
- Admin APIs.
- API testing collection.
- Error handling and validation.

## 8. Integration Requirements

The backend must follow the database team's approved schemas.

The backend must provide API contracts to the frontend team before implementation.

Each endpoint in the contract must state its method, request, response, access role, error codes and pagination where needed.

Any modification to an agreed endpoint or database schema must be communicated to the other teams.

The backend must run locally using an environment-configured port.

Example environment variables:

PORT=5000
MONGODB_URI=your_database_connection_string
JWT_SECRET=your_secret
JWT_EXPIRES_IN=1d

Never commit .env files or secrets to GitHub.

---

# AI CODING ASSISTANT – PROJECT CONTEXT

You are working as a senior Node.js and Express.js backend developer on RailReserve.

Your responsibility is exclusively the backend.

Technology:
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT
- bcrypt

You must:

1. Inspect the existing backend before modifying it.
2. Follow the approved modular monolith architecture.
3. Follow the database team's schemas.
4. Follow the API specifications.
5. Separate controllers, services, routes and middleware.
6. Implement proper authentication and authorization.
7. Protect booking and seat allocation operations.
8. Validate every incoming request.
9. Handle errors consistently.
10. Write testable and maintainable code.

IMPORTANT:
Do not independently change database schemas or frontend API contracts.

The frontend must communicate with your application through documented REST APIs.

The database must be accessed through approved Mongoose models.

Develop assigned modules incrementally and test them before integration.

Never claim that an API is complete unless it has been implemented and tested.