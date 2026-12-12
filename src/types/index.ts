export type SessionStatus = 'completed' | 'cancelled';

export interface FocusSession {
  id: string;
  taskTitle: string;
  /** Time actually spent focusing (pauses excluded). */
  durationSeconds: number;
  /** Planned length of the session. */
  plannedSeconds: number;
  startedAt: string;
  completedAt: string;
  status: SessionStatus;
}
