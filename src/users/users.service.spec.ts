/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-unsafe-argument */
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { UsersService } from './users.service';
import { User } from './schemas/user.schema';
import { Profile } from '../profiles/schemas/profile.schema';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

describe('UsersService', () => {
  let service: UsersService;

  const mockUserId = '507f1f77bcf86cd799439011';
  const mockProfileId = '507f1f77bcf86cd799439022';

  const mockProfile = {
    _id: mockProfileId,
    firstName: 'John',
    lastName: 'Doe',
    age: 30,
    user: mockUserId,
  };

  const mockUser = {
    _id: mockUserId,
    email: 'john@example.com',
    password: '$2b$10$hashed',
    roles: ['user'],
    isActive: true,
    profile: mockProfile,
  };

  const chainable = (value: any) => {
    const obj: any = {};
    ['populate', 'sort', 'skip', 'limit', 'select', 'lean', 'exec'].forEach(
      (m) => {
        obj[m] = jest.fn().mockImplementation(() => {
          if (m === 'exec' || m === 'lean') return Promise.resolve(value);
          return obj;
        });
      },
    );
    obj.then = (resolve: any) => Promise.resolve(value).then(resolve);
    return obj;
  };

  let userModel: Record<string, jest.Mock>;
  let profileModel: Record<string, jest.Mock>;

  beforeEach(async () => {
    userModel = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn(),
      findById: jest.fn(),
      findByIdAndUpdate: jest.fn(),
      countDocuments: jest.fn(),
    };

    profileModel = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn(),
      findByIdAndUpdate: jest.fn(),
      findByIdAndDelete: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getModelToken(User.name), useValue: userModel },
        { provide: getModelToken(Profile.name), useValue: profileModel },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const dto: CreateUserDto = {
      email: 'john@example.com',
      password: 'securePass123',
      profile: { firstName: 'John', lastName: 'Doe', age: 30 },
    };

    it('should throw ConflictException if email already exists', async () => {
      userModel.findOne.mockReturnValue(chainable(mockUser));
      await expect(service.create(dto)).rejects.toThrow(ConflictException);
    });

    it('should create user and profile successfully', async () => {
      userModel.findOne.mockReturnValueOnce(chainable(null));
      profileModel.create.mockResolvedValue({ ...mockProfile });
      userModel.create.mockResolvedValue({ ...mockUser });
      profileModel.findByIdAndUpdate.mockResolvedValue(mockProfile);
      userModel.findOne.mockReturnValueOnce(chainable(mockUser));

      const result = await service.create(dto);
      expect(result).toBeDefined();
      expect(result.email).toBe('john@example.com');
      expect(profileModel.create).toHaveBeenCalled();
      expect(userModel.create).toHaveBeenCalled();
    });

    it('should cleanup orphaned profile if user creation fails', async () => {
      userModel.findOne.mockReturnValue(chainable(null));
      profileModel.create.mockResolvedValue({ _id: mockProfileId });
      userModel.create.mockRejectedValue(new Error('DB error'));
      profileModel.findByIdAndDelete.mockResolvedValue(null);

      await expect(service.create(dto)).rejects.toThrow('DB error');
      expect(profileModel.findByIdAndDelete).toHaveBeenCalledWith(
        mockProfileId,
      );
    });
  });

  describe('findAll', () => {
    it('should return paginated results', async () => {
      const ch = chainable([mockUser]);
      userModel.find.mockReturnValue(ch);
      userModel.countDocuments.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, limit: 10 });
      expect(result.data).toHaveLength(1);
      expect(result.meta).toEqual({
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      });
    });

    it('should apply text search when search term is provided', async () => {
      profileModel.find.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue([{ _id: mockProfileId }]),
      });

      userModel.find.mockReturnValue(chainable([]));
      userModel.countDocuments.mockResolvedValue(0);

      const result = await service.findAll({
        page: 1,
        limit: 10,
        search: 'john',
      });
      expect(result.data).toHaveLength(0);
      expect(profileModel.find).toHaveBeenCalled();
    });

    it('should calculate totalPages correctly', async () => {
      userModel.find.mockReturnValue(chainable([]));
      userModel.countDocuments.mockResolvedValue(25);

      const result = await service.findAll({ page: 1, limit: 10 });
      expect(result.meta.totalPages).toBe(3); // ceil(25/10) = 3
    });
  });

  describe('findOne', () => {
    it('should return user when found', async () => {
      userModel.findOne.mockReturnValue(chainable(mockUser));
      const result = await service.findOne(mockUserId);
      expect(result.email).toBe('john@example.com');
    });

    it('should throw NotFoundException when user not found', async () => {
      userModel.findOne.mockReturnValue(chainable(null));
      await expect(service.findOne(mockUserId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException for invalid ObjectId', async () => {
      await expect(service.findOne('invalid-id')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    const updateDto: UpdateUserDto = {
      email: 'updated@example.com',
      profile: { firstName: 'Jane' },
    };

    it('should update user and profile', async () => {
      // findOne for the existing user
      userModel.findOne
        .mockReturnValueOnce(chainable(mockUser))
        // duplicate email check — no conflict
        .mockReturnValueOnce(chainable(null))
        // final findOne after update
        .mockReturnValueOnce(
          chainable({ ...mockUser, email: 'updated@example.com' }),
        );

      profileModel.findByIdAndUpdate.mockReturnValue(chainable(mockProfile));
      userModel.findByIdAndUpdate.mockReturnValue(chainable(mockUser));

      const result = await service.update(mockUserId, updateDto);
      expect(result).toBeDefined();
    });

    it('should throw ConflictException if new email is taken', async () => {
      userModel.findOne
        .mockReturnValueOnce(chainable(mockUser)) // existing user
        .mockReturnValueOnce(chainable({ _id: 'other' })); // email taken

      await expect(service.update(mockUserId, updateDto)).rejects.toThrow(
        ConflictException,
      );
    });

    it('should throw NotFoundException for non-existent user', async () => {
      userModel.findOne.mockReturnValue(chainable(null));
      await expect(service.update(mockUserId, updateDto)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('should soft delete user successfully', async () => {
      userModel.findOne.mockReturnValue(chainable(mockUser));
      userModel.findByIdAndUpdate.mockResolvedValue(mockUser);

      const result = await service.remove(mockUserId);
      expect(result.message).toContain('successfully deleted');
    });

    it('should throw NotFoundException for non-existent user', async () => {
      userModel.findOne.mockReturnValue(chainable(null));
      await expect(service.remove(mockUserId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException for invalid ID format', async () => {
      await expect(service.remove('not-valid')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
