// app/api/admin/settings/upload/route.ts
//
// Image uploads for Website Settings (logos, favicon, banners, About image).
//   POST multipart/form-data   file=<image>   kind=logo|favicon|banner|about
//   -> { url }

import { NextRequest, NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { requireAdmin } from "@/lib/auth";

export const runtime = "nodejs";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const MB = 1024 * 1024;

interface Rule {
  types: string[];
  maxBytes: number;
  // Logos and favicons are stored untouched so transparency and sharpness survive.
  transformation?: object[];
}

const RULES: Record<string, Rule> = {
  logo: {
    types: ["image/png", "image/jpeg", "image/webp", "image/svg+xml"],
    maxBytes: 2 * MB,
  },
  favicon: {
    types: [
      "image/png",
      "image/x-icon",
      "image/vnd.microsoft.icon",
      "image/svg+xml",
      "image/jpeg",
      "image/webp",
    ],
    maxBytes: 1 * MB,
  },
  banner: {
    types: ["image/jpeg", "image/png", "image/webp", "image/avif"],
    maxBytes: 5 * MB,
    transformation: [
      { width: 2400, crop: "limit" },
      { quality: "auto", fetch_format: "auto" },
    ],
  },
  about: {
    types: ["image/jpeg", "image/png", "image/webp", "image/avif"],
    maxBytes: 5 * MB,
    transformation: [
      { width: 1600, crop: "limit" },
      { quality: "auto", fetch_format: "auto" },
    ],
  },
};

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();

    const formData = await req.formData();
    const file = formData.get("file");
    const kind = String(formData.get("kind") ?? "");
    const rule = RULES[kind];

    if (!rule) {
      return NextResponse.json(
        { error: "Unknown upload type" },
        { status: 400 },
      );
    }
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }
    if (!rule.types.includes(file.type)) {
      return NextResponse.json(
        { error: `File type ${file.type || "unknown"} is not allowed here` },
        { status: 400 },
      );
    }
    if (file.size > rule.maxBytes) {
      return NextResponse.json(
        { error: `File is too large (max ${rule.maxBytes / MB}MB)` },
        { status: 400 },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    const url = await new Promise<string>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `mkulima-supply-store/site/${kind}`,
          ...(rule.transformation
            ? { transformation: rule.transformation }
            : {}),
        },
        (error, result) => {
          if (error || !result)
            return reject(error ?? new Error("Upload failed"));
          resolve(result.secure_url);
        },
      );
      stream.end(buffer);
    });

    return NextResponse.json({ url });
  } catch (err) {
    console.error("Settings upload error:", err);
    const msg = err instanceof Error ? err.message : "Server error";
    const status =
      msg === "Forbidden" ? 403 : msg === "Unauthorized" ? 401 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}
