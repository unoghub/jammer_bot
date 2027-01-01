import { singleton } from "tsyringe";
import type { Button } from "./Button";

@singleton()
export class ButtonRegistry {
  private readonly buttons = new Map<string, Button>();

  register(button: Button): void {
    const name = button.name;
    if (!name) throw new Error("Button must have an ID");
    if (this.buttons.has(name)) throw new Error(`Duplicate button registration: ${name}`);
    this.buttons.set(name, button);
  }

  get(name: string): Button | undefined {
    return this.buttons.get(name);
  }
  has(name: string): boolean {
    return this.buttons.has(name);
  }
  all(): readonly Button[] {
    return [...this.buttons.values()];
  }
}
