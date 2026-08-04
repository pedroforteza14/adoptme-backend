import { petsService } from '../services/index.js';
import { isValidObjectId } from '../utils/index.js';
import PetDTO from '../dto/PetDTO.js';

const getAllPets = async (req, res, next) => {
    try {
        const pets = await petsService.getAll();
        return res.status(200).send({ status: 'success', payload: pets });
    } catch (error) {
        return next(error);
    }
};

const createPet = async (req, res, next) => {
    try {
        const { name, specie, birthDate } = req.body;
        if (!name || !specie || !birthDate) {
            return res.status(400).send({ status: 'error', error: 'Incomplete values' });
        }

        const pet = PetDTO.getPetInputFrom({ name, specie, birthDate });
        const result = await petsService.create(pet);
        return res.status(200).send({ status: 'success', payload: result });
    } catch (error) {
        return next(error);
    }
};

const updatePet = async (req, res, next) => {
    try {
        const { pid } = req.params;
        if (!isValidObjectId(pid)) {
            return res.status(400).send({ status: 'error', error: 'Invalid pet id format' });
        }

        const pet = await petsService.getPetById(pid);
        if (!pet) {
            return res.status(404).send({ status: 'error', error: 'Pet not found' });
        }

        const result = await petsService.update(pid, req.body);
        return res.status(200).send({ status: 'success', payload: result });
    } catch (error) {
        return next(error);
    }
};

const deletePet = async (req, res, next) => {
    try {
        const { pid } = req.params;
        if (!isValidObjectId(pid)) {
            return res.status(400).send({ status: 'error', error: 'Invalid pet id format' });
        }

        const pet = await petsService.getPetById(pid);
        if (!pet) {
            return res.status(404).send({ status: 'error', error: 'Pet not found' });
        }

        await petsService.delete(pid);
        return res.status(200).send({ status: 'success', message: 'Pet deleted' });
    } catch (error) {
        return next(error);
    }
};

export default {
    getAllPets,
    createPet,
    updatePet,
    deletePet
};
