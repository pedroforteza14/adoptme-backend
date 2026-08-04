import { Router } from 'express';
import { generateMockUsers, generateMockPets } from '../utils/mocking.js';
import { usersService, petsService } from '../services/index.js';

const router = Router();

// Genera usuarios en memoria, sin persistir
router.get('/mockingusers', (req, res) => {
    const quantity = Number(req.query.quantity ?? 50);
    if (!Number.isInteger(quantity) || quantity < 1) {
        return res.status(400).send({ status: 'error', error: 'Invalid quantity' });
    }
    return res.send({ status: 'success', payload: generateMockUsers(quantity) });
});

// Genera mascotas en memoria, sin persistir
router.get('/mockingpets', (req, res) => {
    const quantity = Number(req.query.quantity ?? 50);
    if (!Number.isInteger(quantity) || quantity < 1) {
        return res.status(400).send({ status: 'error', error: 'Invalid quantity' });
    }
    return res.send({ status: 'success', payload: generateMockPets(quantity) });
});

// Persiste en la base la cantidad de usuarios y mascotas indicada
router.post('/generateData', async (req, res, next) => {
    try {
        const { users = 0, pets = 0 } = req.body;
        if (!Number.isInteger(users) || !Number.isInteger(pets) || users < 0 || pets < 0) {
            return res.status(400).send({ status: 'error', error: 'Invalid values' });
        }

        const createdUsers = await Promise.all(generateMockUsers(users).map((u) => usersService.create(u)));
        const createdPets = await Promise.all(generateMockPets(pets).map((p) => petsService.create(p)));

        return res.send({
            status: 'success',
            message: `Inserted ${createdUsers.length} users and ${createdPets.length} pets`
        });
    } catch (error) {
        return next(error);
    }
});

export default router;
