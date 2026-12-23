import { DataSource } from 'typeorm';
import { Permission } from 'src/users/entities/permission.entity';

export async function seedPermissions(dataSource: DataSource) {
  const permissionRepo = dataSource.getRepository(Permission);

  // Based on your users.json file[file:65]
  const permissions = [
    { name: 'super_admin', guard_name: 'api' },
    { name: 'store_owner', guard_name: 'api' },
    { name: 'customer', guard_name: 'api' },
    { name: 'staff', guard_name: 'api' },
    { name: 'vendor', guard_name: 'api' },
  ];

  for (const permissionData of permissions) {
    const existing = await permissionRepo.findOne({ 
      where: { name: permissionData.name } 
    });
    
    if (!existing) {
      const permission = permissionRepo.create(permissionData);
      await permissionRepo.save(permission);
      console.log(`✅ Permission "${permissionData.name}" created`);
    } else {
      console.log(`⚠️  Permission "${permissionData.name}" already exists`);
    }
  }

  console.log('✅ Permission seeding completed');
}
