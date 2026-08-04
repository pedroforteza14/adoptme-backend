import jwt from 'jsonwebtoken';
import { usersService } from '../services/index.js';
import { createHash, passwordValidation } from '../utils/index.js';
import UserDTO from '../dto/UserDTO.js';

const JWT_SECRET = process.env.JWT_SECRET || 'tokenSecretJWT';

const register = async (req, res, next) => {
    try {
        const { first_name, last_name, email, password } = req.body;
        if (!first_name || !last_name || !email || !password) {
            return res.status(400).send({ status: 'error', error: 'Incomplete values' });
        }

        const exists = await usersService.getUserByEmail(email);
        if (exists) {
            return res.status(400).send({ status: 'error', error: 'User already exists' });
        }

        const hashedPassword = await createHash(password);
        const user = await usersService.create({ first_name, last_name, email, password: hashedPassword });

        return res.status(201).send({ status: 'success', payload: user._id });
    } catch (error) {
        return next(error);
    }
};

const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).send({ status: 'error', error: 'Incomplete values' });
        }

        const user = await usersService.getUserByEmail(email);
        if (!user) {
            return res.status(404).send({ status: 'error', error: 'User does not exist' });
        }

        const isValidPassword = await passwordValidation(user, password);
        if (!isValidPassword) {
            return res.status(400).send({ status: 'error', error: 'Incorrect password' });
        }

        const token = jwt.sign(UserDTO.getUserTokenFrom(user), JWT_SECRET, { expiresIn: '1h' });

        return res
            .cookie('coderCookie', token, { maxAge: 3600000, httpOnly: true })
            .send({ status: 'success', message: 'Logged in' });
    } catch (error) {
        return next(error);
    }
};

const current = async (req, res) => {
    const cookie = req.cookies?.coderCookie;
    if (!cookie) {
        return res.status(401).send({ status: 'error', error: 'No active session' });
    }

    try {
        const user = jwt.verify(cookie, JWT_SECRET);
        return res.send({ status: 'success', payload: user });
    } catch {
        return res.status(401).send({ status: 'error', error: 'Invalid token' });
    }
};

const logout = async (req, res) => res
    .clearCookie('coderCookie')
    .send({ status: 'success', message: 'Logged out' });

export default {
    register,
    login,
    current,
    logout
};
