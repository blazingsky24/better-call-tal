import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectMongoDB } from './config/db.js';
import apiRoutes from './routes/apiRoutes.js';
import { getBestMove } from './controllers/engineController.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '5mb' }));

app.use('/api/v1', apiRoutes);
app.post('/get_move', getBestMove);

app.get('/', (req, res) => {
  res.json({
    project: 'Desperado — Node.js/Express Orchestration API',
    team: 'Better Call Tal',
    status: 'online',
    endpoints: '/api/v1/*',
  });
});

connectMongoDB().then(() => {
  app.listen(PORT, '127.0.0.1', () => {
    console.log(`Desperado Node.js/Express Server running on http://127.0.0.1:${PORT}`);
  });
});
