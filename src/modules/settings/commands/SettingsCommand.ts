import { PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import { Command } from "../../../core/commands/Command";
import { container, injectable } from "tsyringe";
import type { CommandContext } from "../../../core/commands/CommandContext";
import { SettingsSubcommandGroupFactory } from "../services/SettingsSubcommandGroupFactory";
import { SettingsService } from "../../../infrastructure/settings/SettingsService";
import type { JamSettingKey } from "../../../infrastructure/settings/types";

@injectable()
export class SettingsCommand extends Command {
  readonly data = new SlashCommandBuilder()
    .setName("settings")
    .setDescription("Manage your settings")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents);

  constructor(settings: SettingsService, factory: SettingsSubcommandGroupFactory) {
    super();
    for (const key of settings.settings.keys()) {
      const GroupClass = factory.create(key);
      this.addSubcommandGroup(container.resolve(GroupClass));
    }
  }

  async execute(): Promise<void> {}
}
