import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UsersService } from '../../users/users.service';

/**
 * JWT token payload interface.
 * Defines the structure of data encoded in the JWT.
 */
export interface JwtPayload {
  sub: string; // User ID
  email: string;
  roles: string[];
}

/**
 * JwtStrategy
 *
 * Passport strategy that validates JWT tokens from the Authorization header.
 * On each protected request, this strategy:
 * 1. Extracts the JWT from the Bearer token
 * 2. Verifies the signature using the configured secret
 * 3. Validates that the user still exists and is active
 * 4. Attaches the user to the request object (`req.user`)
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    private readonly usersService: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('jwt.secret', 'default-secret'),
    });
  }

  /**
   * Called after JWT signature is verified.
   * Validates that the user still exists and is active.
   * The returned value is attached to `req.user`.
   */
  async validate(payload: JwtPayload) {
    const user = await this.usersService.findOne(payload.sub);

    if (!user) {
      throw new UnauthorizedException('User no longer exists or is inactive');
    }

    return {
      id: payload.sub,
      email: payload.email,
      roles: payload.roles,
    };
  }
}
