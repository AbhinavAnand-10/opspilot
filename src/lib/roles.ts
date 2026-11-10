import type { Role } from './types';

/** Who may change data. VIEWER is read-only. */
export const canWrite = (role: Role) => role !== 'VIEWER';
/** Who may manage workspace-level actions such as loading sample data. */
export const canManage = (role: Role) => role === 'OWNER' || role === 'ADMIN';
