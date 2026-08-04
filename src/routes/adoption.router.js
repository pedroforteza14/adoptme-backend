import { Router } from 'express';
import adoptionsController from '../controllers/adoptions.controller.js';

const router = Router();

// Listado completo de adopciones
router.get('/', adoptionsController.getAllAdoptions);

// Detalle de una adopción por id
router.get('/:aid', adoptionsController.getAdoption);

// Alta de una adopción: el usuario uid adopta la mascota pid
router.post('/:uid/:pid', adoptionsController.createAdoption);

export default router;
