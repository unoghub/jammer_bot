import { container, injectable } from "tsyringe";
import { SettingsService } from "../../../infrastructure/settings/SettingsService";
import {
  ChannelType,
  DiscordAPIError,
  GuildChannel,
  TextChannel,
  VoiceChannel,
  type Guild,
} from "discord.js";
import { DatabaseService } from "../../../infrastructure/database/DatabaseService";
import { jamTeamChannels } from "../../../infrastructure/database/schema";
import { eq, and } from "drizzle-orm";
import { CommandError } from "../../../core/errors/CommandError";
import { TeamService } from "./TeamService";

@injectable()
export class TeamChannelService {
  constructor(
    private readonly db: DatabaseService,
    private readonly settings: SettingsService,
  ) {}

  async createChannel(
    guild: Guild,
    teamId: string,
    type: "text" | "voice",
  ): Promise<{ channel: TextChannel | VoiceChannel; result: "already_exists" | "success" }> {
    const category = await this.settings.get("teamCategory")?.get(guild.id);
    if (!category) {
      throw new Error("Team category is not set");
    }

    const [channel] = await this.db.db
      .select()
      .from(jamTeamChannels)
      .where(and(eq(jamTeamChannels.teamId, teamId), eq(jamTeamChannels.channelType, type)));

    if (channel) {
      try {
        const existingChannel = await guild.channels.fetch(channel.channelId);
        if (existingChannel) {
          return {
            channel: existingChannel as TextChannel | VoiceChannel,
            result: "already_exists",
          };
        }
      } catch (error) {
        if (!(error instanceof DiscordAPIError && error.code === 10003)) {
          throw error;
        }
      }

      await this.db.db
        .delete(jamTeamChannels)
        .where(and(eq(jamTeamChannels.teamId, teamId), eq(jamTeamChannels.channelType, type)));
    }

    // in case the channel gets deleted
    await guild.channels.fetch(category);

    var realType;
    switch (type) {
      case "text":
        realType = ChannelType.GuildText;
        break;
      case "voice":
        realType = ChannelType.GuildVoice;
        break;
    }

    var newChannel;
    try {
      newChannel = await guild.channels.create({
        name: `team-${teamId}`,
        type: realType as ChannelType.GuildText | ChannelType.GuildVoice,
        parent: category,
        permissionOverwrites: [
          {
            id: guild.roles.everyone.id,
            deny: ["ViewChannel"],
          },
        ],
      });
      this.settings.get("teamCategory");
    } catch (error) {
      if (error instanceof DiscordAPIError && error.code === 50013) {
        throw new CommandError(
          "I need the Manage Channels permission to create channels",
          "MISSING_PERMISSIONS",
        );
      }
      throw error;
    }

    await this.db.db.insert(jamTeamChannels).values({
      createdAt: new Date(),
      teamId,
      channelId: newChannel.id,
      channelType: type,
    });

    this.syncChannelPermissions(newChannel as GuildChannel, teamId);

    return { channel: (await newChannel) as TextChannel | VoiceChannel, result: "success" };
  }

  async deleteChannel(
    guild: Guild,
    teamId: string,
    type: "text" | "voice",
  ): Promise<{ result: "success" | "not_found" }> {
    const [channel] = await this.db.db
      .select()
      .from(jamTeamChannels)
      .where(and(eq(jamTeamChannels.teamId, teamId), eq(jamTeamChannels.channelType, type)));

    if (!channel) {
      throw new CommandError("Channel does not exist", "CHANNEL_NOT_FOUND");
    }

    try {
      const existingChannel = await guild.channels.fetch(channel.channelId);
      if (existingChannel) {
        await existingChannel.delete();
      }
    } catch (error) {
      if (error instanceof DiscordAPIError && error.code === 10003) {
        return { result: "not_found" };
      }
      throw error;
    }

    const [deleted] = await this.db.db
      .delete(jamTeamChannels)
      .where(and(eq(jamTeamChannels.teamId, teamId), eq(jamTeamChannels.channelType, type)))
      .returning();

    if (!deleted) {
      throw new CommandError("Channel does not exist in the database", "CHANNEL_NOT_FOUND");
    }

    return { result: "success" };
  }

  async syncAllChannels(guild: Guild) {
    const channels = await this.db.db.select().from(jamTeamChannels);

    await Promise.all(
      channels.map(async (channel) => {
        const guildChannel = await guild.channels.fetch(channel.channelId);
        if (!guildChannel) return;

        await this.syncChannelPermissions(guildChannel as GuildChannel);
      }),
    );
  }

  async setStaffPermissions(channel: GuildChannel) {
    const staffRoleId = await this.settings.get("staffRole")?.get(channel.guild.id);

    if (!staffRoleId) return;

    await channel.permissionOverwrites.edit(staffRoleId, { ViewChannel: true });
  }

  async syncChannelPermissions(channel: GuildChannel, teamId?: string) {
    var result;
    if (!teamId) {
      [result] = await this.db.db
        .select({ teamId: jamTeamChannels.teamId })
        .from(jamTeamChannels)
        .where(eq(jamTeamChannels.channelId, channel.id));
    } else {
      result = { teamId };
    }
    if (!result) return;

    const team = container.resolve(TeamService);
    const members = await team.getMembers(result.teamId);

    await Promise.all([
      channel.permissionOverwrites.edit(channel.guild.roles.everyone.id, { ViewChannel: false }),
      this.setStaffPermissions(channel),
      ...members.map((member) =>
        channel.permissionOverwrites.edit(member.userId, { ViewChannel: true }),
      ),
    ]);
  }

  async syncUserPermissions(guild: Guild, userId: string) {
    const team = container.resolve(TeamService);
    const membership = await team.fetchMembershipFromUser(userId);

    if (!membership) return;

    const channels = await this.db.db
      .select()
      .from(jamTeamChannels)
      .where(eq(jamTeamChannels.teamId, membership.teamId));

    await Promise.all(
      channels.map(async (channel) => {
        const guildChannel = await guild.channels.fetch(channel.channelId);
        if (!guildChannel) return;

        await (guildChannel as GuildChannel).permissionOverwrites.edit(userId, {
          ViewChannel: true,
        });
      }),
    );
  }

  async removeUserPermissions(guild: Guild, userId: string, teamId: string) {
    const channels = await this.db.db
      .select()
      .from(jamTeamChannels)
      .where(eq(jamTeamChannels.teamId, teamId));

    await Promise.all(
      channels.map(async (channel) => {
        const guildChannel = await guild.channels.fetch(channel.channelId);
        if (!guildChannel) return;

        await (guildChannel as GuildChannel).permissionOverwrites.edit(userId, {
          ViewChannel: null,
        });
      }),
    );
  }
}
