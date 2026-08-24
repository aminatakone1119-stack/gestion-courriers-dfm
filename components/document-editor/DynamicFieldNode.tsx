'use client';

import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import { DecoratorNode, type LexicalNode, type NodeKey, type SerializedLexicalNode, type Spread } from 'lexical';

export type DynamicFieldKey = 'internalNumber' | 'documentDate' | 'subject' | 'recipientExternal' | 'sender' | 'externalReference';
export const DYNAMIC_FIELDS: Array<{ key: DynamicFieldKey; label: string }> = [
  { key: 'internalNumber', label: 'Numéro du courrier' }, { key: 'documentDate', label: 'Date du courrier' },
  { key: 'subject', label: 'Objet' }, { key: 'recipientExternal', label: 'Destinataire' },
  { key: 'sender', label: 'Expéditeur' }, { key: 'externalReference', label: 'Référence' },
];
type SerializedDynamicFieldNode = Spread<{ type: 'dynamic-field'; version: 1; field: DynamicFieldKey; label: string }, SerializedLexicalNode>;
export const DocumentValueContext = createContext<{ editing: boolean; values: Partial<Record<DynamicFieldKey, string>> }>({ editing: true, values: {} });

function DynamicField({ field, label }: { field: DynamicFieldKey; label: string }) {
  const { editing, values } = useContext(DocumentValueContext);
  return editing
    ? <span contentEditable={false} className="mx-1 inline-flex rounded-md border border-indigo-200 bg-indigo-50 px-1.5 py-0.5 font-sans text-[10px] font-bold text-indigo-700">{label}</span>
    : <>{values[field] || `—`}</>;
}

export class DynamicFieldNode extends DecoratorNode<ReactNode> {
  __field: DynamicFieldKey; __label: string;
  static getType() { return 'dynamic-field'; }
  static clone(node: DynamicFieldNode) { return new DynamicFieldNode(node.__field, node.__label, node.__key); }
  constructor(field: DynamicFieldKey, label: string, key?: NodeKey) { super(key); this.__field = field; this.__label = label; }
  createDOM() { const span = document.createElement('span'); span.style.display = 'inline'; return span; }
  updateDOM() { return false; }
  isInline() { return true; }
  isKeyboardSelectable() { return true; }
  exportJSON(): SerializedDynamicFieldNode { return { ...super.exportJSON(), type: 'dynamic-field', version: 1, field: this.__field, label: this.__label }; }
  static importJSON(serialized: SerializedDynamicFieldNode) { return new DynamicFieldNode(serialized.field, serialized.label); }
  decorate() { return <DynamicField field={this.__field} label={this.__label} />; }
}
export const $createDynamicFieldNode = (field: DynamicFieldKey, label: string): LexicalNode => new DynamicFieldNode(field, label);
