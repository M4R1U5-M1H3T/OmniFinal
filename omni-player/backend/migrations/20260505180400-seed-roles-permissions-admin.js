'use strict';
/**
 * Seed migration — creates the two default roles, four permissions,
 * wires them up, and inserts a default admin account.
 *
 * Default admin credentials:
 *   email:    admin@omni.com
 *   password: Admin1234!
 */
const bcrypt = require('bcryptjs');

module.exports = {
  async up(queryInterface) {
    const adminPasswordHash = await bcrypt.hash('Admin1234!', 12);
    const now = new Date();

    // ── Roles ────────────────────────────────────────────────────────────────
    await queryInterface.bulkInsert('Roles', [
      { id: 1, name: 'admin', createdAt: now, updatedAt: now },
      { id: 2, name: 'user',  createdAt: now, updatedAt: now },
    ]);

    // ── Permissions ──────────────────────────────────────────────────────────
    await queryInterface.bulkInsert('Permissions', [
      { id: 1, name: 'manage_tracks',    createdAt: now, updatedAt: now },
      { id: 2, name: 'view_statistics',  createdAt: now, updatedAt: now },
      { id: 3, name: 'use_chat',         createdAt: now, updatedAt: now },
      { id: 4, name: 'manage_users',     createdAt: now, updatedAt: now },
    ]);

    // ── Role ↔ Permission mappings ───────────────────────────────────────────
    // admin  → all four permissions
    // user   → view_statistics + use_chat
    await queryInterface.bulkInsert('RolePermissions', [
      { role_id: 1, permission_id: 1, createdAt: now, updatedAt: now },
      { role_id: 1, permission_id: 2, createdAt: now, updatedAt: now },
      { role_id: 1, permission_id: 3, createdAt: now, updatedAt: now },
      { role_id: 1, permission_id: 4, createdAt: now, updatedAt: now },
      { role_id: 2, permission_id: 2, createdAt: now, updatedAt: now },
      { role_id: 2, permission_id: 3, createdAt: now, updatedAt: now },
    ]);

    // ── Default admin user ───────────────────────────────────────────────────
    await queryInterface.bulkInsert('Users', [
      {
        username:  'admin',
        email:     'admin@omni.com',
        password:  adminPasswordHash,
        role_id:   1,
        createdAt: now,
        updatedAt: now,
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('Users',           null, {});
    await queryInterface.bulkDelete('RolePermissions', null, {});
    await queryInterface.bulkDelete('Permissions',     null, {});
    await queryInterface.bulkDelete('Roles',           null, {});
  },
};
