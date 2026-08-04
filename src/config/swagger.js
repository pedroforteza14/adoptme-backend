import path from 'path';
import { fileURLToPath } from 'url';
import swaggerJsdoc from 'swagger-jsdoc';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const options = {
    definition: {
        openapi: '3.0.3',
        info: {
            title: 'AdoptMe API',
            version: '1.0.0',
            description: 'API REST de adopción de mascotas. Proyecto final de Backend: testing funcional y dockerización.'
        },
        servers: [
            { url: 'http://localhost:8080', description: 'Entorno local / contenedor Docker' }
        ],
        tags: [
            { name: 'Adoptions', description: 'Endpoints del router evaluado: adoption.router.js' },
            { name: 'Users', description: 'Gestión de usuarios' },
            { name: 'Pets', description: 'Gestión de mascotas' },
            { name: 'Mocks', description: 'Generación de datos de prueba' }
        ]
    },
    // Ruta absoluta: el spec se arma igual desde la raíz del proyecto o desde /app en el contenedor.
    apis: [path.join(__dirname, '../docs/*.yaml')]
};

export const swaggerSpec = swaggerJsdoc(options);
