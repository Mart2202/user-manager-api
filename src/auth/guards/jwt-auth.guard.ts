import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * JwtAuthGuard
 *
 * Guard that protects routes by requiring a valid JWT token.
 * Uses the 'jwt' Passport strategy defined in JwtStrategy.
 *
 * Usage: Apply to controllers or individual routes with @UseGuards(JwtAuthGuard)
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
