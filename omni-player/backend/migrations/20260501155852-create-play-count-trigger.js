'use strict';

module.exports = {
    async up (queryInterface, Sequelize) {
        // 1. Create the Stored Procedure (Function)
        await queryInterface.sequelize.query(`
      CREATE OR REPLACE FUNCTION increment_track_plays()
      RETURNS TRIGGER AS $$
      BEGIN
        UPDATE "Tracks"
        SET total_plays = total_plays + 1,
            "updatedAt" = NOW()
        WHERE id = NEW.track_id;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `);

        // 2. Create the Trigger that calls the Function
        await queryInterface.sequelize.query(`
      CREATE TRIGGER after_play_event_insert
      AFTER INSERT ON "PlayEvents"
      FOR EACH ROW
      EXECUTE FUNCTION increment_track_plays();
    `);
    },

    async down (queryInterface, Sequelize) {
        // This allows us to undo the migration if we ever need to
        await queryInterface.sequelize.query(`
      DROP TRIGGER IF EXISTS after_play_event_insert ON "PlayEvents";
    `);
        await queryInterface.sequelize.query(`
      DROP FUNCTION IF EXISTS increment_track_plays();
    `);
    }
};