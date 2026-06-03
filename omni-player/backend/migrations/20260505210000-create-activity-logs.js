'use strict';

/**
 * ActivityLogs — records every meaningful action a logged-in user performs.
 *
 * Log entry shape (mirrors the assignment spec):
 *   USER_ID : ROLE [admin|user] : ACTION : METADATA : TIMESTAMP
 *
 * Indexed on (user_id, action, createdAt) for fast detection queries.
 */
module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('ActivityLogs', {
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
            role_name: {
                type:      Sequelize.STRING(20),
                allowNull: false,
                comment:   'Denormalised role snapshot: admin | user',
            },
            action: {
                type:      Sequelize.STRING(100),
                allowNull: false,
                comment:   'e.g. LOGIN, CREATE_TRACK, DELETE_TRACK, SEND_CHAT',
            },
            metadata: {
                type:    Sequelize.TEXT,
                comment: 'JSON blob — extra context (track id, path, status code …)',
            },
            ip_address: {
                type:    Sequelize.STRING(45),
                comment: 'IPv4 or IPv6 of the request',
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

        await queryInterface.addIndex('ActivityLogs', ['user_id'],              { name: 'activity_logs_user_id' });
        await queryInterface.addIndex('ActivityLogs', ['action'],               { name: 'activity_logs_action' });
        await queryInterface.addIndex('ActivityLogs', ['createdAt'],            { name: 'activity_logs_created_at' });
        await queryInterface.addIndex('ActivityLogs', ['user_id', 'action'],    { name: 'activity_logs_user_action' });
    },

    async down(queryInterface) {
        await queryInterface.dropTable('ActivityLogs');
    },
};
