import { SlashCommandSubcommandBuilder } from "discord.js";
import { Subcommand } from "../../../core/commands/Subcommand";
import type { CommandContext } from "../../../core/commands/CommandContext";
import { injectable } from "tsyringe";
import { SettingsService } from "../../../infrastructure/settings/SettingsService";
import { CommandError } from "../../../core/errors/CommandError";
import type { JamSettingKey } from "../../../infrastructure/settings/types";
import { SettingsSubcommandGroupFactory } from "../services/SettingsSubcommandGroupFactory";
import { SettingsCommandService } from "../services/SettingsCommandService";

@injectable()
export class SetSubcommand extends Subcommand {
  readonly data = new SlashCommandSubcommandBuilder()
    .setName("set")
    .setDescription("Set the value")
    .addStringOption((option) =>
      option.setName("value").setDescription("The value to set").setRequired(true),
    );

  constructor(
    private readonly settings: SettingsService,
    private readonly settingsCommand: SettingsCommandService,
  ) {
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
    console.log(this.settingsCommand.snakeCaseTranslationMap);
    const setting = this.settings.get(
      this.settingsCommand.snakeCaseTranslationMap.get(subcommandGroup) as JamSettingKey,
    );
    if (!setting) {
      throw new CommandError("Setting not found", "SETTING_NOT_FOUND");
    }

    const value = context.options.getString("value", true);
    setting.set(guildId, value);

    await context.editReply("Setting updated successfully");
  }
}
