import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { passportJwtSecret } from 'jwks-rsa';

@Injectable()
export class SupabaseStrategy extends PassportStrategy(Strategy, 'supabase') {
  constructor(private configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKeyProvider: passportJwtSecret({
        cache: true,
        rateLimit: true,
        jwksRequestsPerMinute: 5,
        jwksUri: `${configService.get<string>('NEXT_PUBLIC_SUPABASE_URL')}/rest/v1/jwks?apikey=${configService.get<string>('NEXT_PUBLIC_SUPABASE_ANON_KEY')}`,
      }),
      algorithms: ['ES256', 'RS256', 'HS256'],
    });
  }

  async validate(payload: any) {
    if (!payload || !payload.sub) {
      throw new UnauthorizedException();
    }
    // The payload contains the Supabase User details (sub is the UUID)
    return { 
      supabaseId: payload.sub, 
      email: payload.email, 
      role: payload.role,
      fullName: payload.user_metadata?.full_name 
    };
  }
}
