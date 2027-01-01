import { type DependencyContainer } from "tsyringe";
import { CommandRegistry } from "../../core/commands/CommandRegistry.ts";
import { TeamCommand } from "./commands/TeamCommand.ts";
import { ButtonRegistry } from "../../core/buttons/ButtonRegistry.ts";
import { AcceptJoinButton } from "./buttons/AcceptJoinButton.ts";
import { DenyJoinButton } from "./buttons/DenyJoinButton.ts";

export function registerTeamModule(container: DependencyContainer): void {
  const commandRegistry = container.resolve(CommandRegistry);
  commandRegistry.register(container.resolve(TeamCommand));
  const buttonRegistry = container.resolve(ButtonRegistry);
  buttonRegistry.register(container.resolve(AcceptJoinButton));
  buttonRegistry.register(container.resolve(DenyJoinButton));
}
