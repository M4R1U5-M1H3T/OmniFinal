'use strict';
module.exports = {
    up: async (queryInterface, Sequelize) => {
        await queryInterface.changeColumn('Tracks', 'duration', {
            type: Sequelize.STRING,
            allowNull: true
        });
    },
    down: async (queryInterface, Sequelize) => {
        // This lets us revert it to integer if we ever needed to
        await queryInterface.changeColumn('Tracks', 'duration', {
            type: Sequelize.INTEGER,
            allowNull: true
        });
    }
};