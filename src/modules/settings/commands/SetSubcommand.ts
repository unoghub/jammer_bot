import { ApplicationCommandOptionType, SlashCommandSubcommandBuilder } from "discord.js";
import { Subcommand } from "../../../core/commands/Subcommand";
import type { CommandContext } from "../../../core/commands/CommandContext";
import { CommandError } from "../../../core/errors/CommandError";
import { SettingsCommandService } from "../services/SettingsCommandService";

export class SetSubcommand extends Subcommand {
  readonly data = new SlashCommandSubcommandBuilder()
    .setName("set")
    .setDescription("Set the value");

  constructor(private readonly settingsCommand: SettingsCommandService) {
    super();
  }

  async execute(context: CommandContext): Promise<void> {
    await context.defer(true);
    const guildId = context.guild?.id;
    if (!guildId) {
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

    const value = context.options.get("value", true);
    switch (value.type) {
      case ApplicationCommandOptionType.Role:
        setting.set(guildId, context.options.getRole("value", true).id);
        break;
      case ApplicationCommandOptionType.Channel:
        setting.set(guildId, context.options.getChannel("value", true).id);
        break;
    }

    await context.editReply("Setting updated successfully");
  }
}
