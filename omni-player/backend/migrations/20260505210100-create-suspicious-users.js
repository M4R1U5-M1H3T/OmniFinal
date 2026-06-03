'use strict';

/**
 * SuspiciousUsers — the "observation list" populated by the detection engine.
 *
 * Each row represents one flagged incident for a user.  The admin can mark
 * incidents as resolved; unresolved ones appear in the admin front-end panel.
 */
module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('SuspiciousUsers', {
            id: {
                type:          Sequelize.INTEGER,
                primaryKey:    true,
                autoIncrement: true,
                allowNull:     false,
            },
            user_id: {
                type:      Sequelize.INTEGER,
                allowNull: false,
                references: { model: 'Users', key: 'id' },
                onUpdate:  'CASCADE',
                onDelete:  'CASCADE',
            },
            reason: {
                type:      Sequelize.STRING(100),
                allowNull: false,
                comment:   'RAPID_DELETES | HIGH_FREQUENCY | AUTH_BRUTEFORCE | UNAUTHORIZED_PROBING',
            },
            details: {
                type:    Sequelize.TEXT,
                comment: 'Human-readable explanation shown in the admin panel',
            },
            is_resolved: {
                type:         Sequelize.BOOLEAN,
                allowNull:    false,
                defaultValue: false,
            },
            resolved_at: {
                type:    Sequelize.DATE,
                comment: 'Set when an admin marks the incident as resolved',
            },
            createdAt: {
                type:         Sequelize.DATE,
                allowNull:    false,
                defaultValue: Sequelize.literal('NOW()'),
            },
            updatedAt: {
                type:         Sequelize.DATE,
                allowNull:    false,
                defaultValue: Sequelize.literal('NOW()'),
            },
        });

        await queryInterface.addIndex('SuspiciousUsers', ['user_id'],      { name: 'suspicious_users_user_id' });
        await queryInterface.addIndex('SuspiciousUsers', ['is_resolved'],   { name: 'suspicious_users_resolved' });
        await queryInterface.addIndex('SuspiciousUsers', ['reason'],        { name: 'suspicious_users_reason' });
    },

    async down(queryInterface) {
        await queryInterface.dropTable('SuspiciousUsers');
    },
};
