'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class ActivityLog extends Model {
        static associate(models) {
            ActivityLog.belongsTo(models.User, { foreignKey: 'user_id', as: 'User' });
        }
    }

    ActivityLog.init({
        user_id:    { type: DataTypes.INTEGER,     allowNull: false },
        role_name:  { type: DataTypes.STRING(20),  allowNull: false },
        action:     { type: DataTypes.STRING(100), allowNull: false },
        metadata:   { type: DataTypes.TEXT },
        ip_address: { type: DataTypes.STRING(45) },
    }, {
        sequelize,
        modelName: 'ActivityLog',
    });

    return ActivityLog;
};
