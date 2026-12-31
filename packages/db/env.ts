import { z } from "zod";

const envSchema = z.object({
  // Checked where it is used: the client fails on its first query, Drizzle's commands at once.
  DATABASE_URL: z.string().optional(),
  VERCEL_ENV: z.string().optional(),
});

let env: z.infer<typeof envSchema>;
try {
  env = envSchema.parse(process.env);
} catch (error) {
  if (error instanceof z.ZodError) {
    console.error(
      "❌ Invalid environment variables:",
      JSON.stringify(error.errors, null, 2),
    );
  }
  throw new Error("Invalid environment variables");
}

export { env };

// Type for your validated env
export type Env = z.infer<typeof envSchema>;
