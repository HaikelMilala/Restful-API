import { Sequelize } from 'sequelize';
import { env } from './env.js';

export const sequelize = new Sequelize(env.db.name, env.db.user, env.db.password, {
  host: env.db.host,
  port: env.db.port,
  dialect: 'mysql',
  timezone: env.db.timezone,
  logging: false, // ganti ke console.log kalau mau lihat query SQL saat debugging
  pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
  define: {
    underscored: true, // createdAt -> kolom created_at, userId -> user_id
    freezeTableName: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
});

export async function connectDatabase() {
  await sequelize.authenticate();
}
