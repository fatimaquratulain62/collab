export interface Block {
  id: string;
  type: 'paragraph' | 'heading1' | 'heading2' | 'heading3' | 'bullet-list' | 'numbered-list' | 'quote' | 'code';
  content: string;
  order: number;
  timestamp: number;
  clientId: string;
  deleted: boolean;
}

export type OpType = 'INSERT' | 'UPDATE' | 'DELETE' | 'MOVE';

export interface Operation {
  type: OpType;
  blockId: string;
  payload: Partial<Omit<Block, 'id' | 'timestamp' | 'clientId'>>;
  timestamp: number;
  clientId: string;
}

export interface Message {
  type: 'init' | 'operation' | 'presence' | 'sync';
  data: any;
}

export interface RemoteClient {
  id: string;
  color: string;
  cursor?: { blockId: string; index: number };
}