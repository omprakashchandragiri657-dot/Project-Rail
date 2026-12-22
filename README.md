# RailReserve

RailReserve is a MERN Full-Stack Train Ticket Booking and Management Portal that enables customers to search trains, book seats, manage reservations, and handle cancellations, while administrators manage trains, schedules, stations, users, and bookings.

## Project Structure

```
rail/
├── docs/
│   ├── RailReserve Backend.md
│   ├── RailReserve Database.md
│   └── RailReserve Frontend.md
└── README.md
```

## Documentation

| Document | Description |
|----------|-------------|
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

See the individual team documents in the `docs/` folder for setup instructions, environment variables, API contracts, and development rules.

> **Note:** Never commit `.env` files or secrets to GitHub.

## Contributing

Each team (Backend, Database, Frontend) maintains its own documentation under `docs/`. Coordinate API contracts and schema changes across teams before implementation.

## License

This project is for educational/training purposes.