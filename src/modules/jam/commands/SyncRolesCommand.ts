import { injectable } from "tsyringe";
import { Command } from "../../../core/commands/Command";
import { PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import type { CommandContext } from "../../../core/commands/CommandContext";
import { RoleService } from "../services/RoleService";

@injectable()
export class SyncRolesCommand extends Command {
  readonly data = new SlashCommandBuilder()
    .setName("sync_roles")
    .setDescription("Syncs roles for participants and staff")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents)
    .addStringOption((option) =>
      option
        .setName("role")
        .setDescription("The role to sync")
        .setRequired(false)
        .addChoices(
          { name: "Staff", value: "staff" },
          { name: "Participant", value: "participant" },
        ),
    );

  override readonly cooldown;
  constructor(private readonly role: RoleService) {
    super();
    this.cooldown = 30;
  }

  async execute(context: CommandContext): Promise<void> {
    await context.defer(true);

    switch (context.options.getString("role")) {
      case "staff":
        await this.role.syncRoles(context.guild, "staff");
        await context.editReply("Staff roles synced successfully.");
        break;
      case "participant":
        await this.role.syncRoles(context.guild, "participant");
        await context.editReply("Participant roles synced successfully.");
        break;
      default:
        await Promise.all([
          this.role.syncRoles(context.guild, "participant"),
          this.role.syncRoles(context.guild, "staff"),
        ]);
        await context.editReply("Roles synced successfully.");
    }
  }
}
