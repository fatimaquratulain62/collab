import fs from 'fs';
import path from 'path';
import { Block, Operation } from './types';

export class DocumentStore {
  private blocksPath: string;
  private opsPath: string;

  constructor(dir: string = './data') {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    this.blocksPath = path.join(dir, 'blocks.json');
    this.opsPath = path.join(dir, 'operations.json');
  }

  saveBlock(block: Block) {
    const blocks = this.loadBlocks();
    const idx = blocks.findIndex(b => b.id === block.id);
    if (idx >= 0) blocks[idx] = block;
    else blocks.push(block);
    fs.writeFileSync(this.blocksPath, JSON.stringify(blocks, null, 2));
  }

  saveOperation(op: Operation) {
    const ops = this.loadOperations();
    ops.push(op);
    fs.writeFileSync(this.opsPath, JSON.stringify(ops, null, 2));
  }

  loadBlocks(): Block[] {
    if (!fs.existsSync(this.blocksPath)) return [];
    return JSON.parse(fs.readFileSync(this.blocksPath, 'utf8'));
  }

  loadOperations(): Operation[] {
    if (!fs.existsSync(this.opsPath)) return [];
    return JSON.parse(fs.readFileSync(this.opsPath, 'utf8'));
  }
}