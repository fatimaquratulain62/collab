import { WebSocketServer, WebSocket } from 'ws';
import { DocumentCRDT } from './crdt';
import { DocumentStore } from './store';
import { Message, Operation } from './types';
import { randomUUID } from 'crypto';

interface Client {
  ws: WebSocket;
  id: string;
  color: string;
  cursor?: { blockId: string; index: number };
}

const COLORS = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8'];

export class CollaborationServer {
  private wss: WebSocketServer;
  private clients: Map<string, Client> = new Map();
  private crdt: DocumentCRDT;
  private store: DocumentStore;

  constructor(port: number, store: DocumentStore) {
    this.store = store;
    this.crdt = new DocumentCRDT(store.loadBlocks());
    const ops = store.loadOperations();
    ops.forEach(op => this.crdt.applyOperation(op));

    this.wss = new WebSocketServer({ port });
    this.setupHandlers();
    console.log(`WebSocket server on port ${port}`);
  }

  private setupHandlers() {
    this.wss.on('connection', (ws: WebSocket) => {
      const clientId = randomUUID();
      const client: Client = { ws, id: clientId, color: COLORS[Math.floor(Math.random() * COLORS.length)] };
      this.clients.set(clientId, client);

      ws.send(JSON.stringify({
        type: 'init',
        data: {
          clientId,
          color: client.color,
          blocks: this.crdt.getState(),
          clients: Array.from(this.clients.values())
            .filter(c => c.id !== clientId)
            .map(c => ({ id: c.id, color: c.color, cursor: c.cursor })),
        }
      }));

      this.broadcast({
        type: 'presence',
        data: { clientId, color: client.color, action: 'join' }
      }, clientId);

      ws.on('message', (raw: Buffer) => {
        try {
          const msg: Message = JSON.parse(raw.toString());
          this.handleMessage(client, msg);
        } catch (err) {
          console.error('Invalid message:', err);
        }
      });

      ws.on('close', () => {
        this.clients.delete(clientId);
        this.broadcast({
          type: 'presence',
          data: { clientId, action: 'leave' }
        }, null);
      });
    });
  }

  private handleMessage(client: Client, msg: Message) {
    switch (msg.type) {
      case 'operation': {
        const op: Operation = msg.data;
        const changed = this.crdt.applyOperation(op);
        if (changed) {
          this.store.saveOperation(op);
          const block = this.crdt.getBlock(op.blockId);
          if (block) this.store.saveBlock(block);
          this.broadcast({ type: 'operation', data: op }, client.id);
        }
        break;
      }
      case 'presence':
        client.cursor = msg.data.cursor;
        this.broadcast({
          type: 'presence',
          data: { clientId: client.id, color: client.color, cursor: msg.data.cursor }
        }, null);
        break;
      case 'sync':
        client.ws.send(JSON.stringify({
          type: 'sync',
          data: { blocks: this.crdt.getState() }
        }));
        break;
    }
  }

  private broadcast(msg: Message, excludeClientId: string | null) {
    const message = JSON.stringify(msg);
    this.clients.forEach((client, id) => {
      if (id !== excludeClientId && client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(message);
      }
    });
  }
}