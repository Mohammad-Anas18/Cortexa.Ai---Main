
import express from 'express';
import { SetupController } from '../controllers/setup.controller.js';

const router = express.Router();

// Roles
router.get('/roles', SetupController.getRoles);
router.post('/roles', SetupController.createRole);
router.put('/roles/:id', SetupController.updateRole);
router.delete('/roles/:id', SetupController.deleteRole);

// Positions
router.get('/positions', SetupController.getPositions);
router.post('/positions', SetupController.createPosition);
router.delete('/positions/:id', SetupController.deletePosition);

// Specialities
router.get('/specialities', SetupController.getSpecialities);
router.post('/specialities', SetupController.createSpeciality);
router.put('/specialities/:id', SetupController.updateSpeciality);
router.delete('/specialities/:id', SetupController.deleteSpeciality);

// SubSpecialities
router.get('/sub-specialities', SetupController.getSubSpecialities);
router.post('/sub-specialities', SetupController.createSubSpeciality);
router.put('/sub-specialities/:id', SetupController.updateSubSpeciality);
router.delete('/sub-specialities/:id', SetupController.deleteSubSpeciality);

export default router;
