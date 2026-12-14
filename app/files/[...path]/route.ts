import { IMMUTABLE, KEY_PATTERN, storage } from "@/lib/storage";

/**
 * Serves uploaded images from the local folder, or from the bucket when it is
 * private (no S3_PUBLIC_URL). Keys are content hashes, so responses are cached
 * for a year and most visits never reach this handler again.
 */
export async function GET(_request: Request, ctx: RouteContext<"/files/[...path]">) {
  const key = (await ctx.params).path.join("/");
  if (!KEY_PATTERN.test(key)) return new Response("Not found", { status: 404 });

  const file = await storage().get(key);
  if (!file) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(file.body), {
    headers: {
      "Content-Type": file.contentType,
      "Cache-Control": `${IMMUTABLE}, s-maxage=31536000`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
