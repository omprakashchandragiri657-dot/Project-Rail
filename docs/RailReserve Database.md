# RAILRESERVE – DATABASE TEAM DOCUMENT

## 1. Team Objective

Design, implement, validate and maintain the MongoDB database for RailReserve.

The database team is responsible for establishing consistent data structures, schema definitions, references, indexes, validation rules and data integrity mechanisms.

## 2. Technology Stack

- MongoDB
- Mongoose
- MongoDB Atlas or a local replica set (transactions do not work on a standalone server)
- MongoDB Compass

## 3. Required Collections

The initial database consists of ten primary collections.

### Collection 1: Users

Fields:
- _id
- name
- email
- password
- phone
- role
- isActive
- createdAt
- updatedAt

Requirements:
- Unique email index.
- Role validation.
- Required field validation.
- Password stored as a hash.

### Collection 2: Stations

Fields:
- _id
- stationCode
- stationName
- city
- state

Requirements:
- Unique stationCode.
- Required station information.

### Collection 3: Trains

Fields:
- _id
- trainNumber
- trainName
- stops (stationCode, stopOrder, arrivalTime, departureTime, dayOffset, distanceKm)
- coachCategories (name, seatCount, racLimit, reservationCharge, ratePerKm)
- isActive

Requirements:
- Unique trainNumber.
- Station references.
- Valid coach categories.

### Collection 4: Schedules

Fields:
- _id
- trainId
- journeyDate
- departureTime
- arrivalTime
- scheduleStatus
- chartPreparationAt

Requirements:
- Valid train reference.
- Journey date validation.
- Schedule status validation.

### Collection 5: Bookings

Fields:
- _id
- pnr
- userId
- trainId
- scheduleId
- journeyDate
- coachCategory
- fromStation
- toStation
- totalFare
- refundAmount
- cancelledAt
- bookingStatus
- bookingType
- createdAt

Requirements:
- Unique PNR.
- Valid user reference.
- Valid schedule reference.
- Booking status validation.
- Non-negative fare.

### Collection 6: Passengers

Fields:
- _id
- bookingId
- passengerName
- age
- gender
- reservationStatus (Confirmed, RAC, WL, Cancelled)
- queuePosition (RAC or WL only)

Requirements:
- Valid booking reference.
- Age validation.
- Valid reservation status.

### Collection 7: Seats

Fields:
- _id
- scheduleId
- coachCategory
- coachNumber
- seatNumber
- seatStatus (available for sale or blocked)

Requirements:
- Valid schedule reference.
- Unique seat inventory record per schedule, class, coach and seat.
- Valid seat status.

### Collection 8: WaitlistHistory

Fields:
- _id
- trainNumber
- journeyDate
- coachCategory
- waitlistCategory
- recordedPosition
- recordedAt
- observedOutcome
- dataSource (Simulated or Real)

Requirements:
- Store historical observations.
- Validate position and category.
- Support future prediction analysis.

### Collection 9: SeatAllocations

One record per seat per segment (travel between two consecutive stops).

Fields:
- _id
- scheduleId
- coachCategory
- coachNumber
- seatNumber
- segmentIndex
- passengerId

Requirements:
- Unique across scheduleId, coachCategory, coachNumber, seatNumber and segmentIndex.
- Records are removed when the passenger cancels.

### Collection 10: AuditLogs

Fields:
- _id
- adminId
- action
- recordId
- createdAt

## 4. Database Relationships

Logical relationships:

- Users → Bookings: One-to-Many.
- Trains → Schedules: One-to-Many.
- Stations → Trains: One-to-Many in source/destination roles.
- Schedules → Seats: One-to-Many.
- Bookings → Passengers: One-to-Many.
- Passengers → SeatAllocations: One-to-Many, one per segment travelled.
- Seats → SeatAllocations: One-to-Many across non-overlapping segments.
- Bookings → Waitlist records: One-to-Many when tracking multiple waitlist observations.

Use ObjectId references wherever appropriate.

## 5. Indexing Requirements

Implement appropriate indexes for:

- Users.email
- Stations.stationCode
- Trains.trainNumber
- Schedules.trainId + journeyDate
- Bookings.pnr
- Bookings.userId + createdAt
- Seats.scheduleId + coachCategory
- WaitlistHistory.trainNumber + journeyDate

For seats, create a unique compound index across:

scheduleId + coachCategory + coachNumber + seatNumber.

On SeatAllocations, add a unique compound index across:

scheduleId + coachCategory + coachNumber + seatNumber + segmentIndex.

This prevents two passengers holding the same seat on the same segment.

## 6. Data Integrity Rules

1. All references must point to valid documents.
2. A booking must reference a valid user and schedule.
3. A schedule must reference a valid train.
4. Duplicate seat inventory must be prevented.
5. Duplicate PNR values must be prevented.
6. Invalid coach categories must be rejected.
7. Invalid booking statuses must be rejected.
8. Cancelled bookings must not retain active seat allocations.
9. Seat availability must remain consistent with booking records.
10. Important records must not be deleted while active bookings depend on them.

MongoDB references do not automatically enforce foreign-key constraints. The backend must perform reference validation and coordinate related changes.

## 7. Sample Data Requirements

Prepare sample records for:

- Railway stations.
- Trains.
- Train schedules.
- Coach categories.
- Seat inventory.
- Customer accounts.
- Sample booking scenarios.
- Waitlist history.

Sample data should support testing of different cases:

1. Train with available seats.
2. Train with no confirmed seats.
3. Waitlisted booking.
4. Cancelled booking.
5. Multiple passengers.
6. Multiple coach categories.
7. Alternative train journeys.

Clearly label all sample railway information as simulated data.

## 8. Database Development Rules

1. Use consistent field names.
2. Use Mongoose schemas.
3. Define required fields and enums.
4. Define indexes.
5. Validate references.
6. Avoid unnecessary duplicate information.
7. Document schema changes.
8. Coordinate modifications with the backend team.
9. Never expose database credentials.
10. Maintain seed scripts separately from application models.

## 9. Expected Deliverables

- MongoDB database design.
- Mongoose schema definitions.
- Index definitions.
- Collection documentation.
- Relationship documentation.
- Sample seed data.
- Database validation rules.
- Database setup instructions.
- Data integrity test cases.

## 10. Integration Requirements

The database team must provide approved schema definitions to the backend team.

The backend team will use these schemas through Mongoose models.

The frontend team must never directly access MongoDB.

Schema modifications must be communicated to both frontend and backend teams if they affect API responses or data contracts.

---

# AI CODING ASSISTANT – PROJECT CONTEXT

You are working as a senior MongoDB and Mongoose database developer on RailReserve.

Your responsibility is exclusively database design and implementation.

Technology:
- MongoDB
- Mongoose
- MongoDB Compass

You must:

1. Follow the approved database design.
2. Create maintainable Mongoose schemas.
3. Implement validation and indexes.
4. Maintain consistent references.
5. Design suitable sample data.
6. Prevent duplicate seat inventory records.
7. Support reliable booking operations.
8. Document schema fields and relationships.
9. Coordinate schema modifications with the backend team.
10. Test database constraints.

IMPORTANT:
Do not independently change the project's business rules.

Do not implement Express controllers or React components.

The backend team is responsible for accessing the database through Mongoose.

Never assume MongoDB references automatically enforce relational foreign keys.

Develop and test each schema incrementally. Communicate any necessary schema changes before applying them to the shared project.