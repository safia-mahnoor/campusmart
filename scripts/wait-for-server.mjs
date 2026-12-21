const base = process.env.BASE_URL ?? "http://localhost:3000";
for (let n = 0; n < 60; n++) {
  try {
    const result = await fetch(base + "/api/health", {
      signal: AbortSignal.timeout(2000),
    });
    if (result.ok) {
      console.log("CampusMart server is ready.");
      process.exit(0);
    }
  } catch {}
  await new Promise((resolve) => setTimeout(resolve, 500));
}
throw new Error(
  "Start the website and its database before running HTTP/browser tests.",
);
