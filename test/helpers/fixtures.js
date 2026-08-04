import { faker } from '@faker-js/faker';
import userModel from '../../src/dao/models/User.js';
import petModel from '../../src/dao/models/Pet.js';
import adoptionModel from '../../src/dao/models/Adoption.js';

/**
 * Fakes de datos generados con faker. Se insertan directo por modelo
 * para no depender de los endpoints de alta al preparar cada escenario.
 */

export const createFakeUser = async (overrides = {}) => userModel.create({
    first_name: faker.person.firstName(),
    last_name: faker.person.lastName(),
    email: faker.internet.email().toLowerCase(),
    password: '$2b$10$fakeHashParaTestsNoSeUsaEnLogin000000000000000000000',
    role: 'user',
    pets: [],
    ...overrides
});

export const createFakePet = async (overrides = {}) => petModel.create({
    name: faker.animal.petName(),
    specie: faker.helpers.arrayElement(['dog', 'cat', 'bird']),
    birthDate: faker.date.past({ years: 8 }),
    adopted: false,
    ...overrides
});

export const createFakeAdoption = async (ownerId, petId) => adoptionModel.create({
    owner: ownerId,
    pet: petId
});

/** ObjectId válido en formato pero inexistente en la base. */
export const NON_EXISTENT_ID = '507f1f77bcf86cd799439011';

/** Id con formato inválido: no es un ObjectId de 24 caracteres hex. */
export const MALFORMED_ID = 'esto-no-es-un-objectid';
