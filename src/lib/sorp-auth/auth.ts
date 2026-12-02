import "server-only";
import { betterAuth } from "better-auth";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { twoFactor } from "better-auth/plugins";
import { PostgresDialect } from "kysely";
import { Pool } from "pg";
import { attachDatabasePool } from "@vercel/functions";
import { assertSorpRecipientNotBlocked, assertSorpSignupRecipient, authMailConfigured, sendSorpAuthEmail } from "./email";
import { assertPreviewRecipient, previewMailEnabled } from "./preview-mail";

import { pilotProviders, pilotTester } from "./free-provider-config";

let socialInstance: ReturnType<typeof createAuth> | undefined;
let instance: ReturnType<typeof createAuth> | undefined;
let pool: Pool | undefined;

export function sorpAuthPool() {
  if (!process.env.SORP_AUTH_DATABASE_URL) throw new Error("Independent SORP database is not configured.");
  if (!pool) {
    pool = new Pool({ connectionString: process.env.SORP_AUTH_DATABASE_URL, max: 4,
      connectionTimeoutMillis: 10_000, idleTimeoutMillis: 10_000, statement_timeout: 20_000 });
    attachDatabasePool(pool);
  }
  return pool;
}

function createAuth(socialPilot = false) {
  const connectionString = process.env.SORP_AUTH_DATABASE_URL;
  const secret = process.env.SORP_AUTH_SECRET;
  const baseURL = process.env.SORP_AUTH_BASE_URL;
  if (!connectionString || !secret || secret.length < 32 || !baseURL || !authMailConfigured()) {
    throw new Error("Independent SORP authentication is not fully configured.");
  }
  const origin = new URL(baseURL);
  if (origin.protocol !== "https:" && origin.hostname !== "localhost") {
    throw new Error("Independent SORP authentication requires HTTPS.");
  }
  const providers = pilotProviders(process.env);
  if (socialPilot && !providers.google && !providers.apple) throw new Error("Preview provider unavailable.");
  return betterAuth({
    ...(socialPilot && {
      account: { accountLinking: { enabled: false, disableImplicitLinking: true },
        encryptOAuthTokens: true, storeStateStrategy: "database" as const },
      onAPIError: { errorURL: origin.origin + "/get-started/pilot/?providerError=1" },
      socialProviders: {
        ...(providers.google && { google: { clientId: process.env.SORP_PILOT_GOOGLE_CLIENT_ID!,
          clientSecret: process.env.SORP_PILOT_GOOGLE_CLIENT_SECRET!, prompt: "select_account" as const } }),
        ...(providers.apple && { apple: { clientId: process.env.SORP_PILOT_APPLE_SERVICE_ID!,
          clientSecret: process.env.SORP_PILOT_APPLE_CLIENT_SECRET! } }),
      },
    }),
    appName: "SORP 2026",
    baseURL: origin.origin,
    basePath: "/api/sorp-auth",
    secret,
    trustedOrigins: [origin.origin, ...(socialPilot && providers.apple ? ["https://appleid.apple.com"] : [])],
    databaseHooks: {
      user: { create: { before: async (user) => {
        // Apply before writing an account, including direct auth API requests.
        if (socialPilot) {
          assertSorpRecipientNotBlocked(user.email);
          if (user.emailVerified !== true || !pilotTester(user.email, process.env)) throw new Error("Not a verified preview tester.");
        } else {
          assertSorpSignupRecipient(user.email);
          if (previewMailEnabled()) assertPreviewRecipient(user.email);
        }
        return { data: user };
      } } },
    },
    database: { dialect: new PostgresDialect({ pool: sorpAuthPool() }), type: "postgres", schemaName: "sorp_auth", transaction: true },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      autoSignIn: false,
      minPasswordLength: 8,
      maxPasswordLength: 200,
      password: { hash: hashPassword, verify: verifyPassword },
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: 30 * 60,
      sendResetPassword: async ({ user, url }) => sendSorpAuthEmail("reset", user.email, url),
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      autoSignInAfterVerification: false,
      expiresIn: 30 * 60,
      sendVerificationEmail: async ({ user, url }) => sendSorpAuthEmail("verify", user.email, url),
    },
    session: { expiresIn: 7 * 24 * 60 * 60, updateAge: 24 * 60 * 60, freshAge: 15 * 60,
      cookieCache: { enabled: false } },
    rateLimit: { enabled: true, storage: "database", window: 60, max: 30,
      customRules: { "/sign-up/email": { window: 15 * 60, max: 5 },
        "/sign-in/email": { window: 15 * 60, max: 10 },
        "/request-password-reset": { window: 15 * 60, max: 5 },
        "/send-verification-email": { window: 15 * 60, max: 5 } } },
    advanced: { useSecureCookies: origin.protocol === "https:",
      ipAddress: { ipAddressHeaders: ["x-forwarded-for"] } },
    plugins: [twoFactor({ issuer: "SORP 2026", skipVerificationOnEnable: false,
      accountLockout: { enabled: true, maxFailedAttempts: 5, durationSeconds: 15 * 60 } })],
  });
}

export function sorpAuth() {
  return instance ??= createAuth();
}

/** Exposed only through the fixed start and exact provider callback adapters. */
export function socialPilotAuth() { return socialInstance ??= createAuth(true); }
