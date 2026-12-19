import { GuildMember, SlashCommandSubcommandBuilder } from "discord.js";
import type { CommandContext } from "../../../core/commands/CommandContext";
import { injectable } from "tsyringe";
import { Subcommand } from "../../../core/commands/Subcommand";
import { CommandError } from "../../../core/errors/CommandError";
import { JamModule } from "../JamModule";
import { ParticipationService } from "../services/ParticipationService";

@injectable()
export class LeaveJamSubcommand extends Subcommand {
  readonly data = new SlashCommandSubcommandBuilder()
    .setName("leave")
    .setDescription("Leave the game jam");

  constructor(
    private readonly jam: JamModule,
    private readonly participant: ParticipationService,
  ) {
    super();
  }

  async execute(context: CommandContext): Promise<void> {
    await context.defer(true);
    if (!context.member || !(context.member instanceof GuildMember)) {
      throw new CommandError("This command can only be used in a server", "NOT_IN_GUILD");
    }

    if (!(await this.participant.findParticipant(context.member))) {
      await context.editReply("You are not registered for the jam!");
      return;
    }

    const prompt = await context.confirmPrompt("Are you sure you want to leave the jam?");
    if (prompt === "no") {
      await context.editReply("You have chosen to stay in the jam!");
      return;
    }

    const result = await this.jam.removeParticipant(context.member);
    if (result === "NOT_REGISTERED") {
      throw new CommandError(
        "This user was not registered for the jam. Probable race condition.",
        "NOT_REGISTERED",
      );
    } else {
      await context.editReply("You have successfully left the jam!");
    }
  }
}
