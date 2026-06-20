import React, { useRef, useEffect } from 'react';
import { Block as BlockType } from '../types';

interface Props {
  block: BlockType;
  index: number;
  allBlocks: BlockType[];
  isActive: boolean;
  clientColor?: string;
  onUpdate: (id: string, content: string) => void;
  onFocus: (id: string) => void;
  onKeyDown: (e: React.KeyboardEvent, id: string) => void;
  onInsertAfter: (type: BlockType['type'], afterId: string) => void;
  onConvertToParagraph: (id: string) => void;
}

export const BlockComponent: React.FC<Props> = ({ block, index, allBlocks, isActive, clientColor, onUpdate, onFocus, onKeyDown, onInsertAfter, onConvertToParagraph }) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onUpdate(block.id, e.target.value);
  };

  const getListNumber = (): number => {
    if (block.type !== 'numbered-list') return 0;
    let count = 1;
    for (let i = 0; i < index; i++) {
      if (allBlocks[i].type === 'numbered-list') count++;
    }
    return count;
  };

  const getStyles = (): React.CSSProperties => {
    const base: React.CSSProperties = {
      width: '100%',
      padding: '8px 12px',
      margin: 0,
      borderRadius: 4,
      outline: 'none',
      minHeight: 24,
      border: isActive ? '2px solid #4ECDC4' : '2px solid transparent',
      backgroundColor: isActive ? '#f8f9fa' : 'transparent',
      fontFamily: 'inherit',
      resize: 'none',
      overflow: 'hidden',
      lineHeight: 1.5,
      whiteSpace: 'pre-wrap',
    };

    switch (block.type) {
      case 'heading1':
        return { ...base, fontSize: 32, fontWeight: 700, color: '#1a1a2e' };
      case 'heading2':
        return { ...base, fontSize: 24, fontWeight: 600, color: '#333' };
      case 'heading3':
        return { ...base, fontSize: 20, fontWeight: 600, color: '#444' };
      case 'bullet-list':
      case 'numbered-list':
        return { ...base, fontSize: 16, paddingLeft: 8 };
      case 'quote':
        return { ...base, fontSize: 16, fontStyle: 'italic', borderLeft: '4px solid #ddd', paddingLeft: 16, color: '#666' };
      case 'code':
        return { ...base, fontSize: 14, fontFamily: 'monospace', backgroundColor: '#f4f4f4', color: '#333' };
      default:
        return { ...base, fontSize: 16 };
    }
  };

  const getPlaceholder = () => {
    switch (block.type) {
      case 'heading1': return 'Heading 1';
      case 'heading2': return 'Heading 2';
      case 'heading3': return 'Heading 3';
      case 'bullet-list': return 'List item';
      case 'numbered-list': return 'List item';
      case 'quote': return 'Quote';
      case 'code': return 'Code...';
      default: return 'Type something...';
    }
  };

  const handleListKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    const cursorPos = el.selectionStart;
    const text = el.value;

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (text.trim() === '') {
        onConvertToParagraph(block.id);
        return;
      }
      const beforeCursor = text.slice(0, cursorPos);
      const afterCursor = text.slice(cursorPos);
      onUpdate(block.id, beforeCursor);
      onInsertAfter(block.type, block.id);
      return;
    }
    onKeyDown(e, block.id);
  };

  const isList = block.type === 'bullet-list' || block.type === 'numbered-list';

  return (
    <div style={{ position: 'relative', marginBottom: 4, display: 'flex', alignItems: 'flex-start' }}>
      {clientColor && (
        <div style={{ position: 'absolute', left: -16, top: 10, width: 10, height: 10, borderRadius: '50%', backgroundColor: clientColor }} />
      )}
      {isList && (
        <span style={{ marginRight: 8, marginTop: 8, fontSize: 16, color: '#666', minWidth: 28, textAlign: 'right', fontWeight: 600 }}>
          {block.type === 'bullet-list' ? '•' : `${getListNumber()}.`}
        </span>
      )}
      <textarea
        ref={textareaRef}
        value={block.content}
        onChange={handleChange}
        onFocus={() => onFocus(block.id)}
        onKeyDown={isList ? handleListKeyDown : e => onKeyDown(e, block.id)}
        placeholder={getPlaceholder()}
        rows={Math.max(1, block.content.split('\n').length)}
        style={getStyles()}
      />
    </div>
  );
};