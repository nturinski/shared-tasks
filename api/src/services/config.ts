interface AppConfig {
  appPassword: string;
  databaseUrl: string;
  calendarFeedToken: string;
  sessionSecret: string;
  openAiEndpoint: string | null;
  openAiDeployment: string;
}

export function loadConfig(): AppConfig {
  const appPassword = process.env.APP_PASSWORD;
  if (!appPassword) {
    throw new Error("APP_PASSWORD environment variable is required");
  }

  const sessionSecret = process.env.SESSION_SECRET;
  if (!sessionSecret) {
    throw new Error("SESSION_SECRET environment variable is required");
  }

  return {
    appPassword,
    databaseUrl: process.env.DATABASE_URL || "file:./dev.db",
    calendarFeedToken: process.env.CALENDAR_FEED_TOKEN || crypto.randomUUID(),
    sessionSecret,
    openAiEndpoint: process.env.AZURE_OPENAI_ENDPOINT || null,
    openAiDeployment: process.env.AZURE_OPENAI_DEPLOYMENT || "gpt-4.1-mini",
  };
}
