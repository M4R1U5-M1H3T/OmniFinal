'use strict';

const { Track, Sequelize } = require('../../models');

/**
 * Count tracks per genre using Database Grouping.
 * Fulfills "BASIC STATISTICS" requirement.
 */
async function getGenreStatistics() {
    try {
        const stats = await Track.findAll({
            attributes: [
                'genre',
                [Sequelize.fn('COUNT', Sequelize.col('id')), 'trackCount']
            ],
            group: ['genre'],
            order: [[Sequelize.literal('"trackCount"'), 'DESC']],
            raw: true
        });

        // Clean up "Unknown" genres if any are empty strings
        return stats.map(s => ({
            genre: s.genre || 'Unknown',
            trackCount: parseInt(s.trackCount, 10)
        }));
    } catch (error) {
        console.error("DB Error in getGenreStatistics:", error);
        throw error;
    }
}

/**
 * Aggregate recorded play events per genre using our total_plays column.
 * Fulfills "BASIC STATISTICS" requirement.
 */
async function getPlayStatistics() {
    try {
        const stats = await Track.findAll({
            attributes: [
                'genre',
                [Sequelize.fn('SUM', Sequelize.col('total_plays')), 'plays']
            ],
            group: ['genre'],
            order: [[Sequelize.literal('plays'), 'DESC']],
            raw: true
        });

        return stats.map(s => ({
            genre: s.genre || 'Unknown',
            plays: parseInt(s.plays || 0, 10)
        }));
    } catch (error) {
        console.error("DB Error in getPlayStatistics:", error);
        throw error;
    }
}

// Note: recordPlay was moved to tracks.service to keep Track-related logic together.
module.exports = { getGenreStatistics, getPlayStatistics };