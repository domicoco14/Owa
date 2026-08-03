import { Controller, Post, Body, Req, UseGuards, Get } from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { SupabaseGuard } from '../auth/supabase.guard';

@UseGuards(SupabaseGuard)
@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post('book')
  async bookRide(
    @Req() req, 
    @Body() body: { pickup: string, dropoff: string, rideType: 'INSTANT' | 'CARPOOL' }
  ) {
    return this.bookingsService.createBooking(
      req.user.supabaseId,
      body.pickup,
      body.dropoff,
      body.rideType
    );
  }

  @Get('active')
  async getActiveRides(@Req() req) {
    return this.bookingsService.getMyActiveRides(req.user.supabaseId);
  }
}
