import type { GuildMember } from "discord.js";
import { injectable } from "tsyringe";
import { ParticipationService, type ParticipantData } from "./services/ParticipationService";
import { RoleService } from "./services/RoleService";

@injectable()
export class JamModule {
  constructor(
    private readonly participation: ParticipationService,
    private readonly role: RoleService,
  ) {}

  async addParticipant(member: GuildMember): Promise<ParticipantData | "ALREADY_REGISTERED"> {
    const participant = await this.participation.register(member, {});

    if (participant) {
      await this.role.giveRole(member, "participant");
      return participant;
    } else {
      return "ALREADY_REGISTERED";
    }
  }

  async removeParticipant(member: GuildMember): Promise<ParticipantData | "NOT_REGISTERED"> {
    const participant = await this.participation.unregister(member);

    if (participant) {
      await this.role.removeRole(member, "participant");
      return participant;
    } else {
      return "NOT_REGISTERED";
    }
  }
}
