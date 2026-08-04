import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ActiveMode } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async syncUser(supabaseId: string, email: string, fullName?: string, phone?: string) {
    // Check if user already exists
    const existingUser = await this.prisma.user.findUnique({
      where: { supabaseId },
      include: {
        wallet: true,
        vehicles: true,
      }
    });

    if (existingUser) {
      return existingUser;
    }

    // Create new user and a linked wallet
    return this.prisma.user.create({
      data: {
        supabaseId,
        email,
        fullName,
        phoneNumber: phone,
        wallet: {
          create: {
            balance: 0.00,
            escrowBalance: 0.00,
          }
        }
      },
      include: {
        wallet: true,
        vehicles: true,
      }
    });
  }

  async getCurrentUser(supabaseId: string, email?: string, fullName?: string) {
    let user = await this.prisma.user.findUnique({
      where: { supabaseId },
      include: {
        wallet: true,
        vehicles: true,
      }
    });

    // Auto-sync mechanism: If user exists in Supabase (we got a valid token) but not in Postgres, create them
    if (!user && email) {
      user = await this.syncUser(supabaseId, email, fullName);
    } else if (user && !user.fullName && fullName) {
      // Auto-heal missing fullName from token for existing users
      user = await this.prisma.user.update({
        where: { supabaseId },
        data: { fullName },
        include: {
          wallet: true,
          vehicles: true,
        }
      });
    }

    if (!user) throw new NotFoundException('User profile not found in database');
    return user;
  }

  async submitOnboarding(supabaseId: string, data: {
    fullName: string;
    phoneNumber: string;
    dateOfBirth: string;
    gender: string;
    emergencyContactName: string;
    emergencyContactPhone: string;
    city: string;
    profilePictureUrl?: string;
  }) {
    const user = await this.prisma.user.findUnique({ where: { supabaseId } });
    if (!user) throw new NotFoundException('User not found');

    return this.prisma.user.update({
      where: { supabaseId },
      data: {
        fullName: data.fullName,
        phoneNumber: data.phoneNumber,
        dateOfBirth: new Date(data.dateOfBirth),
        gender: data.gender,
        emergencyContactName: data.emergencyContactName,
        emergencyContactPhone: data.emergencyContactPhone,
        city: data.city,
        profilePictureUrl: data.profilePictureUrl,
      },
    });
  }

  async toggleActiveMode(supabaseId: string, mode: ActiveMode) {
    const user = await this.prisma.user.findUnique({ where: { supabaseId } });
    if (!user) throw new NotFoundException('User not found');

    if (mode === 'DRIVER' && user.driverStatus !== 'VERIFIED') {
      throw new BadRequestException('You must be a verified driver to switch to DRIVER mode');
    }

    return this.prisma.user.update({
      where: { supabaseId },
      data: { activeMode: mode },
    });
  }

  async submitKyc(supabaseId: string, data: { nin: string, bvn: string, licenseUrl: string }) {
    const user = await this.prisma.user.findUnique({ where: { supabaseId } });
    if (!user) throw new NotFoundException('User not found');

    // In a real scenario, you would integrate a third-party KYC provider here (e.g., Dojah, Smile Identity).
    // For now, we update the driver status to PENDING or VERIFIED for testing.
    return this.prisma.user.update({
      where: { supabaseId },
      data: {
        nin: data.nin,
        bvn: data.bvn,
        licenseUrl: data.licenseUrl,
        driverStatus: 'PENDING', // Admin needs to approve
      },
    });
  }

  // --- ADMIN FUNCTIONS ---

  async getPendingDrivers() {
    // In a real app we might look for users who have submitted KYC but aren't verified.
    // For MVP, we check for anyone with NIN but isDriverVerified = false.
    return this.prisma.user.findMany({
      where: {
        isDriverVerified: false,
        nin: { not: null }
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        nin: true,
        bvn: true,
        licenseUrl: true,
        createdAt: true,
      }
    });
  }

  async verifyDriver(userId: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { isDriverVerified: true },
    });
  }
}
