import { Controller, Get, Post, Body, Req, UseGuards } from '@nestjs/common';
import { WalletsService } from './wallets.service';
import { SupabaseGuard } from '../auth/supabase.guard';

@UseGuards(SupabaseGuard)
@Controller('wallets')
export class WalletsController {
  constructor(private readonly walletsService: WalletsService) {}

  @Get('me')
  async getMyWallet(@Req() req) {
    return this.walletsService.getWallet(req.user.supabaseId);
  }

  @Post('fund')
  async fundWallet(@Req() req, @Body() body: { amount: number; reference: string }) {
    return this.walletsService.fundWallet(req.user.supabaseId, body.amount, body.reference);
  }
}
