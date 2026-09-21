import { Router } from 'express';
import {
  listRolesController,
  getRoleByIdController,
  createRoleController,
  updateRoleController,
  deleteRoleController,
  getPermissionsController,
  assignUserRoleController,
} from './role.controller';
import { authenticate, authorizeRoles } from '../../middlewares';

const router = Router();

// Allow public/authenticated listing of available roles for dropdowns and forms
router.get('/', listRolesController);
router.get('/permissions', getPermissionsController);
router.get('/:id', getRoleByIdController);

// Protected management routes for Admins / Privileged roles
router.use(authenticate, authorizeRoles('admin'));

router.post('/', createRoleController);
router.put('/:id', updateRoleController);
router.delete('/:id', deleteRoleController);
router.post('/users/:userId/assign', assignUserRoleController);

export const roleRoutes = router;
