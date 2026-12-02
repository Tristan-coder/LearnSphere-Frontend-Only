import { createContext, useContext } from "react";
import type { Database, User } from "../domain/types";
import type { Command } from "../domain/commands";
export type Workspace = {
  db: Database;
  actor: User;
  run: (
    command: Command,
    message?: string,
  ) => Promise<{ ok: boolean; id?: string }>;
  switchTo: (id: string) => void;
  reset: () => Promise<void>;
};
export const WorkspaceContext = createContext<Workspace | null>(null);
export const useWorkspace = () => {
  const value = useContext(WorkspaceContext);
  if (!value) throw Error("Workspace not initialized");
  return value;
};
