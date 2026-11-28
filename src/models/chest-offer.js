module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'ChestOffer',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      answer_id: { type: DataTypes.INTEGER, allowNull: false, unique: true },
      player_id: { type: DataTypes.INTEGER, allowNull: false },
      status: { type: DataTypes.STRING(50), allowNull: false, defaultValue: 'PENDING' },
      picked_slot: { type: DataTypes.INTEGER, allowNull: true },
      created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
      opened_at: { type: DataTypes.DATE, allowNull: true },
    },
    { tableName: 'chest_offers', timestamps: false }
  );
