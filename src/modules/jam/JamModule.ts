import type { Guild, GuildMember, User } from "discord.js";
import { injectable } from "tsyringe";
import { ParticipationService, type ParticipantData } from "./services/ParticipationService";
import type { RoleService } from "./services/RoleService";
import { CommandError } from "../../core/errors/CommandError";

@injectable()
export class JamModule {
  constructor(
    private readonly participation: ParticipationService,
    private readonly role: RoleService,
  ) {}

  async addParticipant(member: GuildMember): Promise<ParticipantData> {
    const participant = await this.participation.new(member, {});

    if (participant) {
      this.role.giveRole(member, "participant");
    } else {
      throw new CommandError("You are already registered for the jam!", "ALREADY_REGISTERED");
    }

    return participant;
  }
}
