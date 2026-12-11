import { injectable } from "tsyringe";
import { SubcommandGroup } from "../../../core/commands/SubcommandGroup";
import { ChannelType, SlashCommandSubcommandGroupBuilder } from "discord.js";
import { SetSubcommand } from "../commands/SetSubcommand";
import { ResetSubcommand } from "../commands/ResetSubcommand";
import { SettingsCommandService } from "./SettingsCommandService";
import type { BotSetting } from "../../../infrastructure/settings/BotSetting";
import type { SettingType } from "../../../infrastructure/settings/types";

@injectable()
export class SettingsSubcommandGroupFactory {
  constructor(private readonly settingsCommand: SettingsCommandService) {}

  // evil ass function
  create(setting: BotSetting) {
    const name = setting.key;
    const commandName = name.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
    this.settingsCommand.snakeCaseSettingsMap.set(commandName, setting);

    const set = new SetSubcommand(this.settingsCommand);
    this.generateOption(set, setting.settingType);

    @injectable()
    class GeneratedSettingsGroup extends SubcommandGroup {
      readonly data = new SlashCommandSubcommandGroupBuilder()
        .setName(commandName)
        .setDescription(`Manage ${name}`);

      constructor(reset: ResetSubcommand) {
        super();

        this.addSubcommand(set);
        this.addSubcommand(reset);
      }
    }

    return GeneratedSettingsGroup;
  }

  generateOption(subcommand: SetSubcommand, type: SettingType) {
    switch (type) {
      case "role":
        subcommand.data.addRoleOption((option) =>
          option.setName("value").setDescription("The role to set").setRequired(true),
        );
        return;
      case "channel.category":
        subcommand.data.addChannelOption((option) =>
          option
            .setName("value")
            .setDescription("The category to set")
            .setRequired(true)
            .addChannelTypes(ChannelType.GuildCategory),
        );
        return;
    }
  }
}
