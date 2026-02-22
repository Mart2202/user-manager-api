import { registerAs } from '@nestjs/config';

/**
 * Application configuration factory.
 * Centralizes all environment variables into a typed configuration object.
 * This approach provides type safety and a single source of truth for config values.
 */
export const appConfig = registerAs('app', () => ({
  port: parseInt(process.env.PORT ?? '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
}));

export const databaseConfig = registerAs('database', () => ({
  uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/user-manager-api',
}));

export const jwtConfig = registerAs('jwt', () => ({
  secret: process.env.JWT_SECRET || 'default-secret',
  expiration: process.env.JWT_EXPIRATION || '1d',
}));
