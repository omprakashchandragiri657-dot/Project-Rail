# RailReserve

RailReserve is a MERN Full-Stack Train Ticket Booking and Management Portal that enables customers to search trains, book seats, manage reservations, and handle cancellations, while administrators manage trains, schedules, stations, users, and bookings.

## Project Structure

```
rail/
├── docs/
│   ├── RailReserve Backend.md
│   ├── RailReserve Database.md
│   ├── RailReserve Frontend.md
│   └── RailReserve SRS v1.1.md
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── validators/
│   ├── utils/
│   ├── app.js
│   ├── server.js
│   ├── package.json
│   ├── .env.example
│   └── .gitignore
├── frontend/
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── package.json
│   ├── .env.example
│   └── .gitignore
│   └── src/
│       ├── assets/
│       ├── components/
│       ├── context/
│       ├── hooks/
│       ├── layouts/
│       ├── pages/
│       │   ├── auth/
│       │   ├── admin/
│       │   └── customer/
│       ├── routes/
│       ├── services/
│       ├── utils/
│       ├── App.jsx
│       └── main.jsx
└── README.md
```

## Documentation

| Document | Description |
|----------|-------------|
| [SRS](docs/RailReserve%20SRS%20v1.1.md) | Software Requirements Specification v1.1 — functional and non-functional requirements, database schema, acceptance criteria |
| [Backend](docs/RailReserve%20Backend.md) | Node.js + Express.js server-side APIs, authentication, booking, seat allocation, waitlist, cancellation, and admin services |
| [Database](docs/RailReserve%20Database.md) | MongoDB + Mongoose schemas, collections, indexes, relationships, and data integrity rules |
| [Frontend](docs/RailReserve%20Frontend.md) | React.js + Vite + Tailwind CSS customer and admin user interfaces |

## Technology Stack

### Backend
- Node.js, Express.js, JavaScript
- MongoDB, Mongoose
- JWT, bcrypt, dotenv

### Database
- MongoDB (Atlas or local replica set)
- Mongoose, MongoDB Compass

### Frontend
- React.js, Vite, JavaScript
- React Router DOM, Axios, React Context API, Tailwind CSS

## Getting Started

### Prerequisites
- Node.js >= 18
- MongoDB Atlas account or local MongoDB replica set

### Backend Setup
```bash
cd backend
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secret
npm install
npm run dev
```

### Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

> **Note:** Never commit `.env` files or secrets to GitHub.

## Contributing

Each team (Backend, Database, Frontend) maintains its own documentation under `docs/`. Coordinate API contracts and schema changes across teams before implementation.

## License

This project is for educational/training purposes.