import type { Client, Stage } from './model';
export type SaveClient = (client: Client, message?: string) => boolean;
export type GoStage = (stage: Stage) => void;
