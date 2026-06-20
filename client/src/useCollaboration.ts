import { useState, useEffect, useRef, useCallback } from 'react';
import { DocumentCRDT } from './crdt';
import { Block, Operation, RemoteClient } from './types';

const WS_URL = 'ws://localhost:3002';

export function useCollaboration() {
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [connected, setConnected] = useState(false);
  const [clientId, setClientId] = useState('');
  const [clients, setClients] = useState<RemoteClient[]>([]);
  const wsRef = useRef<WebSocket | null>(null);
  const crdtRef = useRef(new DocumentCRDT());
  const pendingOpsRef = useRef<Operation[]>([]);
  const reconnectRef = useRef<ReturnType<typeof setTimeout>>();

  const connect = useCallback(() => {
    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      if (reconnectRef.current) clearTimeout(reconnectRef.current);
    };

    ws.onclose = () => {
      setConnected(false);
      reconnectRef.current = setTimeout(() => connect(), 3000);
    };

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      switch (msg.type) {
        case 'init':
          setClientId(msg.data.clientId);
          crdtRef.current = new DocumentCRDT(msg.data.blocks);
          setBlocks(crdtRef.current.getState());
          setClients(msg.data.clients.filter((c: RemoteClient) => c.id !== msg.data.clientId));
          pendingOpsRef.current.forEach(op => ws.send(JSON.stringify({ type: 'operation', data: op })));
          pendingOpsRef.current = [];
          break;
        case 'operation': {
          const changed = crdtRef.current.applyOperation(msg.data);
          if (changed) setBlocks([...crdtRef.current.getState()]);
          break;
        }
        case 'presence':
          if (msg.data.action === 'leave') {
            setClients(prev => prev.filter(c => c.id !== msg.data.clientId));
          } else {
            setClients(prev => {
              const filtered = prev.filter(c => c.id !== msg.data.clientId);
              return [...filtered, { id: msg.data.clientId, color: msg.data.color, cursor: msg.data.cursor }];
            });
          }
          break;
        case 'sync':
          crdtRef.current = new DocumentCRDT(msg.data.blocks);
          setBlocks([...crdtRef.current.getState()]);
          break;
      }
    };

    ws.onerror = () => ws.close();
  }, []);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectRef.current) clearTimeout(reconnectRef.current);
      wsRef.current?.close();
    };
  }, [connect]);

  const sendOperation = useCallback((op: Operation) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'operation', data: op }));
    } else {
      pendingOpsRef.current.push(op);
    }
    crdtRef.current.applyOperation(op);
    setBlocks([...crdtRef.current.getState()]);
  }, []);

  const updateCursor = useCallback((blockId: string, index: number) => {
    wsRef.current?.send(JSON.stringify({ type: 'presence', data: { cursor: { blockId, index } } }));
  }, []);

  return { blocks, connected, clientId, clients, sendOperation, updateCursor, crdt: crdtRef.current };
}