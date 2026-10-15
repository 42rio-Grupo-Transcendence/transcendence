import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service';
import { PrismaService } from '../prisma/prisma.service';
import { ConflictException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

describe('UsersService', () => {
  let service: UsersService;

  const prismaMock = {
    user: {
      findMany: jest.fn(),
      create: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: PrismaService,
          useValue: prismaMock,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('should return all users', async () => {
    const users = [
      {
        id: '123',
        username: 'raquel',
        createdAt: new Date(),
      },
    ];

    prismaMock.user.findMany.mockResolvedValue(users);

    const result = await service.findAll();

    expect(result).toEqual(users);
    expect(prismaMock.user.findMany).toHaveBeenCalledTimes(1);
  });

  it('should create a user', async () => {
  const newUser = {
    id: '123',
    username: 'raquel',
    createdAt: new Date(),
  };

  prismaMock.user.create.mockResolvedValue(newUser);

  const result = await service.create({
    username: 'raquel',
  });

  expect(result).toEqual(newUser);

  expect(prismaMock.user.create).toHaveBeenCalledWith({
    data: {
      username: 'raquel',
    },
  });
});

it('should throw ConflictException when username already exists', async () => {
  const prismaError = new Prisma.PrismaClientKnownRequestError(
    'Unique constraint failed',
    {
      code: 'P2002',
      clientVersion: '6.19.3',
    },
  );

  prismaMock.user.create.mockRejectedValue(prismaError);

  await expect(
    service.create({ username: 'raquel' }),
  ).rejects.toThrow(ConflictException);
});

});