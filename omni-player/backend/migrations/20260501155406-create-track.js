'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Tracks', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      title: {
        type: Sequelize.STRING
      },
      album_id: {
          type: Sequelize.INTEGER,
          references: {
              model: 'Albums',
              key: 'id'
          },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE'
      },
      genre: {
        type: Sequelize.STRING
      },
      duration: {
        type: Sequelize.INTEGER
      },
      bitrate: {
        type: Sequelize.STRING
      },
      source: {
        type: Sequelize.STRING
      },
      about: {
        type: Sequelize.TEXT
      },
      total_plays: {
          type: Sequelize.INTEGER,
          defaultValue: 0
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE
      }
    });
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('Tracks');
  }
};