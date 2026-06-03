'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class SuspiciousUser extends Model {
        static associate(models) {
            SuspiciousUser.belongsTo(models.User, { foreignKey: 'user_id', as: 'User' });
        }
    }

    SuspiciousUser.init({
        user_id:     { type: DataTypes.INTEGER,      allowNull: false },
        reason:      { type: DataTypes.STRING(100),  allowNull: false },
        details:     { type: DataTypes.TEXT },
        is_resolved: { type: DataTypes.BOOLEAN,      allowNull: false, defaultValue: false },
        resolved_at: { type: DataTypes.DATE },
    }, {
        sequelize,
        modelName: 'SuspiciousUser',
    });

    return SuspiciousUser;
};
