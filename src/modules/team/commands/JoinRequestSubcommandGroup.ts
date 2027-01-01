import { injectable } from "tsyringe";
import { SubcommandGroup } from "../../../core/commands/SubcommandGroup";
import { SlashCommandSubcommandBuilder, SlashCommandSubcommandGroupBuilder } from "discord.js";
import { CommandContext } from "../../../core/commands/CommandContext";
import { TeamOwnerGuard } from "../guards/teamOwnerGuard";
import { Subcommand } from "../../../core/commands/Subcommand";
import { MembershipRequestService } from "../services/MembershipRequestService";
import { ParticipantGuard } from "../../jam/guards/ParticipantGuard";
import { TeamService } from "../services/TeamService";
import type { AutocompleteContext } from "../../../core/commands/AutocompleteContext";
import { TeamModule } from "../TeamModule";
import { CommandError } from "../../../core/errors/CommandError";

@injectable()
export class JoinAcceptSubcommand extends Subcommand {
  readonly data = new SlashCommandSubcommandBuilder()
    .setName("accept")
    .setDescription("Accept a join request")
    .addUserOption((option) =>
      option.setName("user").setDescription("The user to accept").setRequired(true),
    );
  override readonly guards;

  constructor(
    private readonly teamModule: TeamModule,
    private readonly teamService: TeamService,
    private readonly membershipRequest: MembershipRequestService,
    teamOwnerGuard: TeamOwnerGuard,
  ) {
    super();
    this.guards = [teamOwnerGuard];
  }

  async execute(context: CommandContext): Promise<void> {
    await context.defer(true);
    const targetUser = context.interaction.options.getUser("user", true).id;
    const targetMember = await context.guild.members.fetch(targetUser);
    if (!targetMember) {
      await context.editReply("The specified user is not a member of this server.");
      return;
    }

    const membershipState = context.get(TeamOwnerGuard);
    const targetMembership = await this.teamService.getMembership(targetMember.id);
    if (targetMembership) {
      if (targetMembership.teamId === membershipState.teamId) {
        await context.editReply("This user is already a member of your team.");
        return;
      }
      await context.editReply("This user is already a member of another team.");
      return;
    }

    const request = await this.membershipRequest.fetchRequest(targetMember, membershipState.teamId);
    if (!request) {
      await context.editReply("The user has not requested to join your team.");
      return;
    }

    switch (await this.teamModule.acceptJoin(context.guild, request)) {
      case "ACCEPTED":
        await context.editReply("The user has been accepted into your team.");
        return;
      case "EXPIRED":
        await context.editReply("The user's request to join your team has expired.");
        return;
      case "MEMBER_NOT_FOUND":
        throw new CommandError(
          "The user is no longer a member of this server.",
          "MEMBER_NOT_FOUND",
        );
    }
  }
}

@injectable()
export class JoinDenySubcommand extends Subcommand {
  readonly data = new SlashCommandSubcommandBuilder()
    .setName("deny")
    .setDescription("Deny a join request")
    .addUserOption((option) =>
      option.setName("user").setDescription("The user to deny").setRequired(true),
    );
  override readonly guards;

  constructor(
    private readonly teamModule: TeamModule,
    private readonly membershipRequest: MembershipRequestService,
    teamOwnerGuard: TeamOwnerGuard,
  ) {
    super();
    this.guards = [teamOwnerGuard];
  }

  async execute(context: CommandContext): Promise<void> {
    await context.defer(true);
    const targetUser = context.interaction.options.getUser("user", true).id;
    const targetMember = await context.guild.members.fetch(targetUser);
    if (!targetMember) {
      await context.editReply("The specified user is not a member of this server.");
      return;
    }
    const membershipState = context.get(TeamOwnerGuard);

    const request = await this.membershipRequest.fetchRequest(targetMember, membershipState.teamId);
    if (!request) {
      await context.editReply("The user has not requested to join your team.");
      return;
    }

    switch (await this.teamModule.denyJoin(context.guild, request)) {
      case "DENIED":
        await context.editReply("User has been denied into the team.");
        return;
      case "EXPIRED":
        await context.editReply("The user's request to join your team has expired.");
        return;
      case "MEMBER_NOT_FOUND":
        throw new CommandError(
          "The user is no longer a member of this server.",
          "MEMBER_NOT_FOUND",
        );
    }
  }
}

@injectable()
export class JoinRequestSubcommand extends Subcommand {
  readonly data = new SlashCommandSubcommandBuilder()
    .setName("request")
    .setDescription("Request to join a team")
    .addStringOption((option) =>
      option
        .setName("team_name")
        .setDescription("The team you want to join")
        .setRequired(true)
        .setAutocomplete(true),
    );
  override readonly guards;

  constructor(
    private readonly team: TeamModule,
    private readonly teamService: TeamService,
    participantGuard: ParticipantGuard,
  ) {
    super();
    this.guards = [participantGuard];
  }

  async execute(context: CommandContext): Promise<void> {
    await context.defer(true);
    const team = context.interaction.options.getString("team_name", true);
    const targetTeam = await this.teamService.getTeam(team);
    if (!targetTeam) {
      await context.editReply(`The team **${team}** does not exist.`);
      return;
    }

    const result = await this.team.requestJoin(context.member, targetTeam);
    if (typeof result === "string")
      switch (result) {
        case "ALREADY_MEMBER_OF_THIS_TEAM":
          await context.editReply(`You are already a member of the team **${team}**.`);
          return;
        case "ALREADY_MEMBER_OF_ANOTHER_TEAM":
          await context.editReply(
            `You are already a member of another team. You must leave your current team before joining a new one.`,
          );
          return;
        case "ALREADY_REQUESTED":
          await context.editReply(`You have already requested to join the team **${team}**.`);
          return;
        default:
          throw new Error("Unexpected result from membership request");
      }

    await context.editReply(
      `Your request to join the team **${team}** has been sent. The team owner will be notified.`,
    );
  }

  override async autocomplete(context: AutocompleteContext): Promise<void> {
    const focusedValue = context.options.getFocused();
    const choices = await this.teamService.getTeams();
    const filtered = choices.filter((choice) => choice?.startsWith(focusedValue));
    await context.respond(filtered.map((choice) => ({ name: choice, value: choice })));
  }
}

@injectable()
export class JoinSubcommandGroup extends SubcommandGroup {
  readonly data = new SlashCommandSubcommandGroupBuilder()
    .setName("join")
    .setDescription("Commands related to joining teams");

  constructor(
    requestJoinCommand: JoinRequestSubcommand,
    joinDenyCommand: JoinDenySubcommand,
    joinAcceptCommand: JoinAcceptSubcommand,
  ) {
    super();
    this.addSubcommand(requestJoinCommand);
    this.addSubcommand(joinDenyCommand);
    this.addSubcommand(joinAcceptCommand);
  }

  async execute(): Promise<void> {}
}
