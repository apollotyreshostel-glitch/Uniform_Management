import { Router } from 'express';
import { getHealth } from '../controllers/healthController.js';

const router = Router();

router.get('/health', getHealth);

// Phase 2 planned route mounts:
// router.use('/auth', authRoutes);
// router.use('/categories', categoryRoutes);
// router.use('/uniforms', uniformRoutes);
// router.use('/stock', stockRoutes);
// router.use('/issues', issueRoutes);
// router.use('/reports', reportRoutes);
// router.use('/plans', planRoutes);
// router.use('/notes', noteRoutes);
// router.use('/admin', adminRoutes);

export default router;
