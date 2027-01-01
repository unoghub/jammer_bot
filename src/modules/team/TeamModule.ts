import { ActionRowBuilder, ButtonBuilder, Guild, Message, type GuildMember } from "discord.js";
import { inject, singleton } from "tsyringe";
import {
  MembershipRequestService,
  type MembershipRequestData,
} from "./services/MembershipRequestService";
import { TeamService, type TeamData } from "./services/TeamService";
import { CommandError } from "../../core/errors/CommandError";
import { AcceptJoinButton } from "./buttons/AcceptJoinButton";
import { DiscordClient } from "../../infrastructure/discord/DiscordClient";
import { TOKENS } from "../../config/tokens";
import type { Config } from "../../config/Config";
import { DenyJoinButton } from "./buttons/DenyJoinButton";

@singleton()
export class TeamModule {
  constructor(
    private readonly membershipRequest: MembershipRequestService,
    private readonly team: TeamService,
    discord: DiscordClient,
    @inject(TOKENS.Config) config: Config,
    private readonly acceptJoinButton: AcceptJoinButton,
    private readonly denyJoinButton: DenyJoinButton,
    private readonly client: DiscordClient,
  ) {
    acceptJoinButton.clicked.connect(async (context) => {
      const requestData = await this.membershipRequest.fetchRequestFromMessage(context.message);
      if (!requestData) {
        await context.update({
          content: "This request is no longer valid.",
          components: [],
        });
        return;
      }

      if (!config.discordGuildId) throw new Error("Guild not set in .env");
      const guild = await discord.client.guilds.fetch(config.discordGuildId);

      await this.acceptJoin(guild, requestData);
    });
    denyJoinButton.clicked.connect(async (context) => {
      const requestData = await this.membershipRequest.fetchRequestFromMessage(context.message);
      if (!requestData) {
        await context.update({
          content: "This request is no longer valid.",
          components: [],
        });
        return;
      }

      if (!config.discordGuildId) throw new Error("Guild not set in .env");
      const guild = await discord.client.guilds.fetch(config.discordGuildId);

      await this.denyJoin(guild, requestData);
    });
  }

  async updateMessage(
    membershipRequest: MembershipRequestData,
    status: "ACCEPTED" | "DENIED" | "EXPIRED",
  ) {
    if (!membershipRequest.messageId) return;
    const owner = await this.team.getOwnerfromTeam(membershipRequest.teamId);
    if (!owner) throw new Error("Owner not found");

    const user = await this.client.client.users.fetch(owner.userId);
    const dmChannel = await user.createDM();

    const message = await dmChannel.messages.fetch(membershipRequest.messageId);

    switch (status) {
      case "ACCEPTED":
        await message.edit({
          content: `${membershipRequest.userId} has been accepted into your team.`,
          components: [],
        });
        return;
      case "DENIED":
        await message.edit({
          content: `${membershipRequest.userId} has been denied from joining your team.`,
          components: [],
        });
        return;
      case "EXPIRED":
        await message.edit({
          content: `${membershipRequest.userId}'s request to join your team has expired.`,
          components: [],
        });
        return;
    }
  }

  async acceptJoin(
    guild: Guild,
    request: MembershipRequestData,
  ): Promise<ReturnType<typeof this.membershipRequest.accept> | "MEMBER_NOT_FOUND"> {
    const member = await guild.members.fetch(request.userId).catch(() => null);
    if (!member) {
      return "MEMBER_NOT_FOUND";
    }
    const membershipRequestState = await this.membershipRequest.accept(request);
    if (membershipRequestState === "ACCEPTED") {
      const newMembership = await this.team.addTeamMember(member, request.teamId);
      if (typeof newMembership === "string")
        throw new CommandError(
          "Race condition: Membership state changed during join acceptance",
          "MEMBERSHIP_STATE_CHANGED",
        );
      this.updateMessage(request, "ACCEPTED");
      await member.send({
        content: `You have been accepted into the team "${request.teamId}".`,
      });
    }
    return membershipRequestState;
  }

  async denyJoin(
    guild: Guild,
    request: MembershipRequestData,
  ): Promise<ReturnType<typeof this.membershipRequest.deny> | "MEMBER_NOT_FOUND"> {
    const member = await guild.members.fetch(request.userId).catch(() => null);
    if (!member) {
      return "MEMBER_NOT_FOUND";
    }
    const membershipRequestState = await this.membershipRequest.deny(request);
    if (membershipRequestState === "DENIED") {
      this.updateMessage(request, "DENIED");
      await member.send({
        content: `Your request to join the team "${request.teamId}" has been denied.`,
      });
    }

    return membershipRequestState;
  }

  async requestJoin(
    member: GuildMember,
    team: TeamData,
  ): Promise<
    | "ALREADY_REQUESTED"
    | "ALREADY_MEMBER_OF_THIS_TEAM"
    | "ALREADY_MEMBER_OF_ANOTHER_TEAM"
    | MembershipRequestData
  > {
    const requesterMembership = await this.team.getMembership(member.id);
    if (requesterMembership)
      if (requesterMembership.teamId === team.teamId) return "ALREADY_MEMBER_OF_THIS_TEAM";
      else return "ALREADY_MEMBER_OF_ANOTHER_TEAM";

    const requestData = await this.membershipRequest.request(member, team);
    if (!requestData) return "ALREADY_REQUESTED";

    const ownerMembership = await this.team.getOwnerfromTeam(requestData.teamId);
    const ownerMember = ownerMembership
      ? await member.guild.members.fetch(ownerMembership.userId).catch(() => null)
      : null;
    if (!ownerMember)
      throw new CommandError("Internal Error: Could not find owner of team", "OWNER_NOT_FOUND");

    const requestMessage = await ownerMember.send({
      content: `${member.user.tag} has requested to join your team "${requestData.teamId}".`,
      components: [
        new ActionRowBuilder<ButtonBuilder>().addComponents(
          this.acceptJoinButton.data as ButtonBuilder,
          this.denyJoinButton.data as ButtonBuilder,
        ),
      ],
    });

    return await this.membershipRequest.assignMessage(requestData, requestMessage);
  }
}
