# RAILRESERVE

## Software Requirements Specification (SRS)

**Project:** RailReserve – Intelligent Train Reservation & Journey Planning Portal  
**Document Version:** 1.1  
**Development Methodology:** Agile  
**Technology:** MERN Stack

## 1. Introduction

### 1.1 Purpose

The purpose of this Software Requirements Specification is to define the functional and non-functional requirements of RailReserve.

This document describes the expected system behaviour, user interactions, technical requirements, database expectations, interfaces, constraints, and major application modules.

It serves as a reference for developers, testers, project coordinators, and other stakeholders.

### 1.2 Product Scope

RailReserve is a web-based train reservation and journey-planning system that enables passengers to search trains, evaluate journey options, manage simulated reservations, and receive waitlist confirmation estimates.

The application also provides administrative functionality for managing train information, schedules, users, and booking records.

### 1.3 Intended Audience

- Project developers.
- Frontend development team.
- Backend development team.
- Database developers.
- Software testers.
- Project coordinator.
- Academic evaluators.

### 1.4 Definitions

| **Term**          | **Description**                                        |
|-------------------|--------------------------------------------------------|
| MERN              | MongoDB, Express.js, React.js, Node.js                 |
| PNR               | Passenger Name Record                                  |
| JWT               | JSON Web Token                                         |
| API               | Application Programming Interface                      |
| SRS               | Software Requirements Specification                    |
| WL                | Waiting List                                           |
| RAC               | Reservation Against Cancellation                       |
| CRUD              | Create, Read, Update, Delete                           |
| Admin             | Administrator                                          |
| ML                | Machine Learning                                       |
| Segment           | Travel between two consecutive stops on a train route  |
| Chart preparation | Cut-off after which booking closes and promotion stops |

## 2. Overall Description

### 2.1 Product Perspective

RailReserve will operate as a client-server web application.

The React frontend communicates with the Express backend through REST APIs. The backend processes requests, applies business logic, and interacts with MongoDB through Mongoose.

The architecture consists of:

1.  Presentation Layer – React.js.
2.  Application Layer – Node.js and Express.js.
3.  Data Layer – MongoDB.
4.  Authentication Layer – JWT and bcrypt.
5.  Intelligent Analysis Layer – Waitlist estimation and alternative train recommendation.

### 2.2 User Classes

#### Customer

Customers can:

- Register and log in.
- Search trains.
- View train schedules.
- Book tickets.
- View reservation details.
- Check booking history.
- Cancel simulated reservations.
- Access waitlist estimation.
- Compare alternative trains.

#### Administrator

Administrators can:

- Log in securely.
- Access the administration dashboard.
- Manage trains.
- Manage schedules.
- View registered users.
- Monitor bookings.
- Access system statistics.

### 2.3 Operating Environment

- Operating System: Windows, Linux, or macOS.
- Frontend Browser: Chrome, Firefox, Edge, or equivalent.
- Frontend Runtime: React.js with Vite.
- Backend Runtime: Node.js.
- Database: MongoDB.
- Communication: HTTP/HTTPS.
- API Format: JSON.

### 2.4 Design Constraints

- The application must use the MERN technology stack.
- The backend must expose RESTful APIs.
- The database must use MongoDB.
- Authentication must use secure password hashing and JWT.
- Customers must not access administrative operations.
- Reservation operations must maintain seat availability consistency.
- External railway information must come from authorized data sources.

## 3. Functional Requirements

### FR-01: User Registration

The system shall allow customers to create accounts using required personal and login information.

The system shall validate registration fields and prevent duplicate accounts using the configured unique identifier.

### FR-02: User Authentication

The system shall authenticate registered customers and administrators.

Passwords shall be stored using bcrypt hashing.

JWT shall be used to manage authenticated sessions.

### FR-03: Role-Based Authorization

The system shall distinguish between customer and administrator roles.

Customers shall not access administrative operations.

Administrative APIs shall require appropriate authorization.

### FR-04: Train Search

The system shall allow customers to search trains using:

- Boarding station (origin or any intermediate stop).
- Destination station (any later stop on the same route).
- Journey date, meaning the date of departure from the boarding station.

The system shall display relevant train information, including train number, train name, departure time, arrival time, and available coach categories.

### FR-05: Train Details

The system shall display detailed train information, including:

- Train number and name.
- Source and destination.
- Departure and arrival information.
- Intermediate stations where available.
- Journey duration.
- Coach categories.
- Fare for each coach category between the selected stations.

### FR-06: Ticket Booking

The system shall allow authenticated customers to select a train and enter passenger information.

The booking process shall include:

1.  Train selection.
2.  Journey date selection.
3.  Coach category selection.
4.  Passenger information entry.
5.  Seat availability verification.
6.  Fare calculation.
7.  Booking confirmation.
8.  Booking reference generation.

Fare per passenger = reservation charge of the coach category + (rate per km × distance between the selected stations). Rates are sample values set by the administrator, not official railway fares.

Booking closes at chart preparation, by default 8 hours before the train leaves its origin.

