import { Injectable, ExecutionContext, UnauthorizedException, CanActivate } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class SupabaseGuard implements CanActivate {
  private supabase: SupabaseClient;

  constructor(private configService: ConfigService) {
    const supabaseUrl = this.configService.get<string>('NEXT_PUBLIC_SUPABASE_URL');
    const supabaseKey = this.configService.get<string>('NEXT_PUBLIC_SUPABASE_ANON_KEY');
    
    if (!supabaseUrl || !supabaseKey) {
      console.warn('SupabaseGuard: Missing Supabase URL or Anon Key in backend environment variables.');
    }
    
    this.supabase = createClient(
      supabaseUrl || 'https://hqgqhiwjatddttxpkjqk.supabase.co',
      supabaseKey || ''
    );
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.error('🔴 SupabaseGuard: Missing or invalid Authorization header');
      throw new UnauthorizedException();
    }

    const token = authHeader.split(' ')[1];
    
    // Verify token directly with Supabase Auth Server (most secure method)
    const { data: { user }, error } = await this.supabase.auth.getUser(token);

    if (error || !user) {
      console.error('🔴 SupabaseGuard: Token verification failed ->', error?.message);
      throw new UnauthorizedException();
    }

    // Attach user payload identically to how the Passport strategy did
    request.user = {
      supabaseId: user.id,
      email: user.email,
      role: user.role,
    };

    return true;
  }
}
