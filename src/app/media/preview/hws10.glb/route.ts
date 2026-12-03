import { readFile } from "node:fs/promises";
import { join } from "node:path";

export async function GET() {
  if (process.env.NODE_ENV !== "development") {
    return new Response(null, { status: 404 });
  }
  const file = await readFile(join(process.cwd(), "src/app/preview/hws10/assets/hws10-exterior.glb"));
  return new Response(new Uint8Array(file), {
    headers: { "Content-Type": "model/gltf-binary", "Cache-Control": "no-store" },
  });
}
