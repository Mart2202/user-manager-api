import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ApiProperty } from '@nestjs/swagger';

export type UserDocument = User & Document;

@Schema({
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform: (_doc: unknown, ret: Record<string, unknown>) => {
      ret.id = String(ret._id);
      delete ret._id;
      delete ret.__v;
      delete ret.password;
      return ret;
    },
  },
})
export class User {
  @ApiProperty({
    example: 'john.doe@example.com',
    description: 'Unique email address',
  })
  @Prop({
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    index: true,
  })
  email!: string;

  @Prop({ required: true, select: false })
  password!: string;

  @ApiProperty({
    example: ['user'],
    description: 'Roles assigned to the user',
    enum: ['user', 'admin'],
    isArray: true,
  })
  @Prop({ type: [String], default: ['user'] })
  roles!: string[];

  @ApiProperty({ example: true, description: 'Whether the account is active' })
  @Prop({ default: true, index: true })
  isActive!: boolean;

  @ApiProperty({
    description: 'Reference to the user profile',
    type: String,
  })
  @Prop({ type: Types.ObjectId, ref: 'Profile' })
  profile?: Types.ObjectId;
}

export const UserSchema = SchemaFactory.createForClass(User);

// Text search index
UserSchema.index({ email: 'text' }, { name: 'user_text_search' });
