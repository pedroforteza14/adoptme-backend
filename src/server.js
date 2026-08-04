import 'dotenv/config';
import mongoose from 'mongoose';
import createApp from './app.js';

const PORT = process.env.PORT || 8080;
const MONGO_URL = process.env.MONGO_URL || 'mongodb://localhost:27017/adoptme';

const start = async () => {
    try {
        await mongoose.connect(MONGO_URL);
        console.log('[server] Conectado a MongoDB');
    } catch (error) {
        console.error(`[server] No se pudo conectar a MongoDB: ${error.message}`);
        process.exit(1);
    }

    const app = createApp();
    const server = app.listen(PORT, '0.0.0.0', () => {
        console.log(`[server] Escuchando en el puerto ${PORT}`);
    });

    // Cierre ordenado: Docker manda SIGTERM al frenar el contenedor
    const shutdown = async (signal) => {
        console.log(`[server] ${signal} recibido, cerrando...`);
        server.close(async () => {
            await mongoose.disconnect();
            process.exit(0);
        });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
};

start();
