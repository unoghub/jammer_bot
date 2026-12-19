import { singleton } from "tsyringe";
import { DatabaseService } from "../../../infrastructure/database/DatabaseService";
import { jamParticipants } from "../../../infrastructure/database/schema";
import { eq } from "drizzle-orm";
import type { GuildMember } from "discord.js";

export type ParticipantData = typeof jamParticipants.$inferSelect;

@singleton()
export class ParticipationService {
  constructor(private readonly db: DatabaseService) {}
  async register(member: GuildMember, data: { bio?: string }): Promise<ParticipantData | null> {
    const db = this.db.db;

    const participant = await db
      .insert(jamParticipants)
      .values({
        userId: member.id,
        name: member.user.username ?? `user_${member.id}`,
        joinedAt: new Date(),
        bio: data?.bio ?? null,
      })
      .onConflictDoNothing()
      .returning()
      .get();

    return participant;
  }

  async unregister(member: GuildMember): Promise<ParticipantData | null> {
    const db = this.db.db;

    const deleted = await db
      .delete(jamParticipants)
      .where(eq(jamParticipants.userId, member.id))
      .returning()
      .get();

    return deleted ?? null;
  }

  async findParticipant(member: GuildMember): Promise<ParticipantData | null> {
    const result = await this.db.db
      .select()
      .from(jamParticipants)
      .where(eq(jamParticipants.userId, member.id))
      .get();

    return result ?? null;
  }

  async listParticipants(): Promise<ParticipantData[]> {
    const result = await this.db.db.select().from(jamParticipants).all();

    return result;
  }
}
