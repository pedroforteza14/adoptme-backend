import { adoptionsService, petsService, usersService } from '../services/index.js';
import { isValidObjectId } from '../utils/index.js';

/**
 * GET /api/adoptions
 * Devuelve el listado completo de adopciones registradas.
 */
const getAllAdoptions = async (req, res, next) => {
    try {
        const result = await adoptionsService.getAll();
        return res.status(200).send({ status: 'success', payload: result });
    } catch (error) {
        return next(error);
    }
};

/**
 * GET /api/adoptions/:aid
 * Devuelve una adopción puntual por su id.
 */
const getAdoption = async (req, res, next) => {
    try {
        const { aid } = req.params;

        if (!isValidObjectId(aid)) {
            return res.status(400).send({ status: 'error', error: 'Invalid adoption id format' });
        }

        const adoption = await adoptionsService.getBy({ _id: aid });
        if (!adoption) {
            return res.status(404).send({ status: 'error', error: 'Adoption not found' });
        }

        return res.status(200).send({ status: 'success', payload: adoption });
    } catch (error) {
        return next(error);
    }
};

/**
 * POST /api/adoptions/:uid/:pid
 * Registra la adopción de una mascota por parte de un usuario.
 * Efectos: agrega la mascota al usuario, marca la mascota como adoptada
 * con su nuevo dueño, y persiste el registro de adopción.
 */
const createAdoption = async (req, res, next) => {
    try {
        const { uid, pid } = req.params;

        if (!isValidObjectId(uid)) {
            return res.status(400).send({ status: 'error', error: 'Invalid user id format' });
        }
        if (!isValidObjectId(pid)) {
            return res.status(400).send({ status: 'error', error: 'Invalid pet id format' });
        }

        const user = await usersService.getUserById(uid);
        if (!user) {
            return res.status(404).send({ status: 'error', error: 'User not found' });
        }

        const pet = await petsService.getPetById(pid);
        if (!pet) {
            return res.status(404).send({ status: 'error', error: 'Pet not found' });
        }

        if (pet.adopted) {
            return res.status(400).send({ status: 'error', error: 'Pet is already adopted' });
        }

        user.pets.push({ _id: pet._id });
        await usersService.update(user._id, { pets: user.pets });
        await petsService.update(pet._id, { adopted: true, owner: user._id });
        const adoption = await adoptionsService.create({ owner: user._id, pet: pet._id });

        return res.status(200).send({ status: 'success', message: 'Pet adopted', payload: adoption });
    } catch (error) {
        return next(error);
    }
};

export default {
    createAdoption,
    getAllAdoptions,
    getAdoption
};
