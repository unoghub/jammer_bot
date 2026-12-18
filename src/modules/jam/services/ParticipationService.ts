import { singleton } from "tsyringe";
import { DatabaseService } from "../../../infrastructure/database/DatabaseService";
import { jamParticipants } from "../../../infrastructure/database/schema";
import { eq } from "drizzle-orm";
import type { GuildMember } from "discord.js";

export type ParticipantData = typeof jamParticipants.$inferSelect;

@singleton()
export class ParticipationService {
  constructor(private readonly db: DatabaseService) {}
  async new(member: GuildMember, data: { bio?: string }): Promise<ParticipantData | null> {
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

  async removeParticipant(userId: string): Promise<"success" | "not_registered"> {
    const db = this.db.db;

    const deleted = await db
      .delete(jamParticipants)
      .where(eq(jamParticipants.userId, userId))
      .returning({ id: jamParticipants.userId })
      .get();

    return deleted ? "success" : "not_registered";
  }

  async fetchParticipant(userId: string): Promise<ParticipantData | null> {
    const result = await this.db.db
      .select()
      .from(jamParticipants)
      .where(eq(jamParticipants.userId, userId))
      .get();

    return result ?? null;
  }

  async fetchAllParticipants(): Promise<ParticipantData[]> {
    const result = await this.db.db.select().from(jamParticipants).all();

    return result;
  }
}
