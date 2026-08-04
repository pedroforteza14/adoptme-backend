import { fileURLToPath } from 'url';
import { dirname } from 'path';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export const createHash = async (password) => {
    const salts = await bcrypt.genSalt(10);
    return bcrypt.hash(password, salts);
};

export const passwordValidation = async (user, password) => bcrypt.compare(password, user.password);

/**
 * Valida que un string sea un ObjectId de Mongo bien formado.
 * Evita que un id basura llegue al driver y explote como error 500.
 */
export const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === String(id);

export default __dirname;
