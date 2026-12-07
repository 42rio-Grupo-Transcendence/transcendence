import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

type SeedUser = {
  username: string;
  email: string;
  password: string;
};

const users: SeedUser[] = [
  {
    username: 'admin',
    email: 'admin@commonroom.local',
    password: 'AdminPass123!',
  },
  {
    username: 'demo',
    email: 'demo@commonroom.local',
    password: 'DemoPass1234!',
  },
];

async function main() {
  for (const user of users) {
    const passwordHash = await argon2.hash(user.password, {
      type: argon2.argon2id,
    });

    const email = user.email.trim().toLowerCase();

    await prisma.user.upsert({
      where: { email },
      create: {
        username: user.username,
        email,
        passwordHash,
      },
      update: {
        username: user.username,
        passwordHash,
      },
    });

    console.log(`seeded user: ${email}`);
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
