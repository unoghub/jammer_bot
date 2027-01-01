import { ButtonBuilder } from "discord.js";
import type { CommandPolicy } from "../commands/types";
import type { AnyGuard } from "../guards/Guard";
import type { ButtonContext } from "./ButtonContext";
import { AsyncSignal } from "./AsyncSignal";

export abstract class Button implements CommandPolicy {
  protected abstract readonly baseData: ButtonBuilder;

  constructor() {}

  get data(): Omit<ButtonBuilder, "setCustomId"> {
    return new ButtonBuilder(this.baseData.toJSON()) as ButtonBuilder;
  }
  get name(): string {
    const data = this.baseData.data;
    if (!("custom_id" in data) || typeof data.custom_id !== "string") {
      throw new Error("Button must have a custom ID");
    }
    return data.custom_id;
  }
  readonly guards?: readonly AnyGuard[];
  readonly cooldown?: number;

  readonly clicked = new AsyncSignal<ButtonContext>();
}
