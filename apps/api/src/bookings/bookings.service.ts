import { Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TripType, TripStatus, BookingStatus } from '@prisma/client';

@Injectable()
export class BookingsService {
  constructor(private prisma: PrismaService) {}

  async createBooking(
    supabaseId: string, 
    pickupLocation: string, 
    dropoffLocation: string, 
    rideType: 'INSTANT' | 'CARPOOL'
  ) {
    try {
      const passenger = await this.prisma.user.findUnique({
        where: { supabaseId }
      });

      if (!passenger) {
        throw new NotFoundException('Passenger not found');
      }

      // 1. Find or create a mock driver for the demo
      let mockDriver = await this.prisma.user.findUnique({
        where: { email: 'mock_driver@shride.app' }
      });

      if (!mockDriver) {
        mockDriver = await this.prisma.user.create({
          data: {
            supabaseId: 'mock_driver_supabase_id_' + Date.now(),
            email: 'mock_driver@shride.app',
            fullName: 'Michael (Mock Driver)',
            phoneNumber: '+2348000000000',
            city: 'Lagos',
            isDriverVerified: true,
            activeMode: 'DRIVER',
            driverStatus: 'VERIFIED',
          }
        });
      }

      // 2. Ensure mock driver has a vehicle
      let mockVehicle = await this.prisma.vehicle.findFirst({
        where: { driverId: mockDriver.id }
      });

      if (!mockVehicle) {
        mockVehicle = await this.prisma.vehicle.create({
          data: {
            driverId: mockDriver.id,
            make: 'Toyota',
            model: 'Camry',
            year: 2021,
            plateNumber: 'KJA-123XD',
            color: 'Silver',
            capacity: 4,
            isVerified: true
          }
        });
      }

      // 3. Create a Trip
      const price = rideType === 'INSTANT' ? 4500 : 1200;
      
      const trip = await this.prisma.trip.create({
        data: {
          driverId: mockDriver.id,
          vehicleId: mockVehicle.id,
          tripType: rideType === 'INSTANT' ? TripType.INSTANT_RIDE : TripType.CARPOOL,
          origin: pickupLocation,
          destination: dropoffLocation,
          departureTime: new Date(Date.now() + 5 * 60000), // 5 mins from now
          availableSeats: rideType === 'INSTANT' ? 4 : 3,
          pricePerSeat: price,
          totalFare: rideType === 'INSTANT' ? price : null,
          status: TripStatus.ACTIVE // Auto-started for demo
        }
      });

      // 4. Create the Booking
      const booking = await this.prisma.booking.create({
        data: {
          tripId: trip.id,
          passengerId: passenger.id,
          seatsBooked: 1,
          fareAmount: price,
          status: BookingStatus.ACTIVE, // Auto-accepted and active for demo
          pickupLocation: pickupLocation,
          dropoffLocation: dropoffLocation,
        },
        include: {
          trip: {
            include: {
              driver: true,
              vehicle: true,
            }
          }
        }
      });

      return booking;
    } catch (error) {
      console.error('Error creating booking:', error);
      throw new InternalServerErrorException('Failed to create booking');
    }
  }

  async getMyActiveRides(supabaseId: string) {
    const passenger = await this.prisma.user.findUnique({
      where: { supabaseId }
    });

    if (!passenger) {
      return [];
    }

    return this.prisma.booking.findMany({
      where: {
        passengerId: passenger.id,
        status: {
          in: ['PENDING', 'ACCEPTED', 'ACTIVE']
        }
      },
      include: {
        trip: {
          include: {
            driver: true,
            vehicle: true,
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });
  }
}
