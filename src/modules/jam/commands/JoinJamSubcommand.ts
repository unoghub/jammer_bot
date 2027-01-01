import { SlashCommandSubcommandBuilder } from "discord.js";
import type { CommandContext } from "../../../core/commands/CommandContext";
import { injectable } from "tsyringe";
import { Subcommand } from "../../../core/commands/Subcommand";
import { JamModule } from "../JamModule";

@injectable()
export class JoinJamSubcommand extends Subcommand {
  readonly data = new SlashCommandSubcommandBuilder()
    .setName("join")
    .setDescription("Join a game jam");

  constructor(private readonly jam: JamModule) {
    super();
  }

  async execute(context: CommandContext): Promise<void> {
    await context.defer(true);
    const result = await this.jam.addParticipant(context.member);
    if (result === "ALREADY_REGISTERED") {
      await context.editReply({ content: "You are already registered for the jam!" });
    } else {
      await context.editReply({ content: "You have successfully joined the jam!" });
    }
  }
}
