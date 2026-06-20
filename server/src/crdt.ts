import { Block, Operation } from './types';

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
          this.blocks.set(op.blockId, {
            ...existing,
            ...op.payload,
            timestamp: op.timestamp,
            clientId: op.clientId,
          });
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
            this.blocks.set(op.blockId, {
              ...existing,
              order: op.payload.order ?? existing.order,
              timestamp: op.timestamp,
              clientId: op.clientId,
            });
            return true;
          }
        }
        return false;
    }
    return false;
  }

  getState(): Block[] {
    return Array.from(this.blocks.values())
      .filter(b => !b.deleted)
      .sort((a, b) => a.order - b.order);
  }

  getAllBlocks(): Block[] {
    return Array.from(this.blocks.values());
  }

  getBlock(id: string): Block | undefined {
    return this.blocks.get(id);
  }
}