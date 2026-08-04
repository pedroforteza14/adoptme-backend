import { faker } from '@faker-js/faker';
import bcrypt from 'bcryptjs';

// Hash fijo de "coder123" precalculado: evita recalcular bcrypt por cada usuario mockeado.
const DEFAULT_PASSWORD_HASH = bcrypt.hashSync('coder123', 10);

export const generateMockUser = () => ({
    first_name: faker.person.firstName(),
    last_name: faker.person.lastName(),
    email: faker.internet.email().toLowerCase(),
    password: DEFAULT_PASSWORD_HASH,
    role: faker.helpers.arrayElement(['user', 'admin']),
    pets: []
});

export const generateMockPet = () => ({
    name: faker.animal.petName(),
    specie: faker.helpers.arrayElement(['dog', 'cat', 'bird', 'rabbit']),
    birthDate: faker.date.past({ years: 10 }),
    adopted: false,
    image: faker.image.urlLoremFlickr({ category: 'animals' })
});

export const generateMockUsers = (quantity) => Array.from({ length: quantity }, generateMockUser);

export const generateMockPets = (quantity) => Array.from({ length: quantity }, generateMockPet);
