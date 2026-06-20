import React, { useState, useCallback } from 'react';
import { useCollaboration } from '../useCollaboration';
import { BlockComponent } from './Block';
import { Block } from '../types';

export const Editor: React.FC = () => {
  const { blocks, connected, clientId, clients, sendOperation, crdt } = useCollaboration();
  const [activeBlock, setActiveBlock] = useState<string | null>(null);
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);

  const handleUpdate = useCallback((blockId: string, content: string) => {
    if (!clientId) return;
    const op = crdt.localUpdate(blockId, { content }, clientId);
    sendOperation(op);
  }, [clientId, crdt, sendOperation]);

  const generateOrder = (afterId?: string) => {
    if (!afterId) return (blocks[blocks.length - 1]?.order ?? 0) + 1;
    const idx = blocks.findIndex(b => b.id === afterId);
    const next = blocks[idx + 1];
    if (!next) return blocks[idx].order + 1;
    return blocks[idx].order + (next.order - blocks[idx].order) / 2;
  };

  const handleInsert = useCallback((type: Block['type'], afterId?: string) => {
    if (!clientId) return;
    const op = crdt.localInsert(type, '', generateOrder(afterId), clientId);
    sendOperation(op);
  }, [clientId, blocks, crdt, sendOperation]);

  const handleDelete = useCallback((blockId: string) => {
    if (!clientId) return;
    const op = crdt.localDelete(blockId, clientId);
    sendOperation(op);
  }, [clientId, crdt, sendOperation]);

  const handleMove = useCallback((blockId: string, direction: 'up' | 'down') => {
    if (!clientId) return;
    const idx = blocks.findIndex(b => b.id === blockId);
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= blocks.length) return;
    const newOrder = direction === 'up'
      ? blocks[targetIdx].order - 0.001
      : blocks[targetIdx].order + 0.001;
    const op = crdt.localMove(blockId, newOrder, clientId);
    sendOperation(op);
  }, [clientId, blocks, crdt, sendOperation]);

  const handleConvertToParagraph = useCallback((blockId: string) => {
    if (!clientId) return;
    const op = crdt.localUpdate(blockId, { type: 'paragraph' }, clientId);
    sendOperation(op);
  }, [clientId, crdt, sendOperation]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent, blockId: string) => {
    const currentBlock = blocks.find(b => b.id === blockId);
    if (!currentBlock) return;

    if (e.key === 'Enter' && e.shiftKey) {
      e.preventDefault();
      handleInsert(currentBlock.type, blockId);
      return;
    }

    if (e.key === 'Enter' && !e.shiftKey && currentBlock.type !== 'bullet-list' && currentBlock.type !== 'numbered-list') {
      e.preventDefault();
      const text = (e.target as HTMLTextAreaElement).value;
      if (text.trim().length > 0) {
        handleInsert('paragraph', blockId);
      }
      return;
    }

    if (e.key === 'Backspace' && (e.target as HTMLTextAreaElement).value === '') {
      e.preventDefault();
      handleDelete(blockId);
    }
  }, [handleInsert, handleDelete, blocks]);

  const getClientColor = (blockId: string) => clients.find(c => c.cursor?.blockId === blockId)?.color;

  const downloadHTML = () => {
    const html = generateHTML(blocks);
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'document.html';
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadMarkdown = () => {
    const md = generateMarkdown(blocks);
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'document.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadText = () => {
    const text = blocks.map(b => b.content).filter(c => c).join('\n\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'document.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadDOC = () => {
    const doc = generateDOC(blocks);
    const blob = new Blob([doc], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'document.doc';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f5f5f5' }}>
      <header style={{ background: '#1a1a2e', color: 'white', padding: '20px 40px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24 }}>CollabEdit</h1>
          <p style={{ margin: '4px 0 0', opacity: 0.7, fontSize: 14 }}>CRDT-based real-time collaborative editor</p>
        </div>
        <div style={{ position: 'relative' }}>
          <button onClick={() => setShowDownloadMenu(!showDownloadMenu)} style={{ ...btn, background: '#4ECDC4', color: 'white', border: 'none', fontWeight: 600, padding: '8px 16px', fontSize: 14 }}>
            ⬇ Download
          </button>
          {showDownloadMenu && (
            <div style={{ position: 'absolute', right: 0, top: 45, background: 'white', borderRadius: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.15)', zIndex: 100, minWidth: 160 }}>
              <button onClick={() => { downloadHTML(); setShowDownloadMenu(false); }} style={dropdownBtn}>HTML</button>
              <button onClick={() => { downloadMarkdown(); setShowDownloadMenu(false); }} style={dropdownBtn}>Markdown</button>
              <button onClick={() => { downloadText(); setShowDownloadMenu(false); }} style={dropdownBtn}>Plain Text</button>
              <button onClick={() => { downloadDOC(); setShowDownloadMenu(false); }} style={dropdownBtn}>Word (.doc)</button>
            </div>
          )}
        </div>
      </header>

      <div style={{ maxWidth: 800, margin: '0 auto', padding: 40 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, padding: '12px 16px', backgroundColor: '#fff', borderRadius: 8, boxShadow: '0 1px 3px rgba(0,0,0,0.1)', fontSize: 14, color: '#666' }}>
          <span>{connected ? '🟢 Connected' : '🔴 Disconnected'}</span>
          <span>ID: {clientId.slice(0, 8)}</span>
          <div>{clients.map(c => <span key={c.id} style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', backgroundColor: c.color, marginLeft: 4 }} />)}</div>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
          <button onClick={() => handleInsert('paragraph')} style={toolbarBtn}>+ Paragraph</button>
          <button onClick={() => handleInsert('heading1')} style={toolbarBtn}>+ Heading 1</button>
          <button onClick={() => handleInsert('heading2')} style={toolbarBtn}>+ Heading 2</button>
          <button onClick={() => handleInsert('heading3')} style={toolbarBtn}>+ Heading 3</button>
          <button onClick={() => handleInsert('bullet-list')} style={toolbarBtn}>+ Bullet List</button>
          <button onClick={() => handleInsert('numbered-list')} style={toolbarBtn}>+ Numbered List</button>
          <button onClick={() => handleInsert('quote')} style={toolbarBtn}>+ Quote</button>
          <button onClick={() => handleInsert('code')} style={toolbarBtn}>+ Code</button>
        </div>

        <div style={{ backgroundColor: 'white', padding: 32, borderRadius: 8, boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          {blocks.length === 0 && <div style={{ textAlign: 'center', color: '#999', padding: 40 }}>Click a button above to start writing...</div>}
          {blocks.map((block, idx) => (
            <div key={block.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
              <div style={{ display: 'flex', flexDirection: 'column', opacity: 0.3, marginTop: 4 }}>
                <button onClick={() => handleMove(block.id, 'up')} style={btn}>↑</button>
                <button onClick={() => handleMove(block.id, 'down')} style={btn}>↓</button>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 11, color: '#999', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 2 }}>{block.type}</div>
                <BlockComponent
                  block={block}
                  index={idx}
                  allBlocks={blocks}
                  isActive={activeBlock === block.id}
                  clientColor={getClientColor(block.id)}
                  onUpdate={handleUpdate}
                  onFocus={setActiveBlock}
                  onKeyDown={handleKeyDown}
                  onInsertAfter={handleInsert}
                  onConvertToParagraph={handleConvertToParagraph}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

function generateHTML(blocks: Block[]): string {
  const body = blocks.map(b => {
    switch (b.type) {
      case 'heading1': return `<h1>${escapeHtml(b.content)}</h1>`;
      case 'heading2': return `<h2>${escapeHtml(b.content)}</h2>`;
      case 'heading3': return `<h3>${escapeHtml(b.content)}</h3>`;
      case 'bullet-list': return `<ul>${b.content.split('\n').filter(l => l.trim()).map(l => `<li>${escapeHtml(l)}</li>`).join('')}</ul>`;
      case 'numbered-list': return `<ol>${b.content.split('\n').filter(l => l.trim()).map(l => `<li>${escapeHtml(l)}</li>`).join('')}</ol>`;
      case 'quote': return `<blockquote>${escapeHtml(b.content)}</blockquote>`;
      case 'code': return `<pre><code>${escapeHtml(b.content)}</code></pre>`;
      default: return `<p>${escapeHtml(b.content)}</p>`;
    }
  }).join('\n');

  return `<!DOCTYPE html>\n<html>\n<head>\n<meta charset="UTF-8">\n<title>CollabEdit Document</title>\n<style>body{max-width:800px;margin:40px auto;font-family:system-ui,sans-serif;line-height:1.6;color:#333}h1{font-size:32px;font-weight:700}h2{font-size:24px;font-weight:600}h3{font-size:20px;font-weight:600}blockquote{border-left:4px solid #ddd;padding-left:16px;font-style:italic;color:#666}pre{background:#f4f4f4;padding:16px;border-radius:4px;overflow-x:auto}code{font-family:monospace;font-size:14px}ul,ol{margin:8px 0;padding-left:24px}li{margin:4px 0}</style>\n</head>\n<body>\n${body}\n</body>\n</html>`;
}

function generateMarkdown(blocks: Block[]): string {
  return blocks.map(b => {
    switch (b.type) {
      case 'heading1': return `# ${b.content}`;
      case 'heading2': return `## ${b.content}`;
      case 'heading3': return `### ${b.content}`;
      case 'bullet-list': return b.content.split('\n').filter(l => l.trim()).map(l => `- ${l}`).join('\n');
      case 'numbered-list': return b.content.split('\n').filter(l => l.trim()).map((l, i) => `${i + 1}. ${l}`).join('\n');
      case 'quote': return b.content.split('\n').map(l => `> ${l}`).join('\n');
      case 'code': return `\`\`\`\n${b.content}\n\`\`\``;
      default: return b.content;
    }
  }).join('\n\n');
}

function generateDOC(blocks: Block[]): string {
  const body = blocks.map(b => {
    switch (b.type) {
      case 'heading1': return `<h1 style="font-size:32px;font-weight:bold">${escapeHtml(b.content)}</h1>`;
      case 'heading2': return `<h2 style="font-size:24px;font-weight:bold">${escapeHtml(b.content)}</h2>`;
      case 'heading3': return `<h3 style="font-size:20px;font-weight:bold">${escapeHtml(b.content)}</h3>`;
      case 'bullet-list': return `<ul>${b.content.split('\n').filter(l => l.trim()).map(l => `<li>${escapeHtml(l)}</li>`).join('')}</ul>`;
      case 'numbered-list': return `<ol>${b.content.split('\n').filter(l => l.trim()).map(l => `<li>${escapeHtml(l)}</li>`).join('')}</ol>`;
      case 'quote': return `<blockquote style="border-left:3px solid #ccc;padding-left:10px;font-style:italic">${escapeHtml(b.content)}</blockquote>`;
      case 'code': return `<pre style="background:#f0f0f0;padding:10px;font-family:Courier New">${escapeHtml(b.content)}</pre>`;
      default: return `<p>${escapeHtml(b.content)}</p>`;
    }
  }).join('\n');

  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8">
<title>CollabEdit Document</title>
<style>
body { font-family: "Times New Roman", serif; font-size: 12pt; line-height: 1.5; }
h1 { font-size: 24pt; font-weight: bold; }
h2 { font-size: 18pt; font-weight: bold; }
h3 { font-size: 14pt; font-weight: bold; }
ul, ol { margin-left: 20px; }
li { margin: 4px 0; }
</style>
</head>
<body>
${body}
</body>
</html>`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

const btn: React.CSSProperties = { padding: '4px 8px', border: '1px solid #ddd', borderRadius: 4, background: 'white', cursor: 'pointer', fontSize: 12 };
const toolbarBtn: React.CSSProperties = { padding: '8px 14px', border: '1px solid #ddd', borderRadius: 6, background: 'white', cursor: 'pointer', fontSize: 13, fontWeight: 500 };
const dropdownBtn: React.CSSProperties = { display: 'block', width: '100%', padding: '10px 16px', border: 'none', background: 'white', cursor: 'pointer', fontSize: 14, textAlign: 'left', borderBottom: '1px solid #eee' };