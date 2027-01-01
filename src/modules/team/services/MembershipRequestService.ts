import { injectable } from "tsyringe";
import { DatabaseService } from "../../../infrastructure/database/DatabaseService";
import { jamTeamMemberRequests } from "../../../infrastructure/database/schema";
import { and, eq, lt, sql } from "drizzle-orm";
import { type TeamData } from "./TeamService";
import type { GuildMember, Message } from "discord.js";

export type MembershipRequestData = typeof jamTeamMemberRequests.$inferSelect;

@injectable()
export class MembershipRequestService {
  constructor(private readonly db: DatabaseService) {}

  async request(member: GuildMember, team: TeamData): Promise<MembershipRequestData | null> {
    const db = this.db.db;

    const creationDate = new Date();
    const expirationDate = new Date(creationDate.getTime() + 60 * 60 * 1000); // 1 hour from creation

    const [result] = await db
      .insert(jamTeamMemberRequests)
      .values({
        userId: member.id,
        teamId: team.teamId,
        type: "request",
        createdAt: creationDate,
        expiresAt: expirationDate,
      })
      .onConflictDoUpdate({
        target: [jamTeamMemberRequests.userId, jamTeamMemberRequests.teamId],
        set: {
          createdAt: sql`excluded.created_at`,
          expiresAt: sql`excluded.expires_at`,
        },
        setWhere: lt(jamTeamMemberRequests.expiresAt, creationDate),
      })
      .returning();

    return result ?? null;
  }

  async assignMessage(
    request: MembershipRequestData,
    message: Message,
  ): Promise<MembershipRequestData> {
    const db = this.db.db;
    const [out] = await db
      .update(jamTeamMemberRequests)
      .set({
        messageId: message.id,
      })
      .where(
        and(
          eq(jamTeamMemberRequests.userId, request.userId),
          eq(jamTeamMemberRequests.teamId, request.teamId),
        ),
      )
      .returning();

    if (!out) throw new Error("Failed to assign message to membership request");
    return out;
  }

  async fetchRequestFromMessage(message: Message): Promise<MembershipRequestData | null> {
    const db = this.db.db;
    const request = await db.query.jamTeamMemberRequests.findFirst({
      where: eq(jamTeamMemberRequests.messageId, message.id),
    });

    return request ?? null;
  }

  async fetchRequest(member: GuildMember, teamId: string): Promise<MembershipRequestData | null> {
    const db = this.db.db;

    const request = await db.query.jamTeamMemberRequests.findFirst({
      where: and(
        eq(jamTeamMemberRequests.userId, member.id),
        eq(jamTeamMemberRequests.teamId, teamId),
        eq(jamTeamMemberRequests.type, "request"),
      ),
    });

    return request ?? null;
  }

  async removeRequest(request: MembershipRequestData): Promise<MembershipRequestData | null> {
    const db = this.db.db;

    const [deleted] = await db
      .delete(jamTeamMemberRequests)
      .where(
        and(
          eq(jamTeamMemberRequests.userId, request.userId),
          eq(jamTeamMemberRequests.teamId, request.teamId),
          eq(jamTeamMemberRequests.type, "request"),
        ),
      )
      .returning();

    return deleted ?? null;
  }

  async accept(request: MembershipRequestData): Promise<"EXPIRED" | "ACCEPTED"> {
    if (request.expiresAt !== null && request.expiresAt <= new Date()) {
      await this.removeRequest(request);
      return "EXPIRED";
    }

    const db = this.db.db;
    await db.delete(jamTeamMemberRequests).where(eq(jamTeamMemberRequests.userId, request.userId));
    return "ACCEPTED";
  }

  async deny(request: MembershipRequestData): Promise<"EXPIRED" | "DENIED"> {
    await this.removeRequest(request);

    if (request.expiresAt !== null && request.expiresAt <= new Date()) return "EXPIRED";
    else return "DENIED";
  }
}
