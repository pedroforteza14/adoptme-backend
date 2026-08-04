import express from 'express';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';

import { swaggerSpec } from './config/swagger.js';
import usersRouter from './routes/users.router.js';
import petsRouter from './routes/pets.router.js';
import adoptionsRouter from './routes/adoption.router.js';
import sessionsRouter from './routes/sessions.router.js';
import mocksRouter from './routes/mocks.router.js';

/**
 * Construye la app de Express sin levantar el servidor ni conectar a Mongo.
 * Separar esto de server.js es lo que permite que los tests funcionales
 * monten la app contra una base en memoria con supertest.
 */
const createApp = () => {
    const app = express();

    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));
    app.use(cookieParser());

    // Endpoint de salud, usado por el HEALTHCHECK del contenedor
    app.get('/health', (req, res) => res.status(200).send({ status: 'success', uptime: process.uptime() }));

    // Documentación interactiva de la API
    app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
        customSiteTitle: 'AdoptMe API - Documentación'
    }));
    app.get('/api/docs.json', (req, res) => res.json(swaggerSpec));

    app.use('/api/users', usersRouter);
    app.use('/api/pets', petsRouter);
    app.use('/api/adoptions', adoptionsRouter);
    app.use('/api/sessions', sessionsRouter);
    app.use('/api/mocks', mocksRouter);

    // 404 para cualquier ruta no declarada
    app.use((req, res) => res.status(404).send({ status: 'error', error: 'Route not found' }));

    // Manejador de errores centralizado
    app.use((error, req, res, next) => {
        console.error(`[error] ${req.method} ${req.originalUrl} -> ${error.message}`);
        return res.status(500).send({ status: 'error', error: 'Internal server error' });
    });

    return app;
};

export default createApp;
