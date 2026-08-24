'use client';

import { useEffect } from 'react';
import { $createParagraphNode, $createTextNode, $getRoot, $getSelection, $insertNodes, $isRangeSelection, FORMAT_ELEMENT_COMMAND, FORMAT_TEXT_COMMAND } from 'lexical';
import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { RichTextPlugin } from '@lexical/react/LexicalRichTextPlugin';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { HistoryPlugin } from '@lexical/react/LexicalHistoryPlugin';
import { ListPlugin } from '@lexical/react/LexicalListPlugin';
import { OnChangePlugin } from '@lexical/react/LexicalOnChangePlugin';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { INSERT_ORDERED_LIST_COMMAND, INSERT_UNORDERED_LIST_COMMAND, ListItemNode, ListNode } from '@lexical/list';
import { $patchStyleText } from '@lexical/selection';
import { AlignCenter, AlignJustify, AlignLeft, AlignRight, Bold, Italic, List, ListOrdered, Underline } from 'lucide-react';
import { $createDynamicFieldNode, DYNAMIC_FIELDS, DocumentValueContext, DynamicFieldNode, type DynamicFieldKey } from './DynamicFieldNode';

function Toolbar() {
  const [editor] = useLexicalComposerContext();
  const button = 'rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-100';
  const format = (value: 'bold'|'italic'|'underline') => editor.dispatchCommand(FORMAT_TEXT_COMMAND, value);
  const align = (value: 'left'|'center'|'right'|'justify') => editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, value);
  const insertField = (field: DynamicFieldKey) => { const item = DYNAMIC_FIELDS.find((entry) => entry.key === field); if (item) editor.update(() => $insertNodes([$createDynamicFieldNode(item.key, item.label)])); };
  return <div className="document-editor-toolbar no-print mb-3 flex flex-wrap items-center gap-1 rounded-2xl border border-slate-200 bg-slate-50 p-2">
    <button type="button" aria-label="Gras" className={button} onClick={()=>format('bold')}><Bold className="h-4 w-4"/></button><button type="button" aria-label="Italique" className={button} onClick={()=>format('italic')}><Italic className="h-4 w-4"/></button><button type="button" aria-label="Souligné" className={button} onClick={()=>format('underline')}><Underline className="h-4 w-4"/></button>
    <button type="button" aria-label="Aligner à gauche" className={button} onClick={()=>align('left')}><AlignLeft className="h-4 w-4"/></button><button type="button" aria-label="Centrer" className={button} onClick={()=>align('center')}><AlignCenter className="h-4 w-4"/></button><button type="button" aria-label="Aligner à droite" className={button} onClick={()=>align('right')}><AlignRight className="h-4 w-4"/></button><button type="button" aria-label="Justifier" className={button} onClick={()=>align('justify')}><AlignJustify className="h-4 w-4"/></button>
    <button type="button" aria-label="Liste" className={button} onClick={()=>editor.dispatchCommand(INSERT_UNORDERED_LIST_COMMAND,undefined)}><List className="h-4 w-4"/></button><button type="button" aria-label="Liste numérotée" className={button} onClick={()=>editor.dispatchCommand(INSERT_ORDERED_LIST_COMMAND,undefined)}><ListOrdered className="h-4 w-4"/></button>
    <select aria-label="Taille du texte" className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs" defaultValue="11" onChange={(e)=>editor.update(()=>{const selection=$getSelection();if($isRangeSelection(selection))$patchStyleText(selection,{'font-size':`${e.target.value}px`})})}><option value="9">9</option><option value="10">10</option><option value="11">11</option><option value="12">12</option><option value="14">14</option><option value="16">16</option></select>
    <select aria-label="Insérer un champ dynamique" className="min-w-44 rounded-lg border border-indigo-200 bg-white px-2 py-2 text-xs font-semibold text-indigo-700" defaultValue="" onChange={(e)=>{if(e.target.value)insertField(e.target.value as DynamicFieldKey);e.target.value=''}}><option value="">Insérer un champ…</option>{DYNAMIC_FIELDS.map(field=><option key={field.key} value={field.key}>{field.label}</option>)}</select>
  </div>;
}

function EditablePlugin({ editable }: { editable: boolean }) { const [editor]=useLexicalComposerContext(); useEffect(()=>editor.setEditable(editable),[editor,editable]); return null; }

export function RichDocumentBody({ state, fallbackText, editing, values, onChange }: { state: string|null; fallbackText: string; editing: boolean; values: Partial<Record<DynamicFieldKey,string>>; onChange?: (state:string)=>void }) {
  const initialConfig = { namespace: `dfm-document-${editing?'edit':'preview'}`, theme: { paragraph:'mb-3', text:{bold:'font-bold',italic:'italic',underline:'underline'}, list:{ul:'ml-6 list-disc',ol:'ml-6 list-decimal'} }, nodes:[DynamicFieldNode,ListNode,ListItemNode], onError:(error:Error)=>{throw error}, editorState: state || (()=>{const root=$getRoot();root.getFirstChild()?.remove();root.append($createParagraphNode().append($createTextNode(fallbackText||'Le contenu du courrier sera renseigné ici.')))}) };
  return <DocumentValueContext.Provider value={{editing,values}}><LexicalComposer initialConfig={initialConfig}>{editing&&<Toolbar/>}<div className={editing?'relative rounded-xl border border-slate-200 bg-white p-4 focus-within:border-indigo-400':'document-rich-body'}><RichTextPlugin contentEditable={<ContentEditable className="min-h-36 outline-none" aria-label="Corps du courrier"/>} placeholder={<span className="pointer-events-none absolute left-4 top-4 text-slate-400">Saisissez le contenu…</span>} ErrorBoundary={({children})=><>{children}</>}/><HistoryPlugin/><ListPlugin/><EditablePlugin editable={editing}/>{editing&&onChange&&<OnChangePlugin ignoreSelectionChange onChange={(editorState)=>onChange(JSON.stringify(editorState.toJSON()))}/>}</div></LexicalComposer></DocumentValueContext.Provider>;
}
