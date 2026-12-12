import type { SupabaseClient } from "@supabase/supabase-js";

/** Private, data-free doorbells; checklist content always comes from the gate-protected read. */
export function connectChecklistLiveSync(
  client: SupabaseClient,
  getTopic: () => Promise<string>,
  refresh: () => void,
) {
  let stopped = false;
  let channel: ReturnType<SupabaseClient["channel"]> | null = null;
  let retry: ReturnType<typeof setTimeout> | undefined;
  let debounce: ReturnType<typeof setTimeout> | undefined;

  const changed = () => {
    if (stopped) return;
    clearTimeout(debounce);
    debounce = setTimeout(() => { if (!stopped) refresh(); }, 75);
  };
  const reconnect = () => {
    if (stopped || retry) return;
    // A connection failure never blocks ticks. Catch up while retrying the private room.
    retry = setTimeout(() => {
      retry = undefined;
      if (stopped) return;
      refresh();
      void join();
    }, 5_000);
  };
  async function join() {
    if (channel) { void client.removeChannel(channel); channel = null; }
    try {
      const topic = await getTopic();
      if (stopped) return;
      channel = client.channel(topic, { config: { private: true } });
      channel.on("broadcast", { event: "changed" }, changed).subscribe((status) => {
        if (stopped) return;
        if (status === "SUBSCRIBED") {
          clearTimeout(retry);
          retry = undefined;
          // Covers the initial read/join gap and missed messages during reconnection.
          changed();
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          reconnect();
        }
      });
    } catch { reconnect(); }
  }
  void join();
  return () => {
    stopped = true;
    clearTimeout(retry);
    clearTimeout(debounce);
    if (channel) void client.removeChannel(channel);
  };
}