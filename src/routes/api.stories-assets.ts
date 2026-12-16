import { createFileRoute } from "@tanstack/react-router";
import { list } from "@vercel/blob";

const STORY_PREFIXES = [
  "stories/covers/",
  "stories/groupcoaching/",
  "stories/therapy/",
  "stories/wellness/",
] as const;

type BlobItem = {
  pathname: string;
  url: string;
  size: number;
  uploadedAt: Date;
};

async function listPrefix(prefix: (typeof STORY_PREFIXES)[number]) {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) throw new Error("Vercel Blob read-write token is not configured");

  const blobs: BlobItem[] = [];
  let cursor: string | undefined;

  do {
    const page = await list({ prefix, limit: 1000, cursor, token });
    blobs.push(...(page.blobs as BlobItem[]));
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);

  return blobs
    .map((blob) => ({
      pathname: blob.pathname,
      url: blob.url,
      contentType: /\.(mp4|mov|m4v|webm)$/i.test(blob.pathname)
        ? "video"
        : /\.(png|jpe?g|webp|avif)$/i.test(blob.pathname)
          ? "image"
          : "other",
      size: blob.size,
      uploadedAt: blob.uploadedAt.toISOString(),
    }))
    .sort((a, b) => a.pathname.localeCompare(b.pathname));
}

export const Route = createFileRoute("/api/stories-assets")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const entries = await Promise.all(
            STORY_PREFIXES.map(async (prefix) => ({
              prefix,
              assets: await listPrefix(prefix),
            })),
          );

          const total = entries.reduce((sum, entry) => sum + entry.assets.length, 0);
          return Response.json(
            {
              ok: true,
              readOnly: true,
              total,
              folders: entries,
              checkedAt: new Date().toISOString(),
            },
            {
              headers: {
                "Cache-Control": "no-store, max-age=0",
                "X-Content-Type-Options": "nosniff",
              },
            },
          );
        } catch (error) {
          console.error("[stories-assets-api]", error);
          return Response.json(
            {
              ok: false,
              error: error instanceof Error ? error.message : "Story asset listing unavailable",
              checkedAt: new Date().toISOString(),
            },
            {
              status: 503,
              headers: { "Cache-Control": "no-store, max-age=0" },
            },
          );
        }
      },
    },
  },
});
