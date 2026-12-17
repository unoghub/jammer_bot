import { injectable } from "tsyringe";
import { SubcommandGroup } from "../../../core/commands/SubcommandGroup";
import { SlashCommandSubcommandBuilder, SlashCommandSubcommandGroupBuilder } from "discord.js";
import { Subcommand } from "../../../core/commands/Subcommand";
import { TeamChannelService } from "../services/TeamChannelService";
import { TeamOwnerGuard } from "../guards/teamOwnerGuard";
import type { CommandContext } from "../../../core/commands/CommandContext";
import { CommandError } from "../../../core/errors/CommandError";

@injectable()
export class CreateChannelSubcommand extends Subcommand {
  readonly data = new SlashCommandSubcommandBuilder()
    .setName("create")
    .setDescription("Create a new channel")
    .addStringOption((option) =>
      option
        .setName("type")
        .setDescription("The type of channel to create")
        .setRequired(true)
        .addChoices({ name: "Text", value: "text" }, { name: "Voice", value: "voice" }),
    );
  override readonly guards;

  constructor(
    teamOwnerGuard: TeamOwnerGuard,
    private readonly teamChannel: TeamChannelService,
  ) {
    super();
    this.guards = [teamOwnerGuard];
  }

  async execute(context: CommandContext): Promise<void> {
    await context.defer(true);
    const teamId = context.get(TeamOwnerGuard).teamId;
    const type = context.options.getString("type", true) as "text" | "voice";

    if (!context.guild) {
      throw new CommandError("This command can only be used in a guild", "GUILD_ONLY");
    }

    const result = await this.teamChannel.createChannel(context.guild, teamId, type);

    switch (result.result) {
      case "already_exists":
        await context.editReply({
          content: `The ${type} channel already exists`,
        });
        break;
      case "success":
        await context.editReply({
          content: `The ${type} channel has been created`,
        });
        break;
    }
  }
}

@injectable()
export class DeleteChannelSubcommand extends Subcommand {
  readonly data = new SlashCommandSubcommandBuilder()
    .setName("delete")
    .setDescription("Delete a new channel")
    .addStringOption((option) =>
      option
        .setName("type")
        .setDescription("The type of channel to delete")
        .setRequired(true)
        .addChoices({ name: "Text", value: "text" }, { name: "Voice", value: "voice" }),
    );
  override readonly guards;

  constructor(
    teamOwnerGuard: TeamOwnerGuard,
    private readonly teamChannel: TeamChannelService,
  ) {
    super();
    this.guards = [teamOwnerGuard];
  }

  async execute(context: CommandContext): Promise<void> {
    await context.defer(true);
    const teamId = context.get(TeamOwnerGuard).teamId;
    const type = context.options.getString("type", true) as "text" | "voice";

    if (!context.guild) {
      throw new CommandError("This command can only be used in a guild", "GUILD_ONLY");
    }

    const result = await this.teamChannel.deleteChannel(context.guild, teamId, type);

    switch (result.result) {
      case "not_found":
        await context.editReply({
          content: `The ${type} channel does not exist`,
        });
        break;
      case "success":
        await context.editReply({
          content: `The ${type} channel has been deleted`,
        });
        break;
    }
  }
}

@injectable()
export class ChannelSubcommandGroup extends SubcommandGroup {
  readonly data = new SlashCommandSubcommandGroupBuilder()
    .setName("channel")
    .setDescription("Manage channels");

  constructor(createCommand: CreateChannelSubcommand, deleteCommand: DeleteChannelSubcommand) {
    super();
    this.addSubcommand(createCommand);
    this.addSubcommand(deleteCommand);
  }
}
