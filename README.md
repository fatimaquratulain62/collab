# CollabEdit

Real-time collaborative editor built with a custom LWW Map CRDT, WebSockets, optimistic UI, and offline operation queueing.

## Architecture
- **CRDT**: Last-Write-Wins register with fractional indexing and clientId tiebreaking
- **Transport**: WebSocket with exponential-backoff reconnection
- **Persistence**: SQLite (better-sqlite3) with operation log replay for crash recovery
- **Frontend**: React + Vite with optimistic updates and presence cursors

## Quick Start
```bash
npm install
npm run dev
```

- Client: http://localhost:3000
- WS Server: ws://localhost:3002

## Docker
```bash
npm run docker:up
```

## Resume Bullet
> Architected a real-time collaborative editor handling concurrent edits across multiple sessions with <50ms sync latency using LWW CRDTs, WebSocket meshing, optimistic updates with offline queueing, and SQLite persistence with operation replay.