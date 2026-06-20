import { Block, Operation } from './types';

function generateId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
  });
}

export class DocumentCRDT {
  private blocks: Map<string, Block> = new Map();

  constructor(initialBlocks: Block[] = []) {
    initialBlocks.forEach(b => this.blocks.set(b.id, b));
  }

  applyOperation(op: Operation): boolean {
    const existing = this.blocks.get(op.blockId);
    switch (op.type) {
      case 'INSERT':
        if (!existing || op.timestamp > existing.timestamp) {
          this.blocks.set(op.blockId, {
            id: op.blockId,
            type: op.payload.type || 'paragraph',
            content: op.payload.content || '',
            order: op.payload.order ?? Date.now(),
            timestamp: op.timestamp,
            clientId: op.clientId,
            deleted: false,
          });
          return true;
        }
        return false;
      case 'UPDATE':
        if (!existing) return false;
        if (op.timestamp > existing.timestamp ||
            (op.timestamp === existing.timestamp && op.clientId > existing.clientId)) {
          this.blocks.set(op.blockId, { ...existing, ...op.payload, timestamp: op.timestamp, clientId: op.clientId });
          return true;
        }
        return false;
      case 'DELETE':
        if (existing && !existing.deleted) {
          this.blocks.set(op.blockId, { ...existing, deleted: true, timestamp: op.timestamp });
          return true;
        }
        return false;
      case 'MOVE':
        if (existing && !existing.deleted) {
          if (op.timestamp > existing.timestamp ||
              (op.timestamp === existing.timestamp && op.clientId > existing.clientId)) {
            this.blocks.set(op.blockId, { ...existing, order: op.payload.order ?? existing.order, timestamp: op.timestamp, clientId: op.clientId });
            return true;
          }
        }
        return false;
    }
    return false;
  }

  getState(): Block[] {
    return Array.from(this.blocks.values()).filter(b => !b.deleted).sort((a, b) => a.order - b.order);
  }

  localInsert(type: Block['type'], content: string, order: number, clientId: string): Operation {
    return { type: 'INSERT', blockId: generateId(), payload: { type, content, order }, timestamp: Date.now(), clientId };
  }
  localUpdate(blockId: string, updates: Partial<Block>, clientId: string): Operation {
    return { type: 'UPDATE', blockId, payload: updates, timestamp: Date.now(), clientId };
  }
  localDelete(blockId: string, clientId: string): Operation {
    return { type: 'DELETE', blockId, payload: {}, timestamp: Date.now(), clientId };
  }
  localMove(blockId: string, newOrder: number, clientId: string): Operation {
    return { type: 'MOVE', blockId, payload: { order: newOrder }, timestamp: Date.now(), clientId };
  }
}