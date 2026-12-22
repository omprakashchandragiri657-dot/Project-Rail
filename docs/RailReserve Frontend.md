# RAILRESERVE – FRONTEND TEAM DOCUMENT

## 1. Team Objective

Develop the complete user interface of RailReserve, an intelligent train reservation and journey-planning portal.

The frontend team is responsible for creating responsive, accessible and user-friendly interfaces for customers and administrators.

## 2. Technology Stack

- React.js
- Vite
- JavaScript
- React Router DOM
- Axios
- React Context API
- Tailwind CSS

## 3. Modules to Develop

### Module 1: Authentication

- Customer registration.
- Customer login.
- Admin login interface.
- Form validation.
- Protected frontend routes.
- Logout functionality.

### Module 2: Customer Dashboard

- Customer welcome dashboard.
- Navigation sidebar/navbar.
- Profile information.
- Booking summary.
- Quick train search.

### Module 3: Train Search

- Boarding station selection, including intermediate stops.
- Destination station selection (a later stop on the same route).
- Journey date selection.
- Search filters.
- Search results.
- Train details.

### Module 4: Booking Interface

- Train selection.
- Coach category selection.
- Passenger details form.
- Fare summary.
- Booking confirmation screen.
- Display the PNR on confirmation.
- Show when booking has closed for a train (chart preparation).

### Module 5: Seat Availability

- Display available seats.
- Display booked seats.
- Coach-wise seat information.
- Display allocated seat details.

The backend is responsible for actual seat allocation. The frontend must never independently reserve seats.

### Module 6: Booking Management

- Booking history.
- PNR search.
- Booking details.
- Reservation status.
- Cancellation request interface.
- Show the expected refund before the user confirms cancellation.

### Module 7: Intelligent Journey Planning

- Waitlist status display.
- Show each passenger’s status (Confirmed, RAC, WL or Cancelled) and queue position.
- Reflect automatic RAC and waitlist promotions.
- Estimated confirmation probability with its supporting counts, for example "12 of 20 similar cases confirmed".
- Alternative train recommendations.
- Train comparison.
- Availability insights.

Estimates come from the backend. Show "Not enough data" when fewer than 20 similar records exist, and label estimates based on simulated history as simulated. Until the service is ready, show an unavailable or coming-soon state. Never fabricate prediction values.

### Module 8: Admin Dashboard

- Statistics cards.
- User management interface.
- Train management interface.
- Schedule management interface.
- Station management interface.
- Schedule cancellation, with a warning that all its bookings will be refunded.
- Booking monitoring.

## 4. Suggested Folder Structure

```
frontend/
  src/
    assets/
    components/
    pages/
      auth/
      customer/
      admin/
    layouts/
    services/
    context/
    hooks/
    routes/
    utils/
    App.jsx
    main.jsx
```

## 5. Frontend Development Rules

1.  Use reusable React components.
2.  Maintain consistent styling.
3.  Use Axios for backend communication.
4.  Keep API calls inside the services layer.
5.  Use React Router for navigation.
6.  Implement loading, success and error states.
7.  Validate forms before submitting.
8.  Never hardcode authentication tokens.
9.  Never trust frontend-provided fare or seat allocation.
10. Do not directly connect to MongoDB.

## 6. Expected Deliverables

- Complete React application.
- Customer interface.
- Admin interface.
- Responsive layouts.
- Authentication screens.
- Train search interface.
- Booking interface.
- Booking history.
- Waitlist and alternative train interfaces.
- API integration.
- Frontend testing.

## 7. Integration Requirements

The frontend must follow the API specifications provided by the backend team.

Base API URL during development:

<http://localhost:5000/api/v1>

Use environment variables for the API base URL.

Example:

```
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

Do not independently invent endpoint names or response structures.

# AI CODING ASSISTANT – PROJECT CONTEXT

You are working as a senior React frontend developer on RailReserve.

RailReserve is a MERN Full-Stack Train Ticket Booking and Management Portal.

Your responsibility is exclusively the frontend.

Technology:

- React.js
- Vite
- JavaScript
- React Router
- Axios
- Tailwind CSS

You must:

1.  Understand the existing project structure before modifying files.
2.  Follow the frontend team document.
3.  Build reusable components.
4.  Maintain consistent naming conventions.
5.  Use the agreed REST API contracts.
6.  Avoid modifying backend or database files.
7.  Never generate fake backend functionality when an API is expected.
8.  Use clearly identified mock data only when backend APIs are not ready.
9.  Maintain responsive layouts.
10. Explain significant implementation decisions.

IMPORTANT:  
Do not create the entire application in one step. Develop one assigned module at a time, test it, and integrate it with the shared project.

Ask for clarification when an API contract or design requirement is missing. Do not invent project requirements.
