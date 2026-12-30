const key = (userId, documentId) => `draftspace:draft:${userId}:${documentId}`;

export function readDraft(userId, documentId) {
  try {
    const draft = JSON.parse(localStorage.getItem(key(userId, documentId)));
    return draft?.content?.type === 'doc' && typeof draft.title === 'string' ? draft : null;
  } catch { return null; }
}

export function writeDraft(userId, documentId, draft) {
  try { localStorage.setItem(key(userId, documentId), JSON.stringify(draft)); return true; }
  catch { return false; }
}

export function clearDraft(userId, documentId) {
  try { localStorage.removeItem(key(userId, documentId)); } catch { /* storage may be disabled */ }
}
