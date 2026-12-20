import { EventEmitter } from "node:events";
import type { Role } from "discord.js";

type AppEvents = {
  roleDeleted: [role: Role];
};

export class AppEventBus {
  private readonly emitter = new EventEmitter();

  emit<K extends keyof AppEvents>(event: K, ...args: AppEvents[K]): void {
    this.emitter.emit(event, ...args);
  }

  on<K extends keyof AppEvents>(event: K, listener: (...args: AppEvents[K]) => void): () => void {
    this.emitter.on(event, listener);
    return () => this.emitter.off(event, listener);
  }
}
