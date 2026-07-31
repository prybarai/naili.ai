import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requestOtp } from "@/lib/otp";
import { rateLimit } from "@/lib/leadHygiene";

const schema = z.object({
  phone: z.string().min(10).max(16),
  email: z.string().email().optional().nullable(),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const rl = rateLimit(ip);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later.", retryAfterSeconds: rl.retryAfterSeconds },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = schema.parse(body);
    const result = await requestOtp({ phone: parsed.phone, email: parsed.email });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 503 });
    }

    return NextResponse.json({
      success: true,
      pending: true,
      delivered: result.delivered,
      channel: result.channel,
      devOnly: result.devOnly,
    });
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: "Enter a valid phone number." }, { status: 400 });
    }
    console.error("OTP request error:", err);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
