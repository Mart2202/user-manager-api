import { ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { CreateUserDto } from './create-user.dto';

/**
 * Partial profile DTO for updates.
 * All fields are optional — only provided fields will be updated.
 */
export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'John', description: 'First name' })
  @IsOptional()
  @IsString()
  firstName?: string;

  @ApiPropertyOptional({ example: 'Doe', description: 'Last name' })
  @IsOptional()
  @IsString()
  lastName?: string;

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
    example: 'Updated bio',
    description: 'Short biography (max 500 chars)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  bio?: string;
}

/**
 * DTO for updating an existing user.
 *
 * Extends a partial version of CreateUserDto (without password — password
 * changes should go through a dedicated endpoint in a real app).
 * Profile is also optional and partially updatable.
 *
 * Example request body:
 * {
 *   "email": "new.email@example.com",
 *   "profile": {
 *     "firstName": "Jane"
 *   }
 * }
 */
export class UpdateUserDto extends PartialType(
  OmitType(CreateUserDto, ['password', 'profile'] as const),
) {
  @ApiPropertyOptional({
    description: 'Profile data to update',
    type: UpdateProfileDto,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => UpdateProfileDto)
  profile?: UpdateProfileDto;
}
