import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

const Vehicle = sequelize.define(
  'Vehicle',
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    // category_id dibuat otomatis oleh relasi di models/index.js
    brand: { type: DataTypes.STRING(50), allowNull: false },
    model: { type: DataTypes.STRING(50), allowNull: false },
    plate_number: { type: DataTypes.STRING(15), allowNull: false, unique: true },
    year: { type: DataTypes.SMALLINT, allowNull: false },
    // DECIMAL dikembalikan MySQL sebagai string, getter ini mengubahnya jadi number.
    price_per_day: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      get() {
        return Number(this.getDataValue('price_per_day'));
      },
    },
    status: {
      type: DataTypes.ENUM('available', 'rented', 'maintenance'),
      allowNull: false,
      defaultValue: 'available',
    },
  },
  { tableName: 'vehicles' },
);

export default Vehicle;
