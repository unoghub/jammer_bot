import type { DependencyContainer } from "tsyringe";
import { CommandRegistry } from "../../core/commands/CommandRegistry.ts";
import { JamCommand } from "./commands/JamCommand.ts";
import { SyncRolesCommand } from "./commands/SyncRolesCommand.ts";

export function registerJamModule(container: DependencyContainer): void {
  const commandRegistry = container.resolve(CommandRegistry);
  commandRegistry.register(container.resolve(JamCommand));
  commandRegistry.register(container.resolve(SyncRolesCommand));
}
