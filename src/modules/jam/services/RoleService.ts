import { DiscordAPIError, GuildMember, type Guild, type Role } from "discord.js";
import { container, injectable } from "tsyringe";
import { SettingsService } from "../../../infrastructure/settings/SettingsService";
import { ParticipationService } from "./ParticipationService";
import { CommandError } from "../../../core/errors/CommandError";
import { AppEventBus } from "../../../core/events/AppEventBus";

type RoleTypes = "participant" | "staff";

@injectable()
export class RoleService {
  constructor(
    private readonly settings: SettingsService,
    appEventBus: AppEventBus,
  ) {
    const participantRoleSetting = this.settings.get("participantRole");
    const staffRoleSetting = this.settings.get("staffRole");
    appEventBus.on("roleDeleted", async (role) => {
      if (role.id === (await participantRoleSetting.get(role.guild))) {
        participantRoleSetting.set(role.guild, null);
      } else if (role.id === (await staffRoleSetting.get(role.guild))) {
        staffRoleSetting.set(role.guild, null);
      }
    });

    participantRoleSetting.onChange(async (event) => {
      if (!event.newValue) return;
      await this.syncRoles(event.guild, "participant");
    });
    staffRoleSetting.onChange(async (event) => {
      if (!event.newValue) return;
      await this.syncRoles(event.guild, "staff");
    });
  }

  private async getRole(guild: Guild, type: RoleTypes): Promise<Role | null> {
    const setting = type === "participant" ? "participantRole" : "staffRole";
    const roleId = await this.settings.get(setting).get(guild);

    return roleId ? guild.roles.fetch(roleId) : null;
  }

  private async assignRole(member: GuildMember, role: Role) {
    if (member.roles.cache.has(role.id)) return;

    try {
      await member.roles.add(role);
    } catch (error) {
      if (error instanceof DiscordAPIError && error.code === 50013) {
        throw new CommandError(
          "I don't have Manage Roles permission to assign the role.",
          "MISSING_PERMISSIONS",
        );
      }
      throw error;
    }
  }

  async syncRoles(guild: Guild, type: RoleTypes) {
    const role = await this.getRole(guild, type);
    if (!role) return;

    switch (type) {
      case "participant": {
        const participationService = container.resolve(ParticipationService);
        const participants = await participationService.listParticipants();

        await Promise.all(
          participants.map(async (participant) => {
            const member = await guild.members.fetch(participant.userId).catch(() => null);
            if (!member) return;

            await this.assignRole(member, role);
          }),
        );
        break;
      }

      case "staff":
        break;
    }
  }

  async giveRole(member: GuildMember, type: RoleTypes) {
    const role = await this.getRole(member.guild, type);
    if (!role) return;

    await this.assignRole(member, role);
  }

  async removeRole(member: GuildMember, type: RoleTypes) {
    const role = await this.getRole(member.guild, type);
    if (!role) return;

    if (!member.roles.cache.has(role.id)) return;

    try {
      await member.roles.remove(role);
    } catch (error) {
      if (error instanceof DiscordAPIError && error.code === 50013) {
        throw new CommandError(
          "I don't have Manage Roles permission to remove the role.",
          "MISSING_PERMISSIONS",
        );
      }
      throw error;
    }
  }
}
