import { injectable } from "tsyringe";
import { Command } from "../../../core/commands/Command";
import { CategoryChannel, PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import type { CommandContext } from "../../../core/commands/CommandContext";
import type { SettingsService } from "../../../infrastructure/settings/SettingsService";
import { CommandError } from "../../../core/errors/CommandError";

@injectable()
export class UpdateCategoryPermissions extends Command {
  readonly data = new SlashCommandBuilder()
    .setName("update-category-permissions")
    .setDescription("Updates the permissions for the game jam team category in the server")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents);

  constructor(private readonly settings: SettingsService) {
    super();
  }

  async execute(context: CommandContext): Promise<void> {
    await context.defer(true);

    const categorySetting = await this.settings.get("teamCategory").get(context.guild);

    if (!categorySetting) {
      context.editReply(
        "No team category is set for this server. Please set one using the `/settings team_category set` command",
      );
      return;
    }

    const categoryChannel = (await context.guild.channels.fetch(
      categorySetting,
    )) as CategoryChannel;
    if (!categoryChannel) {
      throw new CommandError(
        "The team category channel could not be found. Is the channel deleted?",
      );
    }

    const participantRoleSetting = await this.settings.get("participantRole").get(context.guild);
    if (!participantRoleSetting) {
      context.editReply(
        "No participant role is set for this server. Please set one using the `/settings participant_role set` command",
      );
      return;
    }

    const staffRoleSetting = await this.settings.get("staffRole").get(context.guild);

    await categoryChannel.permissionOverwrites.edit(context.guild.roles.everyone.id, {
      ViewChannel: false,
    });
    await categoryChannel.permissionOverwrites.edit(participantRoleSetting, {
      ViewChannel: true,
      SendMessages: false,
    });
    if (staffRoleSetting) {
      await categoryChannel.permissionOverwrites.edit(staffRoleSetting, {
        ViewChannel: true,
        SendMessages: true,
      });
    }

    await context.editReply("Category permissions updated successfully.");
  }
}
