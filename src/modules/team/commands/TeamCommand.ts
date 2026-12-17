import { injectable } from "tsyringe";
import { Command } from "../../../core/commands/Command";
import { SlashCommandBuilder } from "discord.js";
import { JoinTeamSubcommand } from "./JoinTeamSubcommand";
import { CreateTeamSubcommand } from "./CreateTeamSubcommand";
import { TeamKickSubcommand } from "./TeamKickSubcommand";
import { JoinRequestSubcommandGroup } from "./JoinRequestSubcommandGroup";
import { TeamLeaveSubcommand } from "./TeamLeaveSubcommand";
import { TeamTransferOwnerSubcommand } from "./TeamTransferOwnerSubcommand";
import { ChannelSubcommandGroup } from "./ChannelSubcommandGroup";

@injectable()
export class TeamCommand extends Command {
  readonly data = new SlashCommandBuilder().setName("team").setDescription("Manage your team");

  constructor(
    createTeamCommand: CreateTeamSubcommand,
    joinTeamCommand: JoinTeamSubcommand,
    joinRequestCommands: JoinRequestSubcommandGroup,
    teamKickCommand: TeamKickSubcommand,
    teamLeaveCommand: TeamLeaveSubcommand,
    teamTransferOwnerCommand: TeamTransferOwnerSubcommand,
    channelSubcommandGroup: ChannelSubcommandGroup,
  ) {
    super();
    this.addSubcommand(joinTeamCommand);
    this.addSubcommand(createTeamCommand);
    this.addSubcommandGroup(joinRequestCommands);
    this.addSubcommand(teamKickCommand);
    this.addSubcommand(teamLeaveCommand);
    this.addSubcommand(teamTransferOwnerCommand);
    this.addSubcommandGroup(channelSubcommandGroup);
  }

  async execute(): Promise<void> {}
}
