import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { User, UserSchema } from './schemas/user.schema';
import { Profile, ProfileSchema } from '../profiles/schemas/profile.schema';

/**
 * UsersModule
 *
 * Registers User and Profile schemas with Mongoose and provides
 * the UsersService for dependency injection across the application.
 *
 * Exports UsersService so the AuthModule can use it for login validation.
 */
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Profile.name, schema: ProfileSchema },
    ]),
  ],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService], // Exported for use in AuthModule
})
export class UsersModule {}
