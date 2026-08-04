import { usersService } from '../services/index.js';
import { isValidObjectId } from '../utils/index.js';
import UserDTO from '../dto/UserDTO.js';

const getAllUsers = async (req, res, next) => {
    try {
        const users = await usersService.getAll();
        return res.status(200).send({ status: 'success', payload: users });
    } catch (error) {
        return next(error);
    }
};

const getUser = async (req, res, next) => {
    try {
        const { uid } = req.params;
        if (!isValidObjectId(uid)) {
            return res.status(400).send({ status: 'error', error: 'Invalid user id format' });
        }

        const user = await usersService.getUserById(uid);
        if (!user) {
            return res.status(404).send({ status: 'error', error: 'User not found' });
        }

        return res.status(200).send({ status: 'success', payload: UserDTO.getUserResponseFrom(user) });
    } catch (error) {
        return next(error);
    }
};

const updateUser = async (req, res, next) => {
    try {
        const { uid } = req.params;
        if (!isValidObjectId(uid)) {
            return res.status(400).send({ status: 'error', error: 'Invalid user id format' });
        }

        const user = await usersService.getUserById(uid);
        if (!user) {
            return res.status(404).send({ status: 'error', error: 'User not found' });
        }

        const result = await usersService.update(uid, req.body);
        return res.status(200).send({ status: 'success', payload: result });
    } catch (error) {
        return next(error);
    }
};

const deleteUser = async (req, res, next) => {
    try {
        const { uid } = req.params;
        if (!isValidObjectId(uid)) {
            return res.status(400).send({ status: 'error', error: 'Invalid user id format' });
        }

        const user = await usersService.getUserById(uid);
        if (!user) {
            return res.status(404).send({ status: 'error', error: 'User not found' });
        }

        await usersService.delete(uid);
        return res.status(200).send({ status: 'success', message: 'User deleted' });
    } catch (error) {
        return next(error);
    }
};

export default {
    getAllUsers,
    getUser,
    updateUser,
    deleteUser
};
