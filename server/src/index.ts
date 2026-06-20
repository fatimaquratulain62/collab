import express from 'express';
import cors from 'cors';
import fs from 'fs';
import { CollaborationServer } from './ws';
import { DocumentStore } from './store';

const DATA_DIR = './data';
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const app = express();
app.use(cors());
app.use(express.json());

const store = new DocumentStore('./data/documents.db');

app.get('/api/health', (_, res) => res.json({ status: 'ok', clients: 0 }));
app.get('/api/doc/:id', (req, res) => {
  res.json({ id: req.params.id, message: 'Use WebSocket for real-time sync' });
});

const HTTP_PORT = process.env.HTTP_PORT || 3001;
const WS_PORT = process.env.WS_PORT || 3002;

app.listen(HTTP_PORT, () => console.log(`HTTP API on port ${HTTP_PORT}`));
new CollaborationServer(Number(WS_PORT), store);