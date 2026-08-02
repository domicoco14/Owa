import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule } from '@nestjs/config';
import { SupabaseGuard } from './supabase.guard';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'supabase' }),
    ConfigModule,
  ],
  providers: [SupabaseGuard],
  exports: [SupabaseGuard],
})
export class AuthModule {}