### FR-07: Seat Allocation

The system shall allocate seats according to the selected coach category and the segments between the boarding and destination stations.

A seat shall be allocated only if it is free on every requested segment. The same seat may be sold again for segments that do not overlap. A unique database index on schedule, coach category, seat number and segment shall prevent duplicate allocation.

Seat allocation, passenger records and the booking shall be written in one MongoDB transaction (this requires a replica set, such as MongoDB Atlas). If any step fails, none shall be saved. A transaction that hits a write conflict shall be retried.

### FR-08: Waitlist Management

When no seat is free on all requested segments, the system shall record the passenger as RAC while the configured RAC limit for that schedule and coach category has room, and as waitlisted (WL) after that. Version 1 has one general waitlist. A RAC passenger holds a queue position but no seat number; shared berths are not modelled.

The system shall maintain:

- Status (Confirmed, RAC, WL or Cancelled) for each passenger.
- RAC or WL queue position, in order of booking.
- Overall booking status.
- Journey information, including boarding and destination stations.

### FR-09: Waitlist Confirmation Estimation

For each waitlisted passenger, the system shall estimate the probability of confirmation as the share of similar past records that were confirmed. A machine learning model is an optional later improvement.

Records are similar when they match on:

- Train number.
- Coach category.
- Waitlist position range.
- Number of days remaining before the journey.

The system shall show the counts behind each estimate (for example, "12 of 20 similar cases confirmed") and state that it is a prediction, not a guarantee. With fewer than 20 similar records, it shall show "Not enough data" instead of a probability. Simulated history shall be labelled as simulated wherever its estimates appear.

### FR-10: Alternative Train Recommendation

The system shall identify alternative trains for a requested journey.

Recommendations shall consider:

- Source and destination.
- Journey date.
- Departure and arrival times.
- Coach category.
- Seat availability.
- Estimated waitlist confirmation probability, where sufficient data exists.

### FR-11: Booking History

Customers shall be able to view their previous and current bookings.

The system shall display:

- Booking reference.
- Train details.
- Journey date.
- Passenger details.
- Coach category.
- Seat information.
- Fare.
- Booking status.

### FR-12: Ticket Cancellation

Customers shall be allowed to request cancellation of eligible simulated bookings.

The system shall:

- Validate booking ownership.
- Update the booking status.
- Release allocated seats on the segments that were booked.
- Record cancellation information.
- Calculate the simulated refund using the rules below.

Cancellation is allowed until the scheduled departure from the boarding station. These refund values are project assumptions, not official railway rules:

- Confirmed, 48 hours or more before departure: 75% of the fare.
- Confirmed, from 12 up to 48 hours before departure: 50% of the fare.
- Confirmed, less than 12 hours before departure: no refund.
- RAC or waitlisted: full fare less a ₹60 fee per passenger.
- Still waitlisted at chart preparation: cancelled automatically, with the same refund as above.
- Train cancelled by the administrator: full refund.

### FR-13: Admin Dashboard

The system shall provide an administrative dashboard displaying:

- Total registered users.
- Total trains.
- Total bookings.
- Confirmed bookings.
- Cancelled bookings.
- Waitlisted bookings.

### FR-14: Train Administration

Administrators shall be able to:

- Add train records.
- Update train records.
- Remove eligible train records.
- Manage train schedules.
- Configure coach categories and seat capacity.

A train or schedule with active bookings shall not be removed. The administrator may cancel a schedule, which cancels its bookings with a full refund.

### FR-15: User Management

Administrators shall be able to view registered user records and monitor account information.

### FR-16: Booking Monitoring

Administrators shall be able to view and monitor reservation records.

Every administrative change that affects bookings shall be recorded with the administrator, time, action and affected record.

### FR-17: Waitlist and RAC Promotion

When a cancellation or capacity increase frees seats before chart preparation, the system shall automatically:

- Offer freed seats to RAC passengers in queue order, then to waitlisted passengers in queue order.
- Skip a passenger whose full journey still has no free seat, keeping that passenger’s place in the queue.
- Move waitlisted passengers into any free RAC places, then renumber both queues.
- Promote passengers individually, so one booking may hold different statuses.

Cancellation and the resulting promotions shall run in one transaction.

## 4. Non-Functional Requirements

### NFR-01: Performance

With up to 50 concurrent users, 95% of search requests should complete within 2 seconds and 95% of booking and cancellation requests within 3 seconds.

### NFR-02: Security

- Passwords must be hashed.
- JWT secrets must be stored securely.
- API routes must enforce authorization.
- Inputs must be validated.
- Sensitive information must not be exposed in API responses.
- Database credentials must be protected using environment variables.

### NFR-03: Reliability

The application shall maintain consistent booking and seat allocation records.

Failed reservation operations shall not leave partially allocated seats.

### NFR-04: Scalability

The application architecture should support future expansion in users, trains, schedules, and reservation records.

### NFR-05: Usability

The application should provide a simple and understandable interface.

Customers and administrators shall have separate dashboards.

