import { Test, TestingModule } from '@nestjs/testing';

import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from './users.service';

describe('UsersService', () => {
  let service: UsersService;

  const prismaMock = {
    user: {
      findMany: jest.fn(),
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

  it('deve retornar a lista de usuários', async () => {
    const users = [
      {
        id: '123',
        username: 'raquel',
        createdAt: new Date('2026-01-01'),
      },
    ];

    prismaMock.user.findMany.mockResolvedValue(users);

    const result = await service.findAll();

    expect(result).toEqual(users);
    expect(prismaMock.user.findMany).toHaveBeenCalledTimes(1);
  });

  it('deve selecionar apenas os campos públicos dos usuários', async () => {
    prismaMock.user.findMany.mockResolvedValue([]);

    await service.findAll();

    expect(prismaMock.user.findMany).toHaveBeenCalledWith({
      select: {
        id: true,
        username: true,
        createdAt: true,
      },
    });
  });

  it('deve retornar uma lista vazia quando não houver usuários', async () => {
    prismaMock.user.findMany.mockResolvedValue([]);

    const result = await service.findAll();

    expect(result).toEqual([]);
  });
});
