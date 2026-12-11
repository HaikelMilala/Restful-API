import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

const SecurityLog = sequelize.define(
  'SecurityLog',
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    event_type: { type: DataTypes.STRING(50), allowNull: false },
    // user_id (nullable) dibuat otomatis oleh relasi di models/index.js
    // USULAN TAMBAHAN SKEMA: email/target yang dicoba. Perlu supaya brute force ke email
    // yang TIDAK terdaftar tetap bisa dideteksi (tanpa ini kita cuma bisa hitung per IP).
    identifier: { type: DataTypes.STRING(255), allowNull: true },
    ip_address: { type: DataTypes.STRING(45), allowNull: true },
    user_agent: { type: DataTypes.STRING(255), allowNull: true },
  },
  {
    tableName: 'security_logs',
    updatedAt: false, // log itu append-only, tidak pernah di-update
    indexes: [
      { name: 'idx_security_logs_event_identifier', fields: ['event_type', 'identifier', 'created_at'] },
      { name: 'idx_security_logs_event_ip', fields: ['event_type', 'ip_address', 'created_at'] },
    ],
  },
);

export default SecurityLog;
