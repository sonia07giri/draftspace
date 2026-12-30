import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { ArrowLeft, ArrowRight, Bold, Check, ChevronDown, Clock3, FilePlus2, FileText, FolderClosed, Heading1, Heading2, Italic, List, ListOrdered, LockKeyhole, MoreHorizontal, Plus, Search, Share2, Sparkles, Trash2, Underline, UploadCloud, Users, X } from 'lucide-react';
import { api, EMPTY_DOC, importText } from './api';
import { clearDraft, readDraft, writeDraft } from './draftCache';
import './styles.css';

const USERS = [
  { id: 'alex', name: 'Alex Morgan', email: 'alex@draftspace.demo', initials: 'AM', color: '#e9d5ca' },
  { id: 'jordan', name: 'Jordan Lee', email: 'jordan@draftspace.demo', initials: 'JL', color: '#d4e6d9' },
  { id: 'sam', name: 'Sam Rivera', email: 'sam@draftspace.demo', initials: 'SR', color: '#d9d7f2' },
];

function Avatar({ user, small = false }) { return <span className={`avatar ${small ? 'avatar-small' : ''}`} style={{ background: user.color }} title={user.name}>{user.initials}</span>; }
function dateLabel(date) { return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(date)); }

function App() {
  const [userId, setUserId] = useState(localStorage.getItem('draftspace-user') || 'alex');
  const [documents, setDocuments] = useState([]);
  const [active, setActive] = useState(null);
  const [section, setSection] = useState('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const fileRef = useRef(null);
  const user = USERS.find(u => u.id === userId);
  const load = async () => { setLoading(true); try { setDocuments(await api(userId, '/documents')); setError(''); } catch (e) { setError(e.message); } finally { setLoading(false); } };
  useEffect(() => { localStorage.setItem('draftspace-user', userId); setActive(null); load(); }, [userId]);

  async function create(title = 'Untitled document', content = EMPTY_DOC) {
    try { const doc = await api(userId, '/documents', { method: 'POST', body: JSON.stringify({ title, content }) }); setDocuments(d => [doc, ...d]); setActive(doc); setError(''); }
    catch (e) { setError(e.message); }
  }
  async function upload(event) {
    const file = event.target.files?.[0]; event.target.value = '';
    if (!file) return;
    if (!/\.(txt|md)$/i.test(file.name)) return setError('Only .txt and .md files can be imported.');
    if (file.size > 500_000) return setError('Choose a file smaller than 500 KB.');
    try { await create(file.name.replace(/\.(txt|md)$/i, ''), importText(file.name, await file.text())); } catch (e) { setError(e.message); }
  }
  async function open(doc) { try { setActive(await api(userId, `/documents/${doc.id}`)); setError(''); } catch (e) { setError(e.message); } }
  async function remove(doc) {
    if (!window.confirm(`Delete “${doc.title}”? This cannot be undone.`)) return;
    try { await api(userId, `/documents/${doc.id}`, { method: 'DELETE' }); clearDraft(userId, doc.id); setDocuments(d => d.filter(x => x.id !== doc.id)); setActive(null); } catch (e) { setError(e.message); }
  }

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark"><FileText size={20} strokeWidth={2.4} /></span><span>draftspace<span className="brand-dot">.</span></span></div>
      <div className="workspace-label">WORKSPACE <MoreHorizontal size={17} /></div>
      <button className="new-button" onClick={() => create()}><Plus size={19} /> New document</button>
      <div className="side-group-label">LIBRARY</div>
      <nav className="side-nav">
        <button className={!active && section === 'all' ? 'selected' : ''} onClick={() => { setActive(null); setSection('all'); }}><FolderClosed size={18} /> All documents <span>{documents.length}</span></button>
        <button className={!active && section === 'owned' ? 'selected' : ''} onClick={() => { setActive(null); setSection('owned'); }}><FileText size={18} /> My documents</button>
        <button className={!active && section === 'shared' ? 'selected' : ''} onClick={() => { setActive(null); setSection('shared'); }}><Users size={18} /> Shared with me</button>
      </nav>
      <div className="sidebar-bottom"><div className="help-card"><Sparkles size={18} /><strong>A space for better work</strong><p>Bring your ideas together, one draft at a time.</p></div><label className="profile"><Avatar user={user} /><span><strong>{user.name}</strong><small>Demo workspace</small></span><ChevronDown size={15} /><select aria-label="Switch demo user" value={userId} onChange={e => setUserId(e.target.value)}>{USERS.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select></label></div>
    </aside>
    <main className="main-content">
      {error && <div className="toast" role="alert">{error}<button onClick={() => setError('')} aria-label="Dismiss error"><X size={16} /></button></div>}
      {active ? <DocumentEditor key={active.id} doc={active} userId={userId} onBack={async () => { setActive(null); await load(); }} onDelete={() => remove(active)} onError={setError} /> : <>
        <header className="topbar"><span>Workspace <span className="crumb">/</span> Documents</span><div className="topbar-right"><span className="online-dot" /> All changes are saved <Avatar user={user} small /></div></header>
        <div className="dashboard"><div className="eyebrow">YOUR WORKSPACE <span>✦</span></div><div className="hero-row"><div><h1>Good to see you, {user.name.split(' ')[0]}<span className="heading-period">.</span></h1><p>Every great idea starts with a first draft. Pick up where you left off.</p></div><button className="primary" onClick={() => create()}><Plus size={18} /> Create document</button></div>
          <div className="quick-actions"><button onClick={() => create()}><span className="quick-icon peach"><FilePlus2 size={22} /></span><span><strong>Start from scratch</strong><small>A blank canvas for your ideas</small></span><ArrowRight size={17} /></button><button onClick={() => fileRef.current?.click()}><span className="quick-icon lavender"><UploadCloud size={22} /></span><span><strong>Import a file</strong><small>Bring in a .txt or .md file</small></span><ArrowRight size={17} /></button></div>
          <div className="library-heading"><div><h2>{section === 'owned' ? 'My documents' : section === 'shared' ? 'Shared with me' : 'Your documents'} <span className="count">{documents.filter(d => section === 'all' || (section === 'owned' ? d.role === 'owner' : d.role !== 'owner')).length}</span></h2><p>Everything you’re working on, in one place.</p></div><label className="search"><Search size={18} /><input aria-label="Search documents" placeholder="Search documents..." value={query} onChange={e => setQuery(e.target.value)} /></label></div>
          {loading ? <div className="state-card">Loading your documents…</div> : (() => { const visible = documents.filter(d => (section === 'all' || (section === 'owned' ? d.role === 'owner' : d.role !== 'owner')) && d.title.toLowerCase().includes(query.toLowerCase())); return visible.length ? <div className="document-grid">{visible.map(doc => <article className="doc-card" key={doc.id} onClick={() => open(doc)} tabIndex={0} onKeyDown={e => e.key === 'Enter' && open(doc)}><div className="doc-card-top"><span className="doc-icon"><FileText size={22} /></span><span className={`badge ${doc.role === 'owner' ? '' : 'shared-badge'}`}>{doc.role === 'owner' ? 'My document' : `Shared · ${doc.role}`}</span></div><h3>{doc.title}</h3><p className="preview">{doc.preview?.trim() || 'Your ideas begin here...'}</p><div className="doc-divider" /><div className="doc-footer"><span><Clock3 size={14} /> {dateLabel(doc.updatedAt)}</span><Avatar user={doc.owner} small /></div></article>)}</div> : <div className="state-card"><FileText size={28} /><h3>{query ? 'No matching documents' : section === 'shared' ? 'Nothing shared with you yet' : 'Your workspace is ready'}</h3><p>{query ? 'Try a different search term.' : section === 'shared' ? 'Switch users after sharing a document to see it here.' : 'Create a document or import a file to get started.'}</p></div>; })()}
        </div>
      </>}
    </main><input hidden ref={fileRef} type="file" accept=".txt,.md,text/plain,text/markdown" onChange={upload} />
  </div>;
}

function ToolbarButton({ title, active, disabled, onClick, children }) { return <button title={title} aria-label={title} aria-pressed={active} disabled={disabled} className={`tool ${active ? 'tool-active' : ''}`} onMouseDown={e => e.preventDefault()} onClick={onClick}>{children}</button>; }

function DocumentEditor({ doc, userId, onBack, onDelete, onError }) {
  const readonly = doc.role === 'viewer';
  const [recovered] = useState(() => {
    if (readonly) return null;
    const draft = readDraft(userId, doc.id);
    if (!draft) return null;
    if (draft.title === doc.title && JSON.stringify(draft.content) === JSON.stringify(doc.content)) {
      clearDraft(userId, doc.id);
      return null;
    }
    if (draft.baseUpdatedAt === doc.updatedAt) return draft;
    if (window.confirm('The server document changed since this local draft was saved. Restore your local draft?')) return draft;
    clearDraft(userId, doc.id);
    return null;
  });
  const [title, setTitle] = useState(recovered?.title || doc.title);
  const [status, setStatus] = useState(recovered ? 'Saved locally' : 'Saved');
  const [sharing, setSharing] = useState(false);
  const timer = useRef(null);
  const pending = useRef(null);
  const queue = useRef(Promise.resolve());
  const revision = useRef(recovered?.revision || 0);
  const serverUpdatedAt = useRef(doc.updatedAt);
  const editor = useEditor({ extensions: [StarterKit], content: recovered?.content || doc.content, editable: !readonly, onUpdate: ({ editor }) => schedule(titleRef.current, editor.getJSON()) });
  const titleRef = useRef(title);
  titleRef.current = title;
  function saveNow() {
    clearTimeout(timer.current);
    const draft = pending.current;
    if (!draft) return queue.current;
    pending.current = null;
    setStatus('Saving…');
    queue.current = queue.current.then(() => api(userId, `/documents/${doc.id}`, { method: 'PATCH', body: JSON.stringify({ title: draft.title, content: draft.content }) }))
      .then(result => {
        serverUpdatedAt.current = result.updatedAt;
        const cached = readDraft(userId, doc.id);
        if (cached?.revision === draft.revision) clearDraft(userId, doc.id);
        else if (cached) writeDraft(userId, doc.id, { ...cached, baseUpdatedAt: result.updatedAt });
        if (!pending.current) setStatus('Saved');
        return true;
      })
      .catch(e => { if (!pending.current) pending.current = draft; setStatus('Save failed'); onError(e.message); return false; });
    return queue.current;
  }
  function schedule(nextTitle, content) {
    const draft = { title: nextTitle, content, revision: ++revision.current, baseUpdatedAt: serverUpdatedAt.current };
    pending.current = draft;
    const cached = writeDraft(userId, doc.id, draft);
    setStatus(cached ? 'Saved locally' : 'Unsaved changes');
    clearTimeout(timer.current);
    timer.current = setTimeout(saveNow, 2500);
  }
  useEffect(() => {
    if (recovered) { pending.current = recovered; timer.current = setTimeout(saveNow, 2500); }
    return () => { clearTimeout(timer.current); if (pending.current) saveNow(); };
  }, []);
  const updateTitle = e => { const value = e.target.value; setTitle(value); titleRef.current = value; if (value.trim() && value.length <= 120) schedule(value, editor?.getJSON() || doc.content); };
  async function back() { if (await saveNow() !== false) onBack(); }
  return <div className="editor-page"><header className="editor-topbar"><button className="back-button" onClick={back}><ArrowLeft size={18} /> Documents</button><div className="editor-top-right"><span className={`save-status ${status === 'Save failed' ? 'failed' : ''}`}>{status === 'Saved' ? <Check size={15} /> : <span className="status-dot" />}{status}</span><button className="share-button" onClick={() => setSharing(true)}><Share2 size={16} /> Share</button></div></header>
    <div className="editor-main"><div className="editor-meta"><span className="eyebrow">DOCUMENT <span>✦</span></span><span className="access-tag">{doc.role === 'owner' ? 'Owner' : doc.role === 'editor' ? 'Can edit' : 'View only'}</span></div><input className="title-input" aria-label="Document title" value={title} onChange={updateTitle} readOnly={readonly} maxLength={120} /><div className="editor-subline">Created {dateLabel(doc.createdAt)} <span>·</span> {doc.owner.name}</div>
      <div className="editor-surface"><div className="toolbar"><div className="toolbar-group"><ToolbarButton title="Bold" active={editor?.isActive('bold')} disabled={readonly} onClick={() => editor?.chain().focus().toggleBold().run()}><Bold size={18} /></ToolbarButton><ToolbarButton title="Italic" active={editor?.isActive('italic')} disabled={readonly} onClick={() => editor?.chain().focus().toggleItalic().run()}><Italic size={18} /></ToolbarButton><ToolbarButton title="Underline" active={editor?.isActive('underline')} disabled={readonly} onClick={() => editor?.chain().focus().toggleUnderline().run()}><Underline size={18} /></ToolbarButton></div><span className="toolbar-separator" /><div className="toolbar-group"><ToolbarButton title="Heading 1" active={editor?.isActive('heading', { level: 1 })} disabled={readonly} onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}><Heading1 size={20} /></ToolbarButton><ToolbarButton title="Heading 2" active={editor?.isActive('heading', { level: 2 })} disabled={readonly} onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}><Heading2 size={20} /></ToolbarButton></div><span className="toolbar-separator" /><div className="toolbar-group"><ToolbarButton title="Bullet list" active={editor?.isActive('bulletList')} disabled={readonly} onClick={() => editor?.chain().focus().toggleBulletList().run()}><List size={19} /></ToolbarButton><ToolbarButton title="Numbered list" active={editor?.isActive('orderedList')} disabled={readonly} onClick={() => editor?.chain().focus().toggleOrderedList().run()}><ListOrdered size={19} /></ToolbarButton></div><div className="toolbar-spacer" /><span className="toolbar-hint">{readonly ? <><LockKeyhole size={14} /> Read only</> : 'Local backup · server sync after pause'}</span></div><EditorContent editor={editor} className="editor-content" /></div>
      <div className="editor-bottom">{doc.role === 'owner' && <button className="delete-button" onClick={onDelete}><Trash2 size={15} /> Delete document</button>}<span>Made for ideas in progress <span>✦</span></span></div>
    </div>{sharing && <ShareDialog doc={doc} userId={userId} onClose={() => setSharing(false)} onError={onError} />}</div>;
}

