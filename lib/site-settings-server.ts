// lib/site-settings-server.ts
//
// Server-only: reads the saved settings from the database.
// Never throws. If the table is missing (migration not run yet) or the
// database is unreachable (e.g. during a build), the site falls back to the
// default look.

import { cache } from "react";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_SETTINGS,
  sanitizeSettings,
  type SiteSettings,
} from "@/lib/site-settings";

export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  try {
    const row = await prisma.siteSettings.findUnique({ where: { id: "main" } });
    return sanitizeSettings(row?.data);
  } catch (err) {
    console.error("getSiteSettings failed, using defaults:", err);
    return DEFAULT_SETTINGS;
  }
});