### NFR-06: Maintainability

The application shall follow a modular architecture with reusable components and organized backend responsibilities.

### NFR-07: Compatibility

The frontend should support modern desktop and mobile browsers.

### NFR-08: Data Integrity

Database validation and appropriate indexes shall be implemented to maintain consistent records.

## 5. External Interface Requirements

### 5.1 User Interface

The system shall provide:

- Registration page.
- Login page.
- Customer dashboard.
- Train search interface.
- Train details page.
- Passenger information form.
- Booking confirmation page.
- Booking history.
- Waitlist estimation interface.
- Alternative train comparison interface.
- Administrator dashboard.
- Train management interface.

### 5.2 Software Interfaces

| **Interface**    | **Purpose**                                |
|------------------|--------------------------------------------|
| React frontend   | User interaction                           |
| Express REST API | Backend communication                      |
| MongoDB          | Persistent data storage                    |
| Mongoose         | Database modelling                         |
| JWT              | Authentication                             |
| Railway data API | Authorized train information, if available |
| ML service       | Waitlist estimation, if implemented        |

### 5.3 Communication Interfaces

The frontend and backend shall communicate using HTTP/HTTPS.

Data shall be exchanged using JSON.

## 6. Database Requirements

The initial MongoDB collections shall include:

### Users

- \_id
- name
- email
- password
- phone
- role
- createdAt

### Trains

- \_id
- trainNumber
- trainName
- stops: stationCode, stopOrder, arrivalTime, departureTime, dayOffset, distanceKm
- coachCategories: name, seatCount, racLimit, reservationCharge, ratePerKm

### Schedules

- \_id
- trainId
- journeyDate (date of departure from the origin)
- scheduleStatus
- chartPreparationAt

### Bookings

- \_id
- bookingReference
- userId
- scheduleId
- fromStation
- toStation
- coachCategory
- totalFare
- refundAmount
- cancelledAt
- bookingStatus
- createdAt

### Passengers

- \_id
- bookingId
- passengerName
- age
- gender
- status (Confirmed, RAC, WL, Cancelled)
- queuePosition (RAC or WL only)

### SeatAllocations (one record per seat per segment)

- \_id
- scheduleId
- coachCategory
- seatNumber
- segmentIndex
- passengerId

### WaitlistHistory

- \_id
- trainNumber
- journeyDate
- coachCategory
- recordedWaitlistPosition
- daysBeforeJourney
- observedOutcome (Confirmed, RAC or Not confirmed)
- dataSource (Simulated or Real)

### AuditLogs

- \_id
- adminId
- action
- recordId
- createdAt

## 7. Business Rules

1.  Only authenticated customers may create bookings.
2.  Customers may view and cancel only their own reservations.
3.  Only administrators may modify train records.
4.  A seat cannot be assigned to two active passengers on overlapping segments of the same schedule.
5.  A booking must reference a valid train schedule.
6.  Booking status must be maintained consistently.
7.  Cancellation must release the allocated seat and trigger RAC and waitlist promotion.
8.  Waitlist estimates must not be presented as guaranteed outcomes.
9.  Recommendations must use available and relevant journey data.
10. Administrative operations must be protected by role-based authorization.

## 8. System Limitations

- Waitlist prediction depends on the availability and quality of historical data.
- External API availability may affect train information updates.
- The initial reservation system will be a simulated environment.
- Real IRCTC ticket issuance is outside the initial scope.
- Prediction accuracy cannot be guaranteed.
- The application will not have access to private railway reservation algorithms.

## 9. Acceptance Criteria

The project shall be considered functionally acceptable when:

1.  Customers can register and log in.
2.  Administrators can access protected administrative functionality.
3.  Customers can search available trains.
4.  Train details and schedules are displayed correctly.
5.  Customers can submit booking requests.
6.  Seat allocation prevents duplicate assignments.
7.  Waitlisted bookings can be recorded.
8.  The estimation module shows its supporting counts, or "Not enough data" below 20 similar records.
9.  Alternative trains can be identified and compared.
10. Customers can view and cancel eligible bookings.
11. Administrators can manage trains and monitor reservations.
12. The frontend and backend communicate successfully.
13. Core functionality passes integration and security tests.
14. When two requests compete for the last seat, exactly one is confirmed.
15. Cancelling a confirmed ticket promotes the next eligible passenger.
16. A seat sold from A to B can also be sold from B to C on the same schedule.
17. Refunds match the rules in FR-12.

## 10. Future Enhancements

- Official railway data integrations.
- Improved machine learning prediction models.
- Real payment gateway integration.
- Email and SMS notifications.
- Advanced journey recommendations.
- Live train tracking.
- Mobile application.
- Multilingual interface.
- Accessibility enhancements.

## 11. Conclusion

RailReserve aims to provide an organized train reservation and intelligent journey-planning experience.

By combining reservation management, waitlist estimation, and alternative train recommendations, the application seeks to help passengers make informed travel decisions while demonstrating practical MERN full-stack development and software engineering principles.
