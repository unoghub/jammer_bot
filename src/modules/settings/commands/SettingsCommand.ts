import { PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import { Command } from "../../../core/commands/Command";
import { container, injectable } from "tsyringe";
import { SettingsSubcommandGroupFactory } from "../services/SettingsSubcommandGroupFactory";
import { SettingsService } from "../../../infrastructure/settings/SettingsService";

@injectable()
export class SettingsCommand extends Command {
  readonly data = new SlashCommandBuilder()
    .setName("settings")
    .setDescription("Manage your settings")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents);

  constructor(settings: SettingsService, factory: SettingsSubcommandGroupFactory) {
    super();
    for (const setting of settings.settings.values()) {
      const GroupClass = factory.create(setting);
      this.addSubcommandGroup(container.resolve(GroupClass));
    }
  }

  async execute(): Promise<void> {}
}
