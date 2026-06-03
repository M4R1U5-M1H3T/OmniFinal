'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Track extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
        Track.belongsTo(models.Album, { foreignKey: 'album_id' });
        Track.hasMany(models.PlayEvent, { foreignKey: 'track_id' });
    }
  }
  Track.init({
    title: DataTypes.STRING,
    album_id: DataTypes.INTEGER,
    genre: DataTypes.STRING,
    duration: DataTypes.INTEGER,
    bitrate: DataTypes.STRING,
    source: DataTypes.STRING,
    about: DataTypes.TEXT,
    total_plays: DataTypes.INTEGER
  }, {
    sequelize,
    modelName: 'Track',
  });
  return Track;
};