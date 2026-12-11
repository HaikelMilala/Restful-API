import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

const moneyColumn = (field, defaultValue) => ({
  type: DataTypes.DECIMAL(12, 2),
  allowNull: false,
  ...(defaultValue !== undefined && { defaultValue }),
  get() {
    return Number(this.getDataValue(field));
  },
});

const Rental = sequelize.define(
  'Rental',
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    // user_id dan vehicle_id dibuat otomatis oleh relasi di models/index.js
    start_date: { type: DataTypes.DATEONLY, allowNull: false },
    end_date: { type: DataTypes.DATEONLY, allowNull: false },
    returned_at: { type: DataTypes.DATE, allowNull: true },
    total_price: moneyColumn('total_price'),
    late_fee: moneyColumn('late_fee', 0),
    status: {
      type: DataTypes.ENUM('pending', 'active', 'returned', 'cancelled'),
      allowNull: false,
      defaultValue: 'pending',
    },
  },
  {
    tableName: 'rentals',
    // Mempercepat query cek bentrok jadwal
    indexes: [{ name: 'idx_rentals_vehicle_dates', fields: ['vehicle_id', 'start_date', 'end_date'] }],
  },
);

export default Rental;
