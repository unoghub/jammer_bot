import { sql } from "drizzle-orm";
import { primaryKey, integer, sqliteTable, text, check } from "drizzle-orm/sqlite-core";

export const guildSettings = sqliteTable("guild_settings", {
  guildId: text("guild_id").primaryKey(),
  logChannelId: text("log_channel_id"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

export const jamSettings = sqliteTable("jam_settings", {
  guild: text("guild_id").primaryKey(),
  participantRole: text("participant_role"),
  staffRole: text("staff_role"),
  teamCategory: text("team_category"),
});

export const jamParticipants = sqliteTable("jam_participants", {
  userId: text("user_id").primaryKey(),
  name: text("name").notNull(),
  bio: text("bio"),
  joinedAt: integer("joined_at", { mode: "timestamp" }),
});

export const jamTeams = sqliteTable(
  "jam_teams",
  {
    teamId: text("team_id").primaryKey(),
    createdAt: integer("created_at", { mode: "timestamp" }),
  },
  (table) => [
    check(
      "team_id_valid",
      sql`${table.teamId} <> '' AND ${table.teamId} NOT GLOB '*[^a-zA-Z0-9_-]*'`,
    ),
  ],
);

export const jamTeamChannels = sqliteTable("jam_team_channels", {
  channelId: text("channel_id").primaryKey(),
  createdAt: integer("created_at", { mode: "timestamp" }),
  teamId: text("team_id")
    .notNull()
    .references(() => jamTeams.teamId, { onDelete: "cascade" }),
  channelType: text("channel_type", {
    enum: ["text", "voice"],
  }).notNull(),
});

export const jamTeamMembers = sqliteTable(
  "jam_team_members",
  {
    teamId: text("team_id")
      .notNull()
      .references(() => jamTeams.teamId, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .unique()
      .references(() => jamParticipants.userId, { onDelete: "cascade" }),
    isOwner: integer("is_owner", { mode: "boolean" }).notNull().default(false),
  },
  (table) => [primaryKey({ columns: [table.teamId, table.userId] })],
);

export const jamTeamMemberRequests = sqliteTable(
  "jam_team_member_requests",
  {
    teamId: text("team_id")
      .notNull()
      .references(() => jamTeams.teamId, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => jamParticipants.userId),
    type: text("type", { enum: ["request", "invite"] }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }),
    expiresAt: integer("expires_at", { mode: "timestamp" }),
    messageId: text("message_id"),
  },
  (table) => [primaryKey({ columns: [table.teamId, table.userId] })],
);

export const jamBlacklist = sqliteTable("jam_blacklist", {
  userId: text("user_id").primaryKey(),
  reason: text("reason"),
  createdAt: integer("created_at", { mode: "timestamp" }),
});
