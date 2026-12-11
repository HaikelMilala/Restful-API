import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

const RefreshToken = sequelize.define(
  'RefreshToken',
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    // user_id dibuat otomatis oleh relasi di models/index.js
    token: { type: DataTypes.CHAR(64), allowNull: false, unique: true }, // SHA-256 hex, bukan token asli
    expires_at: { type: DataTypes.DATE, allowNull: false },
  },
  { tableName: 'refresh_tokens', timestamps: false },
);

export default RefreshToken;
