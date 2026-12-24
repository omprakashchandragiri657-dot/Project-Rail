jest.mock('../createBooking', () => ({
  createBooking: jest.fn(),
  ApiError: class ApiError extends Error {
    constructor(status, message) {
      super(message);
      this.status = status;
    }
  }
}));

const Schedule = require('../models/Schedule');
const Train = require('../models/Train');
const { createBooking } = require('../createBooking');
const { createBookingService } = require('../services/bookingService');

describe('Booking Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Schedule.findById = jest.fn();
    Train.findById = jest.fn();
  });

  it('invokes destructured createBooking with computed fare per SRS FR-06', async () => {
    Schedule.findById.mockReturnValue({
      lean: jest.fn().mockResolvedValue({
        _id: 'sched-1',
        trainId: 'train-1'
      })
    });
    Train.findById.mockReturnValue({
      lean: jest.fn().mockResolvedValue({
        _id: 'train-1',
        coachCategories: [
          { name: 'SL', reservationCharge: 20, ratePerKm: 0.5 }
        ],
        stops: [
          { stationCode: 'A', stopOrder: 1, distanceKm: 0 },
          { stationCode: 'B', stopOrder: 2, distanceKm: 100 }
        ]
      })
    });
    createBooking.mockImplementation(async ({ computeFare }) => ({
      booking: { pnr: '1234567890', totalFare: computeFare() },
      passengers: [],
      replayed: false
    }));

    const result = await createBookingService({
      userId: 'user-1',
      idempotencyKey: 'key-1',
      request: {
        scheduleId: 'sched-1',
        fromStation: 'A',
        toStation: 'B',
        coachCategory: 'SL',
        passengers: [
          { passengerName: 'Asha', age: 30, gender: 'F' },
          { passengerName: 'Ravi', age: 32, gender: 'M' }
        ]
      }
    });

    expect(createBooking).toHaveBeenCalledTimes(1);
    // (20 + 0.5 * 100) * 2 = 140
    expect(result.booking.totalFare).toBe(140);
  });
});
