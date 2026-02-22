import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';

/**
 * DTO for user login.
 * Only email and password are required for authentication
 */
export class LoginDto {
  @ApiProperty({
    example: 'test.user@example.com',
    description: 'Registered email address',
  })
  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @ApiProperty({ example: 'securePass123', description: 'User password' })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  password!: string;
}

/**
 * Response DTO returned after successful authentication
 */
export class AuthResponseDto {
  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIs...',
    description: 'JWT access token',
  })
  accessToken!: string;

  @ApiProperty({ description: 'Authenticated user data' })
  user!: {
    id: string;
    email: string;
    roles: string[];
  };
}
