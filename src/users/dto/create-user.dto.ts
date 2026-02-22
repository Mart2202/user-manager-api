import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

/**
 * DTO for profile data nested within user creation.
 * Validated as a nested object to ensure profile integrity on creation.
 */
export class CreateProfileDto {
  @ApiProperty({ example: 'John', description: 'First name' })
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @ApiProperty({ example: 'Doe', description: 'Last name' })
  @IsString()
  @IsNotEmpty()
  lastName: string;

  @ApiPropertyOptional({ example: 30, description: 'Age (0-150)' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(150)
  age?: number;

  @ApiPropertyOptional({
    example: '+5493511234567',
    description: 'Phone number',
  })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({
    example: 'Córdoba, Argentina',
    description: 'Address',
  })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({
    example: 'Full-stack developer passionate about clean code',
    description: 'Short biography (max 500 chars)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  bio?: string;
}

/**
 * DTO for creating a new user with profile data.
 *
 * Uses nested validation (`@ValidateNested`) so that both user-level
 * and profile-level fields are validated in a single request.
 *
 * Example request body:
 * {
 *   "email": "john@example.com",
 *   "password": "securePass123",
 *   "profile": {
 *     "firstName": "John",
 *     "lastName": "Doe",
 *     "age": 30
 *   }
 * }
 */
export class CreateUserDto {
  @ApiProperty({
    example: 'john.doe@example.com',
    description: 'Unique email address',
  })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({
    example: 'securePass123',
    description: 'Password (min 6 chars)',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  password: string;

  @ApiProperty({ description: 'User profile data', type: CreateProfileDto })
  @ValidateNested()
  @Type(() => CreateProfileDto)
  @IsNotEmpty()
  profile: CreateProfileDto;
}
