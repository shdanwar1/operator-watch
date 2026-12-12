import { afterEach, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { connectChecklistLiveSync } from "./checklist-live-sync";

function transport() {
  let event: (() => void) | undefined;
  let status: ((value: string) => void) | undefined;
  const channel = {
    on: vi.fn((_type: string, _filter: unknown, callback: () => void) => {
      event = callback;
      return channel;
    }),
    subscribe: vi.fn((callback: (value: string) => void) => {
      status = callback;
      return channel;
    }),
  };
  const client = { channel: vi.fn(() => channel), removeChannel: vi.fn(async () => "ok") };
  return { client: client as unknown as SupabaseClient, raw: client,
    changed: () => event?.(), status: (value: string) => status?.(value) };
}
afterEach(() => vi.useRealTimers());

it("notifies both devices within 75ms and uses a private receive-only room", async () => {
  vi.useFakeTimers();
  const phone = transport();
  const desktop = transport();
  const phoneRead = vi.fn();
  const desktopRead = vi.fn();
  const stopPhone = connectChecklistLiveSync(phone.client, async () => "secret-room", phoneRead);
  const stopDesktop = connectChecklistLiveSync(desktop.client, async () => "secret-room", desktopRead);
  await vi.advanceTimersByTimeAsync(0);
  phone.changed(); desktop.changed();
  await vi.advanceTimersByTimeAsync(74);
  expect(desktopRead).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(phoneRead).toHaveBeenCalledTimes(1);
  expect(desktopRead).toHaveBeenCalledTimes(1);
  expect(desktop.raw.channel).toHaveBeenCalledWith("secret-room", { config: { private: true } });
  stopPhone(); stopDesktop();
});

it("coalesces bursts and catches up on initial subscription and reconnect", async () => {
  vi.useFakeTimers();
  const wire = transport(); const read = vi.fn();
  const stop = connectChecklistLiveSync(wire.client, async () => "room", read);
  await vi.advanceTimersByTimeAsync(0);
  wire.status("SUBSCRIBED"); wire.changed(); wire.changed();
  await vi.advanceTimersByTimeAsync(75);
  expect(read).toHaveBeenCalledTimes(1);
  wire.status("SUBSCRIBED");
  await vi.advanceTimersByTimeAsync(75);
  expect(read).toHaveBeenCalledTimes(2);
  stop();
});

it("retries after 5 seconds without blocking reads when the connection fails", async () => {
  vi.useFakeTimers();
  const wire = transport(); const read = vi.fn();
  const topic = vi.fn(async () => "room");
  const stop = connectChecklistLiveSync(wire.client, topic, read);
  await vi.advanceTimersByTimeAsync(0);
  wire.status("CHANNEL_ERROR"); wire.status("TIMED_OUT");
  await vi.advanceTimersByTimeAsync(5_000);
  expect(topic).toHaveBeenCalledTimes(2);
  expect(read).toHaveBeenCalledTimes(1);
  stop();
});

it("never joins or updates a previous shift after disposal", async () => {
  vi.useFakeTimers();
  const wire = transport(); const read = vi.fn();
  let resolve: ((topic: string) => void) | undefined;
  const stop = connectChecklistLiveSync(wire.client,
    () => new Promise<string>((r) => { resolve = r; }), read);
  stop(); resolve?.("old-room");
  await vi.advanceTimersByTimeAsync(10_000);
  expect(wire.raw.channel).not.toHaveBeenCalled();
  expect(read).not.toHaveBeenCalled();
});

it("removes channels and cancels pending events and retries on leaving", async () => {
  vi.useFakeTimers();
  const wire = transport(); const read = vi.fn();
  const stop = connectChecklistLiveSync(wire.client, async () => "room", read);
  await vi.advanceTimersByTimeAsync(0);
  wire.changed(); wire.status("CHANNEL_ERROR"); stop();
  await vi.advanceTimersByTimeAsync(10_000);
  expect(read).not.toHaveBeenCalled();
  expect(wire.raw.removeChannel).toHaveBeenCalledTimes(1);
});