function ShareDialog({ doc, userId, onClose, onError }) {
  const [shares, setShares] = useState([]);
  const [target, setTarget] = useState('');
  const [permission, setPermission] = useState('viewer');
  const [busy, setBusy] = useState(false);
  const owner = doc.role === 'owner';
  const reload = async () => { try { setShares(await api(userId, `/documents/${doc.id}/shares`)); } catch (e) { onError(e.message); } };
  useEffect(() => { reload(); }, []);
  const available = USERS.filter(u => u.id !== doc.ownerId && !shares.some(s => s.userId === u.id));
  async function grant() { if (!target) return; setBusy(true); try { await api(userId, `/documents/${doc.id}/shares`, { method: 'POST', body: JSON.stringify({ userId: target, permission }) }); setTarget(''); await reload(); } catch (e) { onError(e.message); } finally { setBusy(false); } }
  async function revoke(id) { try { await api(userId, `/documents/${doc.id}/shares/${id}`, { method: 'DELETE' }); await reload(); } catch (e) { onError(e.message); } }
  return <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}><div className="share-modal" role="dialog" aria-modal="true" aria-label="Share document"><div className="modal-head"><div><h2>Share this document</h2><p>Give teammates access to “{doc.title}”</p></div><button onClick={onClose} aria-label="Close"><X size={20} /></button></div>{owner && <div className="invite-row"><select aria-label="Choose teammate" value={target} onChange={e => setTarget(e.target.value)}><option value="">Choose a teammate</option>{available.map(u => <option key={u.id} value={u.id}>{u.name} · {u.email}</option>)}</select><select aria-label="Permission" value={permission} onChange={e => setPermission(e.target.value)}><option value="viewer">Viewer</option><option value="editor">Editor</option></select><button disabled={!target || busy} onClick={grant}>Share</button></div>}<div className="people-heading">PEOPLE WITH ACCESS</div><div className="person-row"><Avatar user={doc.owner} /><span><strong>{doc.owner.name}</strong><small>{doc.owner.email}</small></span><em>Owner</em></div>{shares.map(s => <div className="person-row" key={s.userId}><Avatar user={s.user} /><span><strong>{s.user.name}</strong><small>{s.user.email}</small></span><em>{s.permission}</em>{owner && <button className="revoke" onClick={() => revoke(s.userId)} title="Revoke access"><X size={16} /></button>}</div>)}<div className="modal-foot"><LockKeyhole size={14} /> Only the owner can change access.</div></div></div>;
}

createRoot(document.getElementById('root')).render(<App />);
