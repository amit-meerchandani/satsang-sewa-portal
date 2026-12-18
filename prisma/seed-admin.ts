import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma';
import { ALL_PERMISSION_KEYS } from '../lib/permissions';

async function main() {
  // 1. Create or fetch System Admin role
  let adminRole = await prisma.role.findUnique({
    where: { name: 'System Admin' },
  });

  if (!adminRole) {
    adminRole = await prisma.role.create({
      data: {
        name: 'System Admin',
        description: 'Full access to all portal modules, users, and roles.',
        permissions: ALL_PERMISSION_KEYS,
        isSystem: true,
      },
    });
  } else {
    // Keep System Admin always synced with all permissions
    adminRole = await prisma.role.update({
      where: { id: adminRole.id },
      data: { permissions: ALL_PERMISSION_KEYS, isSystem: true },
    });
  }

  // 2. Create default admin user if not exists
  const existingAdmin = await prisma.user.findUnique({
    where: { username: 'admin' },
  });

  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash('Admin@123', 10);
    await prisma.user.create({
      data: {
        username: 'admin',
        fullName: 'System Administrator',
        email: 'admin@satsangportal.local',
        password: hashedPassword,
        isActive: true,
        roleId: adminRole.id,
      },
    });
    console.log('✅ Created System Admin user -> username: admin | password: Admin@123');
  } else {
    console.log('ℹ️ System Admin user already exists.');
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });