import type { DependencyContainer } from "tsyringe";
import { SettingsCommand } from "./commands/SettingsCommand";
import { CommandRegistry } from "../../core/commands/CommandRegistry";

export function registerSettingsCommands(container: DependencyContainer) {
  const commandRegistry = container.resolve(CommandRegistry);
  commandRegistry.register(container.resolve(SettingsCommand));
}
