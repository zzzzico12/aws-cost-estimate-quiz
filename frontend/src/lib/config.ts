export interface AppConfig {
  wsUrl: string;
}

let cached: Promise<AppConfig> | null = null;

export function loadConfig(): Promise<AppConfig> {
  if (!cached) {
    cached = fetch("/config.json").then((res) => {
      if (!res.ok) throw new Error(`config.json fetch failed: ${res.status}`);
      return res.json() as Promise<AppConfig>;
    });
  }
  return cached;
}
