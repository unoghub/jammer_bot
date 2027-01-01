export type AsyncListener<T> = (value: T) => void | Promise<void>;

export class AsyncSignal<T> {
  private listeners: AsyncListener<T>[] = [];

  connect(listener: AsyncListener<T>): void {
    this.listeners.push(listener);
  }

  async emit(value: T): Promise<void> {
    for (const listener of this.listeners) {
      await listener(value);
    }
  }
}
