import { DocumentCRDT } from '../crdt';
import { Operation } from '../types';

describe('DocumentCRDT', () => {
  it('applies inserts', () => {
    const crdt = new DocumentCRDT();
    crdt.applyOperation({
      type: 'INSERT', blockId: 'b1', payload: { type: 'paragraph', content: 'Hello', order: 1 },
      timestamp: 1000, clientId: 'a'
    });
    expect(crdt.getState()).toHaveLength(1);
    expect(crdt.getState()[0].content).toBe('Hello');
  });

  it('resolves concurrent updates with LWW', () => {
    const crdt = new DocumentCRDT();
    crdt.applyOperation({
      type: 'INSERT', blockId: 'b1', payload: { type: 'paragraph', content: 'First', order: 1 },
      timestamp: 1000, clientId: 'a'
    });
    crdt.applyOperation({
      type: 'UPDATE', blockId: 'b1', payload: { content: 'Second' },
      timestamp: 2000, clientId: 'b'
    });
    expect(crdt.getState()[0].content).toBe('Second');
  });

  it('uses clientId as tiebreaker', () => {
    const crdt = new DocumentCRDT();
    crdt.applyOperation({
      type: 'INSERT', blockId: 'b1', payload: { type: 'paragraph', content: 'A', order: 1 },
      timestamp: 1000, clientId: 'a'
    });
    crdt.applyOperation({
      type: 'UPDATE', blockId: 'b1', payload: { content: 'B' },
      timestamp: 1000, clientId: 'b'
    });
    expect(crdt.getState()[0].content).toBe('B');
  });

  it('soft deletes with tombstones', () => {
    const crdt = new DocumentCRDT();
    crdt.applyOperation({
      type: 'INSERT', blockId: 'b1', payload: { type: 'paragraph', content: 'X', order: 1 },
      timestamp: 1000, clientId: 'a'
    });
    crdt.applyOperation({
      type: 'DELETE', blockId: 'b1', payload: {},
      timestamp: 2000, clientId: 'a'
    });
    expect(crdt.getState()).toHaveLength(0);
    expect(crdt.getAllBlocks()).toHaveLength(1);
  });
});