export type JobHandler = (payload: any) => Promise<void>;

export interface JobRegistry {
  [key: string]: JobHandler;
}
