import { injectable } from "tsyringe";
import type { Guard } from "../../../core/guards/Guard.ts";
import type { CommandContext } from "../../../core/commands/CommandContext.ts";
import type { GuardResult } from "../../../core/guards/GuardResult.ts";
import { ParticipationService, type ParticipantData } from "../services/ParticipationService.ts";
import { GuildMember } from "discord.js";

@injectable()
export class ParticipantGuard implements Guard<ParticipantData> {
  constructor(private readonly participation: ParticipationService) {}
  async check(context: CommandContext): Promise<GuardResult<ParticipantData>> {
    if (!context.member || !(context.member instanceof GuildMember)) {
      return { allowed: false, message: "NOT_IN_GUILD" };
    }
    const participantData = await this.participation.findParticipant(context.member);
    if (participantData) {
      return {
        allowed: true,
        data: participantData,
      };
    }
    return {
      allowed: false,
      message: "You must be a registered participant to use this command.",
    };
  }
}
