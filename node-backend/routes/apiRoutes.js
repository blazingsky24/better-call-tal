import express from 'express';
import { getPersonas, getBotMove, getBestMove, evaluatePosition } from '../controllers/engineController.js';
import { listGames, getReviewById, analyzePgnGame, explainMoveWithCoach } from '../controllers/reviewController.js';
import { listOpenings, gradeOpeningRecall } from '../controllers/openingController.js';
import {
  registerUser,
  loginUser,
  updateUserProfile,
  changeUserPassword,
  getUserProfile,
  getSystemHealth,
} from '../controllers/userController.js';

const router = express.Router();

router.get('/engine/personas', getPersonas);
router.post('/engine/bot-move', getBotMove);
router.post('/engine/move', getBestMove);
router.post('/engine/evaluate', evaluatePosition);

router.get('/reviews', listGames);
router.get('/reviews/:gameId', getReviewById);
router.post('/reviews/analyze', analyzePgnGame);
router.post('/reviews/coach-explain', explainMoveWithCoach);

router.get('/openings', listOpenings);
router.post('/openings/:openingId/grade', gradeOpeningRecall);

router.post('/users/register', registerUser);
router.post('/users/login', loginUser);
router.put('/users/profile', updateUserProfile);
router.put('/users/password', changeUserPassword);
router.get('/users/profile', getUserProfile);
router.get('/system/health', getSystemHealth);

export default router;
