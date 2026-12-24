import { Router } from 'express';
import { getHealth } from '../controllers/healthController.js';
import { getPublicBranding, getDynamicManifest } from '../controllers/manifestController.js';
import { login, getMe } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import {
  getBootstrapState,
  syncFullState,
  resetAndReseed,
} from '../controllers/stateController.js';
import {
  categoryCtrl,
  commonItemCtrl,
  uniformTypeCtrl,
  sizeCtrl,
  planCtrl,
  noteCtrl,
  roleCtrl,
  userCtrl,
  arrivalCtrl,
  manualEditCtrl,
  issueCtrl,
  activityLogCtrl,
  assignIssueId,
  getCategoryMappings,
  updateCategoryMapping,
  listStockOpening,
  applyManualStockEdit,
  getSettings,
  updateSettings,
} from '../controllers/resourceController.js';

const router = Router();

// Health & Public Branding / PWA Manifest
router.get('/health', getHealth);
router.get('/public-branding', getPublicBranding);
router.get('/manifest.webmanifest', getDynamicManifest);

// Auth
router.post('/auth/login', login);
router.get('/auth/me', protect, getMe);

// Full state bootstrap / sync / reset (connects seamlessly to frontend AppContext)
router.get('/bootstrap', getBootstrapState);
router.put('/state/sync', syncFullState);
router.post('/state/reset', resetAndReseed);

// Helper to mount standard REST CRUD routes
const mountCrud = (path, ctrl) => {
  router.get(path, ctrl.list);
  router.post(path, ctrl.create);
  router.put(`${path}/:id`, ctrl.update);
  router.delete(`${path}/:id`, ctrl.remove);
};

mountCrud('/categories', categoryCtrl);
mountCrud('/common-items', commonItemCtrl);
mountCrud('/uniform-types', uniformTypeCtrl);
mountCrud('/sizes', sizeCtrl);
mountCrud('/plans', planCtrl);
mountCrud('/notes', noteCtrl);
mountCrud('/roles', roleCtrl);
mountCrud('/users', userCtrl);
mountCrud('/issues', issueCtrl);
mountCrud('/stock/arrivals', arrivalCtrl);
mountCrud('/stock/manual-edits', manualEditCtrl);
mountCrud('/activity-logs', activityLogCtrl);

// Specialized routes
router.patch('/issues/:id/assign-id', assignIssueId);
router.get('/category-mappings', getCategoryMappings);
router.put('/category-mappings/:categoryId', updateCategoryMapping);
router.get('/stock/opening', listStockOpening);
router.post('/stock/edit', applyManualStockEdit);
router.get('/settings', getSettings);
router.put('/settings', updateSettings);

export default router;
