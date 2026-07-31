import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { v4 as uuidv4 } from "uuid";

// Optional lead photo upload — stores into Supabase Storage and returns a
// public URL + signed upload URL (mirrors the project-images pattern).
// Photos are optional in the wizard; they improve quote accuracy when present.

const schema = z.object({
  file_name: z.string().min(1).max(200),
  content_type: z.string().regex(/^image\/(jpeg|png|webp|heic)$/),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.parse(body);

    const bucket = "lead-images";
    const ext = parsed.file_name.split(".").pop()?.toLowerCase() || "jpg";
    const safeExt = ["jpg", "jpeg", "png", "webp", "heic"].includes(ext) ? ext : "jpg";
    const path = `leads/${uuidv4()}.${safeExt}`;

    // Ensure bucket exists (no-op if it does). Storage buckets are metadata,
    // creatable with the service role key even when DDL for tables is blocked.
    await supabaseAdmin.storage.createBucket(bucket, { public: true, fileSizeLimit: 10 * 1024 * 1024 }).catch(() => {});

    const { data: signed, error: signErr } = await supabaseAdmin.storage
      .from(bucket)
      .createSignedUploadUrl(path);
    if (signErr || !signed) {
      return NextResponse.json({ error: "Could not prepare upload." }, { status: 500 });
    }

    const publicUrl = supabaseAdmin.storage.from(bucket).getPublicUrl(path).data.publicUrl;

    return NextResponse.json({ signedUrl: signed.signedUrl, path, publicUrl });
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: "Unsupported file type." }, { status: 400 });
    }
    console.error("Lead upload-url error:", err);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}
