import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

const User = sequelize.define(
  'User',
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING(100), allowNull: false },
    email: { type: DataTypes.STRING(255), allowNull: false, unique: true },
    password: { type: DataTypes.STRING(255), allowNull: false }, // hash bcrypt, BUKAN password asli
    role: {
      type: DataTypes.ENUM('admin', 'customer'),
      allowNull: false,
      defaultValue: 'customer',
    },
  },
  {
    tableName: 'users',
    updatedAt: false, // sesuai rancangan: users hanya punya created_at
    // SECURITY: kolom password tidak ikut query biasa. Kalau butuh (login), pakai User.unscoped().
    defaultScope: { attributes: { exclude: ['password'] } },
  },
);

// Sabuk pengaman kedua: kalau instance di-JSON-kan, password tidak pernah ikut.
User.prototype.toJSON = function toJSON() {
  const values = { ...this.get() };
  delete values.password;
  return values;
};

export default User;
