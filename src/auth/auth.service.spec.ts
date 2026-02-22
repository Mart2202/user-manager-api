import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import * as bcrypt from 'bcrypt';

/**
 * Unit tests for AuthService.
 *
 * Tests the login flow with mocked dependencies.
 *
 * Coverage:
 * - Successful login (valid credentials)
 * - Failed login (wrong email)
 * - Failed login (wrong password)
 */
describe('AuthService', () => {
  let service: AuthService;
  let usersService: Partial<UsersService>;
  let jwtService: Partial<JwtService>;

  const mockUser = {
    _id: '507f1f77bcf86cd799439011',
    email: 'john@example.com',
    password: '', // Will be set in beforeEach with actual bcrypt hash
    roles: ['user'],
    isActive: true,
  };

  beforeEach(async () => {
    // Generate a real bcrypt hash for testing
    mockUser.password = await bcrypt.hash('securePass123', 10);

    usersService = {
      findByEmail: jest.fn(),
    };

    jwtService = {
      sign: jest.fn().mockReturnValue('mock-jwt-token'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('login', () => {
    it('should return access token and user data on valid credentials', async () => {
      (usersService.findByEmail as jest.Mock).mockResolvedValue(mockUser);

      const result = await service.login({
        email: 'john@example.com',
        password: 'securePass123',
      });

      expect(result.accessToken).toBe('mock-jwt-token');
      expect(result.user.email).toBe('john@example.com');
      expect(result.user.id).toBe(mockUser._id);
      expect(jwtService.sign).toHaveBeenCalledWith({
        sub: mockUser._id,
        email: mockUser.email,
        roles: mockUser.roles,
      });
    });

    it('should throw UnauthorizedException if user not found', async () => {
      (usersService.findByEmail as jest.Mock).mockResolvedValue(null);

      await expect(
        service.login({ email: 'wrong@example.com', password: 'anyPassword' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if password is incorrect', async () => {
      (usersService.findByEmail as jest.Mock).mockResolvedValue(mockUser);

      await expect(
        service.login({ email: 'john@example.com', password: 'wrongPassword' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should use same error message for wrong email and wrong password (prevent enumeration)', async () => {
      // Wrong email
      (usersService.findByEmail as jest.Mock).mockResolvedValue(null);
      try {
        await service.login({
          email: 'wrong@example.com',
          password: 'anyPass',
        });
      } catch (e) {
        expect((e as UnauthorizedException).message).toBe(
          'Invalid credentials',
        );
      }

      // Wrong password
      (usersService.findByEmail as jest.Mock).mockResolvedValue(mockUser);
      try {
        await service.login({
          email: 'john@example.com',
          password: 'wrongPass',
        });
      } catch (e) {
        expect((e as UnauthorizedException).message).toBe(
          'Invalid credentials',
        );
      }
    });
  });
});
