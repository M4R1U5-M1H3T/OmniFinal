'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Album extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
        Album.belongsTo(models.Artist, { foreignKey: 'artist_id' });
        Album.hasMany(models.Track, { foreignKey: 'album_id' });
    }
  }
  Album.init({
    title: DataTypes.STRING,
    artist_id: DataTypes.INTEGER
  }, {
    sequelize,
    modelName: 'Album',
  });
  return Album;
};