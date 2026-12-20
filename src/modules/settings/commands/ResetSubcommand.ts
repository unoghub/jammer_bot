import { SlashCommandSubcommandBuilder } from "discord.js";
import { Subcommand } from "../../../core/commands/Subcommand";
import type { CommandContext } from "../../../core/commands/CommandContext";
import { injectable } from "tsyringe";
import { CommandError } from "../../../core/errors/CommandError";
import { SettingsCommandService } from "../services/SettingsCommandService";

@injectable()
export class ResetSubcommand extends Subcommand {
  readonly data = new SlashCommandSubcommandBuilder()
    .setName("reset")
    .setDescription("Reset the value");

  constructor(private readonly settingsCommand: SettingsCommandService) {
    super();
  }

  async execute(context: CommandContext): Promise<void> {
    await context.defer(true);
    const guild = context.guild;
    if (!guild) {
      throw new CommandError("Command not used in server", "NO_SERVER");
    }
    const subcommandGroup = context.subcommandGroup;
    if (!subcommandGroup) {
      throw new CommandError("No setting provided", "NO_SETTING");
    }
    const setting = this.settingsCommand.snakeCaseSettingsMap.get(subcommandGroup);
    if (!setting) {
      throw new CommandError("Setting not found", "SETTING_NOT_FOUND");
    }

    setting.set(guild, null);

    await context.editReply("Setting updated successfully");
  }
}
