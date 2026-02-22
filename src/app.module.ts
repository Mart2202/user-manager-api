import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { appConfig, databaseConfig, jwtConfig } from './config';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';

/**
 * Root application module.
 *
 * Configures:
 * - ConfigModule: Loads .env variables and typed configuration factories
 * - MongooseModule: Async connection to MongoDB using config values
 * - UsersModule: User and profile CRUD operations
 * - AuthModule: JWT authentication
 */
@Module({
  imports: [
    // Load environment variables globally, available in all modules
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, databaseConfig, jwtConfig],
      envFilePath: '.env',
    }),

    // Async MongoDB connection — resolves the URI from ConfigService
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        uri: configService.get<string>('database.uri'),
      }),
    }),

    UsersModule,
    AuthModule,
  ],
})
export class AppModule {}
