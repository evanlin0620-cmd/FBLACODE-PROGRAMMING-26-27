/** Navigation state for a move that must not be questioned: the form was just saved, deleted, or already asked about. */
export const LEAVE = { leave: true }

/** Logging out isn't a page change until the session has ended, so it asks here first. Null when nothing is unsaved. */
export const unsaved: { ask: (() => Promise<boolean>) | null } = { ask: null }
