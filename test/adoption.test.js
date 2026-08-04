import { expect } from 'chai';
import supertest from 'supertest';
import mongoose from 'mongoose';

import createApp from '../src/app.js';
import { adoptionsService, petsService, usersService } from '../src/services/index.js';
import { connectTestDB, clearTestDB, closeTestDB } from './helpers/db.js';
import {
    createFakeUser,
    createFakePet,
    createFakeAdoption,
    NON_EXISTENT_ID,
    MALFORMED_ID
} from './helpers/fixtures.js';

const requester = supertest(createApp());

describe('Tests funcionales - adoption.router.js', function () {
    before(async function () {
        await connectTestDB();
    });

    after(async function () {
        await closeTestDB();
    });

    beforeEach(async function () {
        await clearTestDB();
    });

    // ------------------------------------------------------------------
    // GET /api/adoptions
    // ------------------------------------------------------------------
    describe('GET /api/adoptions', function () {
        it('devuelve 200 y un payload vacío cuando no hay adopciones cargadas', async function () {
            const { statusCode, body } = await requester.get('/api/adoptions');

            expect(statusCode).to.equal(200);
            expect(body.status).to.equal('success');
            expect(body.payload).to.be.an('array').that.is.empty;
        });

        it('devuelve 200 y todas las adopciones existentes', async function () {
            const user = await createFakeUser();
            const petA = await createFakePet();
            const petB = await createFakePet();
            await createFakeAdoption(user._id, petA._id);
            await createFakeAdoption(user._id, petB._id);

            const { statusCode, body } = await requester.get('/api/adoptions');

            expect(statusCode).to.equal(200);
            expect(body.payload).to.have.lengthOf(2);
        });

        it('cada adopción expone owner, pet y su propio _id', async function () {
            const user = await createFakeUser();
            const pet = await createFakePet();
            await createFakeAdoption(user._id, pet._id);

            const { body } = await requester.get('/api/adoptions');
            const [adoption] = body.payload;

            expect(adoption).to.have.property('_id');
            expect(adoption).to.have.property('owner', String(user._id));
            expect(adoption).to.have.property('pet', String(pet._id));
        });

        it('responde JSON con la forma { status, payload }', async function () {
            const response = await requester.get('/api/adoptions');

            expect(response.headers['content-type']).to.match(/application\/json/);
            expect(response.body).to.have.all.keys('status', 'payload');
        });
    });

    // ------------------------------------------------------------------
    // GET /api/adoptions/:aid
    // ------------------------------------------------------------------
    describe('GET /api/adoptions/:aid', function () {
        it('devuelve 200 y la adopción solicitada cuando el id existe', async function () {
            const user = await createFakeUser();
            const pet = await createFakePet();
            const adoption = await createFakeAdoption(user._id, pet._id);

            const { statusCode, body } = await requester.get(`/api/adoptions/${adoption._id}`);

            expect(statusCode).to.equal(200);
            expect(body.status).to.equal('success');
            expect(body.payload._id).to.equal(String(adoption._id));
            expect(body.payload.owner).to.equal(String(user._id));
            expect(body.payload.pet).to.equal(String(pet._id));
        });

        it('devuelve 404 si el id tiene formato válido pero no existe en la base', async function () {
            const { statusCode, body } = await requester.get(`/api/adoptions/${NON_EXISTENT_ID}`);

            expect(statusCode).to.equal(404);
            expect(body.status).to.equal('error');
            expect(body.error).to.equal('Adoption not found');
        });

        it('devuelve 400 si el id está mal formado', async function () {
            const { statusCode, body } = await requester.get(`/api/adoptions/${MALFORMED_ID}`);

            expect(statusCode).to.equal(400);
            expect(body.error).to.equal('Invalid adoption id format');
        });

        it('no devuelve una adopción distinta a la solicitada', async function () {
            const user = await createFakeUser();
            const petA = await createFakePet();
            const petB = await createFakePet();
            const adoptionA = await createFakeAdoption(user._id, petA._id);
            await createFakeAdoption(user._id, petB._id);

            const { body } = await requester.get(`/api/adoptions/${adoptionA._id}`);

            expect(body.payload.pet).to.equal(String(petA._id));
            expect(body.payload.pet).to.not.equal(String(petB._id));
        });
    });

    // ------------------------------------------------------------------
    // POST /api/adoptions/:uid/:pid
    // ------------------------------------------------------------------
    describe('POST /api/adoptions/:uid/:pid', function () {
        it('devuelve 200 y crea la adopción cuando usuario y mascota existen', async function () {
            const user = await createFakeUser();
            const pet = await createFakePet();

            const { statusCode, body } = await requester.post(`/api/adoptions/${user._id}/${pet._id}`);

            expect(statusCode).to.equal(200);
            expect(body.status).to.equal('success');
            expect(body.message).to.equal('Pet adopted');
            expect(body.payload).to.have.property('_id');
        });

        it('persiste la adopción en la base', async function () {
            const user = await createFakeUser();
            const pet = await createFakePet();

            await requester.post(`/api/adoptions/${user._id}/${pet._id}`);
            const adoptions = await adoptionsService.getAll();

            expect(adoptions).to.have.lengthOf(1);
            expect(String(adoptions[0].owner)).to.equal(String(user._id));
            expect(String(adoptions[0].pet)).to.equal(String(pet._id));
        });

        it('marca la mascota como adoptada y le asigna el nuevo dueño', async function () {
            const user = await createFakeUser();
            const pet = await createFakePet();

            await requester.post(`/api/adoptions/${user._id}/${pet._id}`);
            const updatedPet = await petsService.getPetById(pet._id);

            expect(updatedPet.adopted).to.equal(true);
            expect(String(updatedPet.owner)).to.equal(String(user._id));
        });

        it('agrega la mascota al array pets del usuario', async function () {
            const user = await createFakeUser();
            const pet = await createFakePet();

            await requester.post(`/api/adoptions/${user._id}/${pet._id}`);
            const updatedUser = await usersService.getUserById(user._id);

            expect(updatedUser.pets).to.have.lengthOf(1);
            expect(String(updatedUser.pets[0]._id)).to.equal(String(pet._id));
        });

        it('devuelve 404 si el usuario no existe', async function () {
            const pet = await createFakePet();

            const { statusCode, body } = await requester.post(`/api/adoptions/${NON_EXISTENT_ID}/${pet._id}`);

            expect(statusCode).to.equal(404);
            expect(body.error).to.equal('User not found');
        });

        it('devuelve 404 si la mascota no existe', async function () {
            const user = await createFakeUser();

            const { statusCode, body } = await requester.post(`/api/adoptions/${user._id}/${NON_EXISTENT_ID}`);

            expect(statusCode).to.equal(404);
            expect(body.error).to.equal('Pet not found');
        });

        it('devuelve 400 si el id de usuario está mal formado', async function () {
            const pet = await createFakePet();

            const { statusCode, body } = await requester.post(`/api/adoptions/${MALFORMED_ID}/${pet._id}`);

            expect(statusCode).to.equal(400);
            expect(body.error).to.equal('Invalid user id format');
        });

        it('devuelve 400 si el id de mascota está mal formado', async function () {
            const user = await createFakeUser();

            const { statusCode, body } = await requester.post(`/api/adoptions/${user._id}/${MALFORMED_ID}`);

            expect(statusCode).to.equal(400);
            expect(body.error).to.equal('Invalid pet id format');
        });

        it('devuelve 400 si la mascota ya fue adoptada', async function () {
            const user = await createFakeUser();
            const pet = await createFakePet({ adopted: true });

            const { statusCode, body } = await requester.post(`/api/adoptions/${user._id}/${pet._id}`);

            expect(statusCode).to.equal(400);
            expect(body.error).to.equal('Pet is already adopted');
        });

        it('no crea registros de adopción cuando la validación falla', async function () {
            const user = await createFakeUser();

            await requester.post(`/api/adoptions/${user._id}/${NON_EXISTENT_ID}`);
            const adoptions = await adoptionsService.getAll();

            expect(adoptions).to.be.an('array').that.is.empty;
        });

        it('impide adoptar dos veces la misma mascota', async function () {
            const userA = await createFakeUser();
            const userB = await createFakeUser();
            const pet = await createFakePet();

            const first = await requester.post(`/api/adoptions/${userA._id}/${pet._id}`);
            const second = await requester.post(`/api/adoptions/${userB._id}/${pet._id}`);

            expect(first.statusCode).to.equal(200);
            expect(second.statusCode).to.equal(400);
            expect(second.body.error).to.equal('Pet is already adopted');
        });
    });

    // ------------------------------------------------------------------
    // Aislamiento de dependencias: se reemplazan métodos del service por
    // mocks para forzar fallas que no se pueden reproducir con datos reales.
    // ------------------------------------------------------------------
    describe('Manejo de errores con dependencias mockeadas', function () {
        it('devuelve 500 si el service falla al listar adopciones', async function () {
            const original = adoptionsService.getAll;
            adoptionsService.getAll = async () => {
                throw new Error('Fallo simulado de base de datos');
            };

            try {
                const { statusCode, body } = await requester.get('/api/adoptions');

                expect(statusCode).to.equal(500);
                expect(body.status).to.equal('error');
                expect(body.error).to.equal('Internal server error');
            } finally {
                adoptionsService.getAll = original;
            }
        });

        it('devuelve 500 si el service falla al crear la adopción', async function () {
            const user = await createFakeUser();
            const pet = await createFakePet();

            const original = adoptionsService.create;
            adoptionsService.create = async () => {
                throw new Error('Fallo simulado al insertar');
            };

            try {
                const { statusCode, body } = await requester.post(`/api/adoptions/${user._id}/${pet._id}`);

                expect(statusCode).to.equal(500);
                expect(body.error).to.equal('Internal server error');
            } finally {
                adoptionsService.create = original;
            }
        });

        it('consulta el usuario y la mascota exactamente una vez por alta', async function () {
            const user = await createFakeUser();
            const pet = await createFakePet();

            const originalGetUser = usersService.getUserById;
            const originalGetPet = petsService.getPetById;
            let userCalls = 0;
            let petCalls = 0;

            usersService.getUserById = async (id) => {
                userCalls += 1;
                return originalGetUser.call(usersService, id);
            };
            petsService.getPetById = async (id) => {
                petCalls += 1;
                return originalGetPet.call(petsService, id);
            };

            try {
                await requester.post(`/api/adoptions/${user._id}/${pet._id}`);

                expect(userCalls).to.equal(1);
                expect(petCalls).to.equal(1);
            } finally {
                usersService.getUserById = originalGetUser;
                petsService.getPetById = originalGetPet;
            }
        });
    });

    // ------------------------------------------------------------------
    // Rutas no declaradas dentro del router
    // ------------------------------------------------------------------
    describe('Rutas no soportadas', function () {
        it('devuelve 404 ante una ruta inexistente bajo /api/adoptions', async function () {
            const { statusCode, body } = await requester.delete(`/api/adoptions/${new mongoose.Types.ObjectId()}`);

            expect(statusCode).to.equal(404);
            expect(body.error).to.equal('Route not found');
        });
    });
});
