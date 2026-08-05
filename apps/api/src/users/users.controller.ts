import { Controller, Post, Get, Patch, Body, UseGuards, Req, BadRequestException, Param } from '@nestjs/common';
import { UsersService } from './users.service';
import { SupabaseGuard } from '../auth/supabase.guard';
import { ActiveMode } from '@prisma/client';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // Sync is called after frontend signup. We use the Supabase Auth token to verify.
  @UseGuards(SupabaseGuard)
  @Post('sync')
  async syncUser(@Req() req, @Body() body: { fullName?: string, phone?: string }) {
    // req.user is attached by the SupabaseStrategy
    return this.usersService.syncUser(
      req.user.supabaseId,
      req.user.email,
      body.fullName,
      body.phone
    );
  }

  // Diagnostic: test if JWT auth is working on Vercel production
  @UseGuards(SupabaseGuard)
  @Get('ping')
  async ping(@Req() req) {
    return {
      status: 'auth_ok',
      supabaseId: req.user.supabaseId,
      email: req.user.email,
      message: 'JWT validated successfully on backend'
    };
  }

  @UseGuards(SupabaseGuard)
  @Get('me')
  async getCurrentUser(@Req() req) {
    return this.usersService.getCurrentUser(req.user.supabaseId, req.user.email, req.user.fullName);
  }

  @UseGuards(SupabaseGuard)
  @Patch('mode')
  async toggleMode(@Req() req, @Body() body: { mode: ActiveMode }) {
    return this.usersService.toggleActiveMode(req.user.supabaseId, body.mode);
  }

  @UseGuards(SupabaseGuard)
  @Post('upgrade-to-driver')
  async submitKyc(@Req() req, @Body() body: { nin: string, bvn: string, licenseUrl: string }) {
    return this.usersService.submitKyc(req.user.supabaseId, body);
  }

  @UseGuards(SupabaseGuard)
  @Patch('onboard')
  async submitOnboarding(@Req() req, @Body() body: {
    fullName: string;
    phoneNumber: string;
    dateOfBirth: string;
    gender: string;
    emergencyContactName: string;
    emergencyContactPhone: string;
    city: string;
    profilePictureUrl?: string;
  }) {
    return this.usersService.submitOnboarding(req.user.supabaseId, body);
  }

  // --- ADMIN ROUTES (No AuthGuard for MVP simplicity, would be locked down in production) ---

  @Get('admin/pending-drivers')
  async getPendingDrivers() {
    return this.usersService.getPendingDrivers();
  }

  @Patch('admin/:id/verify')
  async verifyDriver(@Param('id') userId: string) {
    return this.usersService.verifyDriver(userId);
  }
}
