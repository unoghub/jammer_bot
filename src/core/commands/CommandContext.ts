import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonInteraction,
  ButtonStyle,
  ComponentType,
  GuildMember,
  type ChatInputCommandInteraction,
  type Guild,
  type InteractionEditReplyOptions,
  type InteractionReplyOptions,
  type MessagePayload,
} from "discord.js";
import type { AnyGuard, GuardClass, GuardData } from "../guards/Guard";

export class CommandContext {
  constructor(public readonly interaction: ChatInputCommandInteraction) {
    this.command = interaction.commandName;
    this.subcommandGroup = interaction.options.getSubcommandGroup(false) ?? undefined;
    this.subcommand = interaction.options.getSubcommand(false) ?? undefined;
  }
  public command: string;
  public subcommandGroup?: string;
  public subcommand?: string;

  get user() {
    return this.interaction.user;
  }
  get guild(): Guild {
    if (!this.interaction.guild) {
      throw new Error("CommandContext: Interaction is not in a guild");
    }
    return this.interaction.guild;
  }
  get member(): GuildMember {
    if (!this.interaction.member || !(this.interaction.member instanceof GuildMember)) {
      throw new Error("CommandContext: Interaction member is not a GuildMember");
    }
    return this.interaction.member;
  }
  get options() {
    return this.interaction.options;
  }
  get name() {
    return [this.command, this.subcommandGroup, this.subcommand].filter(Boolean).join(" ");
  }

  async reply(options: string | MessagePayload | InteractionReplyOptions): Promise<void> {
    await this.interaction.reply(options);
  }

  async defer(ephemeral = false): Promise<void> {
    await this.interaction.deferReply({ ephemeral });
  }

  async editReply(options: string | MessagePayload | InteractionEditReplyOptions): Promise<void> {
    await this.interaction.editReply(options);
  }

  async followUp(options: string | MessagePayload | InteractionReplyOptions): Promise<void> {
    await this.interaction.followUp(options);
  }

  private readonly guardData = new Map<GuardClass, unknown>();

  _setGuardData(guard: AnyGuard, data: unknown) {
    this.guardData.set(guard.constructor as GuardClass, data);
  }

  get<G extends AnyGuard>(guard: GuardClass<G>): GuardData<G> {
    if (!this.guardData.has(guard)) {
      throw new Error(`No data for ${guard.name}. Is it even in this command's guards?`);
    }
    return this.guardData.get(guard) as GuardData<G>;
  }

  async confirmPrompt(content: string): Promise<"yes" | "no" | "timeout"> {
    if (!this.interaction.deferred) {
      await this.defer(true);
    }
    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId("__confirm:yes")
        .setLabel("Yes")
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId("__confirm:no")
        .setLabel("No")
        .setStyle(ButtonStyle.Secondary),
    );

    await this.interaction.editReply({
      content,
      components: [row],
    });

    const message = await this.interaction.fetchReply();

    let click: ButtonInteraction;
    try {
      click = await message.awaitMessageComponent<ComponentType.Button>({
        time: 30_000,
        filter: (button) =>
          button.user.id === this.user.id &&
          ["__confirm:yes", "__confirm:no"].includes(button.customId),
      });
    } catch {
      await this.interaction.editReply({
        content: "Confirmation timed out.",
        components: [],
      });
      return "timeout";
    }

    await this.interaction.editReply({
      components: [],
    });

    const result = click.customId === "confirm:yes" ? "yes" : "no";

    return result;
  }
}
