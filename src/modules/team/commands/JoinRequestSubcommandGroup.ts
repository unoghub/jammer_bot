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
    private readonly membershipRequest: MembershipRequestService,
    teamOwnerGuard: TeamOwnerGuard,
  ) {
    super();
    this.guards = [teamOwnerGuard];
  }

  async execute(context: CommandContext): Promise<void> {
    await context.defer(true);
    const targetUser = context.interaction.options.getUser("user", true).id;
    const membershipState = context.get(TeamOwnerGuard);

    const result = await this.membershipRequest.accept(
      context.guild,
      targetUser,
      membershipState.teamId,
    );
    switch (result.status) {
      case "not_found":
        await context.editReply("The user has not requested to join your team.");
        return;
      case "accepted":
        await context.editReply("User has been accepted into the team.");
        return;
      case "expired":
        await context.editReply("The user's request to join your team has expired.");
        return;
      case "already_member":
        await context.editReply("This user is already a member of another team.");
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
    private readonly membershipRequest: MembershipRequestService,
    teamOwnerGuard: TeamOwnerGuard,
  ) {
    super();
    this.guards = [teamOwnerGuard];
  }

  async execute(context: CommandContext): Promise<void> {
    await context.defer(true);
    const targetUser = context.interaction.options.getUser("user", true).id;
    const membershipState = context.get(TeamOwnerGuard);

    const result = await this.membershipRequest.deny(targetUser, membershipState.teamId);
    switch (result.status) {
      case "not_found":
        await context.editReply("The user has not requested to join your team.");
        return;
      case "denied":
        await context.editReply("User has been denied into the team.");
        return;
      case "expired":
        await context.editReply("The user's request to join your team has expired.");
        return;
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
    private readonly membershipRequest: MembershipRequestService,
    private readonly team: TeamService,
    participantGuard: ParticipantGuard,
  ) {
    super();
    this.guards = [participantGuard];
  }

  async execute(context: CommandContext): Promise<void> {
    await context.defer(true);
    const team = context.interaction.options.getString("team_name", true);
    await this.membershipRequest.request(context.interaction.user.id, team);
    await context.editReply(
      `Your request to join the team **${team}** has been sent. The team owner will be notified.`,
    );
  }

  override async autocomplete(context: AutocompleteContext): Promise<void> {
    const focusedValue = context.options.getFocused();
    const choices = await this.team.getTeams();
    const filtered = choices.filter((choice) => choice.startsWith(focusedValue));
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
