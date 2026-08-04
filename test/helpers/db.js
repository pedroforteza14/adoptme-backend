import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongoServer;

/**
 * Levanta una instancia de MongoDB en memoria y conecta mongoose a ella.
 * Esto aísla los tests de cualquier base real: no hay dependencia de Atlas,
 * de un Mongo local ni de datos previos.
 */
export const connectTestDB = async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri(), { dbName: 'adoptme_test' });
};

/** Borra todas las colecciones para que cada test arranque de cero. */
export const clearTestDB = async () => {
    const { collections } = mongoose.connection;
    await Promise.all(Object.values(collections).map((collection) => collection.deleteMany({})));
};

/** Cierra la conexión y apaga el servidor en memoria. */
export const closeTestDB = async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    await mongoServer.stop();
};
