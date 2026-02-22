import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { User, UserDocument } from './schemas/user.schema';
import { Profile, ProfileDocument } from '../profiles/schemas/profile.schema';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PaginationQueryDto, PaginatedResponseDto } from '../common';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);
  private readonly SALT_ROUNDS = 10;

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Profile.name)
    private readonly profileModel: Model<ProfileDocument>,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<UserDocument> {
    const { email, password, profile: profileData } = createUserDto;

    // Check duplicate email
    const existingUser = await this.userModel.findOne({
      email: email.toLowerCase(),
    });
    if (existingUser) {
      throw new ConflictException(
        `A user with email "${email}" already exists`,
      );
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, this.SALT_ROUNDS);

    // Create profile and user
    const profile = await this.profileModel.create({
      ...profileData,
      user: new Types.ObjectId(),
    });

    try {
      const user = await this.userModel.create({
        email,
        password: hashedPassword,
        profile: profile._id,
      });

      // Link profile to user
      await this.profileModel.findByIdAndUpdate(profile._id, {
        user: user._id,
      });

      this.logger.log(`User created successfully: ${user.email}`);

      return this.findOne(user._id.toString());
    } catch (error) {
      // Cleanup on failure
      await this.profileModel.findByIdAndDelete(profile._id);
      throw error;
    }
  }

  async findAll(
    query: PaginationQueryDto,
  ): Promise<PaginatedResponseDto<UserDocument>> {
    const {
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      search,
    } = query;
    const skip = (page - 1) * limit;
    const sortDirection = sortOrder === 'asc' ? 1 : -1;

    // Filter active users
    let filter: Record<string, unknown> = { isActive: true };

    // Search filter
    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i');

      // Search in profiles
      const matchingProfiles = await this.profileModel
        .find({
          $or: [
            { firstName: searchRegex },
            { lastName: searchRegex },
            { bio: searchRegex },
            { address: searchRegex },
          ],
        })
        .select('_id')
        .lean();

      const profileIds = matchingProfiles.map((p) => p._id);

      // Match email or profile
      filter = {
        isActive: true,
        $or: [{ email: searchRegex }, { profile: { $in: profileIds } }],
      };
    }

    const [data, total] = await Promise.all([
      this.userModel
        .find(filter)
        .populate('profile')
        .sort({ [sortBy]: sortDirection })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.userModel.countDocuments(filter),
    ]);

    return new PaginatedResponseDto(data as UserDocument[], total, page, limit);
  }

  async findOne(id: string): Promise<UserDocument> {
    this.validateObjectId(id);

    const user = await this.userModel
      .findOne({ _id: id, isActive: true })
      .populate('profile')
      .exec();

    if (!user) {
      throw new NotFoundException(`User with ID "${id}" not found`);
    }

    return user;
  }

  async findByEmail(email: string): Promise<UserDocument | null> {
    return this.userModel
      .findOne({ email: email.toLowerCase(), isActive: true })
      .select('+password')
      .exec();
  }

  async update(
    id: string,
    updateUserDto: UpdateUserDto,
  ): Promise<UserDocument> {
    this.validateObjectId(id);

    const user = await this.findOne(id);

    // Check email uniqueness
    if (updateUserDto.email && updateUserDto.email !== user.email) {
      const existing = await this.userModel.findOne({
        email: updateUserDto.email.toLowerCase(),
        _id: { $ne: id },
      });
      if (existing) {
        throw new ConflictException(
          `A user with email "${updateUserDto.email}" already exists`,
        );
      }
    }

    // Update profile
    if (updateUserDto.profile && user.profile) {
      await this.profileModel.findByIdAndUpdate(
        (user.profile as unknown as ProfileDocument)._id,
        { $set: updateUserDto.profile },
        { new: true, runValidators: true },
      );
    }

    // Update user fields
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { profile: _profileData, ...userData } = updateUserDto;
    if (Object.keys(userData).length > 0) {
      await this.userModel.findByIdAndUpdate(
        id,
        { $set: userData },
        { new: true, runValidators: true },
      );
    }

    this.logger.log(`User updated successfully: ${id}`);

    return this.findOne(id);
  }

  async remove(id: string): Promise<{ message: string }> {
    this.validateObjectId(id);

    const user = await this.findOne(id);

    await this.userModel.findByIdAndUpdate(user._id, { isActive: false });

    this.logger.log(`User soft-deleted: ${id}`);

    return { message: `User with ID "${id}" has been successfully deleted` };
  }

  private validateObjectId(id: string): void {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException(`Invalid ID format: "${id}"`);
    }
  }
}
