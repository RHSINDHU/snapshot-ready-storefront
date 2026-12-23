import { DataSource } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User } from 'src/users/entities/user.entity';
import { Permission } from 'src/users/entities/permission.entity';
import { Profile } from 'src/users/entities/profile.entity';

export async function seedSuperAdmin(dataSource: DataSource) {
  const userRepo = dataSource.getRepository(User);
  const permissionRepo = dataSource.getRepository(Permission);
  const profileRepo = dataSource.getRepository(Profile);

  const email = process.env.SUPERADMIN_EMAIL;
  const password = process.env.SUPERADMIN_PASSWORD;
  const name = process.env.SUPERADMIN_NAME || 'Super Admin';

  if (!email || !password) {
    console.log('⚠️  Superadmin email or password not set in .env file');
    return;
  }

const existing = await userRepo.findOne({ where: { email } });
if (existing) {
    // Check if password in env is different from stored password
    const passwordChanged = !(await bcrypt.compare(password, existing.password));
    if (passwordChanged) {
        existing.password = await bcrypt.hash(password, 12);
        await userRepo.save(existing);
        console.log('✅ Superadmin password updated');
    } else {
        console.log('⚠️  Superadmin already exists');
    }
    return;
}

  // Get all permissions for superadmin
  const allPermissions = await permissionRepo.find();
  
  if (allPermissions.length === 0) {
    console.log('❌ No permissions found. Please run permission seeder first');
    return;
  }

  // Create profile for superadmin
  const profile = profileRepo.create({
    bio: 'System Super Administrator with full access rights',
    contact: '',
  });
  await profileRepo.save(profile);

  // Create superadmin user
//   con    st hashedPassword = await bcrypt.hash(password, 12);

  const superadmin = userRepo.create({
    name,
    email,
    password: password,
    profile,
    permissions: allPermissions, // Super admin gets ALL permissions
    is_active: true,
    email_verified: true,
    email_verified_at: new Date(),
  });

  await userRepo.save(superadmin);
  console.log(`✅ Superadmin created with email: ${email}`);
  console.log(`✅ Superadmin has ${allPermissions.length} permissions assigned`);
}
