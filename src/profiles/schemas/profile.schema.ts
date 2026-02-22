import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ApiProperty } from '@nestjs/swagger';

export type ProfileDocument = Profile & Document;

@Schema({
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform: (_doc: unknown, ret: Record<string, unknown>) => {
      ret.id = String(ret._id);
      delete ret._id;
      delete ret.__v;
      return ret;
    },
  },
})
export class Profile {
  @ApiProperty({ example: 'John', description: 'First name of the user' })
  @Prop({ required: true, trim: true })
  firstName!: string;

  @ApiProperty({ example: 'Doe', description: 'Last name of the user' })
  @Prop({ required: true, trim: true })
  lastName!: string;

  @ApiProperty({ example: 30, description: 'Age of the user', required: false })
  @Prop({ min: 0, max: 150 })
  age?: number;

  @ApiProperty({
    example: '+5493511234567',
    description: 'Phone number',
    required: false,
  })
  @Prop({ trim: true })
  phone?: string;

  @ApiProperty({
    example: 'Córdoba, Argentina',
    description: 'Address or location',
    required: false,
  })
  @Prop({ trim: true })
  address?: string;

  @ApiProperty({
    example: 'Full-stack developer passionate about clean code',
    description: 'Short biography',
    required: false,
  })
  @Prop({ trim: true, maxlength: 500 })
  bio?: string;

  @Prop({
    type: Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true,
  })
  user!: Types.ObjectId;
}

export const ProfileSchema = SchemaFactory.createForClass(Profile);

// Text search index
ProfileSchema.index(
  { firstName: 'text', lastName: 'text', bio: 'text', address: 'text' },
  { name: 'profile_text_search' },
);
