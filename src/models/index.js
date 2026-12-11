import { sequelize } from '../config/database.js';
import Category from './category.model.js';
import User from './user.model.js';
import Vehicle from './vehicle.model.js';
import Rental from './rental.model.js';
import Payment from './payment.model.js';
import SecurityLog from './security-log.model.js';
import RefreshToken from './refresh-token.model.js';

/**
 * Semua relasi didefinisikan di SINI (satu tempat) supaya mudah dibaca.
 * RESTRICT = data induk tidak boleh dihapus kalau masih punya anak (aman untuk histori transaksi).
 */
const fk = (name, allowNull = false) => ({ name, allowNull });

// category 1-N vehicle
Category.hasMany(Vehicle, { foreignKey: fk('category_id'), as: 'vehicles', onDelete: 'RESTRICT' });
Vehicle.belongsTo(Category, { foreignKey: fk('category_id'), as: 'category' });

// user 1-N rental
User.hasMany(Rental, { foreignKey: fk('user_id'), as: 'rentals', onDelete: 'RESTRICT' });
Rental.belongsTo(User, { foreignKey: fk('user_id'), as: 'user' });

// vehicle 1-N rental
Vehicle.hasMany(Rental, { foreignKey: fk('vehicle_id'), as: 'rentals', onDelete: 'RESTRICT' });
Rental.belongsTo(Vehicle, { foreignKey: fk('vehicle_id'), as: 'vehicle' });

// rental 1-N payment
Rental.hasMany(Payment, { foreignKey: fk('rental_id'), as: 'payments', onDelete: 'RESTRICT' });
Payment.belongsTo(Rental, { foreignKey: fk('rental_id'), as: 'rental' });

// user 1-N refresh_token (user dihapus -> sesinya ikut hilang)
User.hasMany(RefreshToken, { foreignKey: fk('user_id'), as: 'refresh_tokens', onDelete: 'CASCADE' });
RefreshToken.belongsTo(User, { foreignKey: fk('user_id'), as: 'user' });

// user 1-N security_log (nullable: login gagal dari email tak dikenal tidak punya user)
User.hasMany(SecurityLog, { foreignKey: fk('user_id', true), as: 'security_logs', onDelete: 'SET NULL' });
SecurityLog.belongsTo(User, { foreignKey: fk('user_id', true), as: 'user' });

export { sequelize, Category, User, Vehicle, Rental, Payment, SecurityLog, RefreshToken };
