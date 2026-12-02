import { SlashCommandSubcommandBuilder } from "discord.js";
import { Subcommand } from "../../../core/commands/Subcommand";
import type { CommandContext } from "../../../core/commands/CommandContext";
import { injectable } from "tsyringe";

@injectable()
export class ResetSubcommand extends Subcommand {
  readonly data = new SlashCommandSubcommandBuilder()
    .setName("reset")
    .setDescription("Reset the value");

  async execute(context: CommandContext): Promise<void> {}
}
