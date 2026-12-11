import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

const Payment = sequelize.define(
  'Payment',
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    // rental_id dibuat otomatis oleh relasi di models/index.js
    amount: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      get() {
        return Number(this.getDataValue('amount'));
      },
    },
    method: { type: DataTypes.ENUM('cash', 'transfer', 'ewallet'), allowNull: false },
    status: {
      type: DataTypes.ENUM('unpaid', 'paid', 'refunded'),
      allowNull: false,
      defaultValue: 'unpaid',
    },
    paid_at: { type: DataTypes.DATE, allowNull: true },
  },
  { tableName: 'payments' },
);

export default Payment;
