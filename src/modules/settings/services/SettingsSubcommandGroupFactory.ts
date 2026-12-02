import { injectable } from "tsyringe";
import { SubcommandGroup } from "../../../core/commands/SubcommandGroup";
import { SlashCommandSubcommandGroupBuilder } from "discord.js";
import { SetSubcommand } from "../commands/SetSubcommand";
import { ResetSubcommand } from "../commands/ResetSubcommand";
import type { JamSettingKey } from "../../../infrastructure/settings/types";
import { SettingsCommandService } from "./SettingsCommandService";

@injectable()
export class SettingsSubcommandGroupFactory {
  constructor(private readonly settingsCommand: SettingsCommandService) {}

  // evil ass function
  create(name: JamSettingKey) {
    const commandName = name.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
    this.settingsCommand.snakeCaseTranslationMap.set(commandName, name);

    @injectable()
    class GeneratedSettingsGroup extends SubcommandGroup {
      readonly data = new SlashCommandSubcommandGroupBuilder()
        .setName(commandName)
        .setDescription(`Manage ${name}`);

      constructor(set: SetSubcommand, reset: ResetSubcommand) {
        super();

        this.addSubcommand(set);
        this.addSubcommand(reset);
      }
    }

    return GeneratedSettingsGroup;
  }
}
