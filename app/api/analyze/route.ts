import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";
import Groq from "groq-sdk";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await request.json();
  if (!id) {
    return NextResponse.json({ error: "id가 없습니다." }, { status: 400 });
  }

  const admin = createAdminClient();

  const { data: analysis, error: fetchError } = await admin
    .from("analyses")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (fetchError || !analysis) {
    return NextResponse.json({ error: "분석 레코드를 찾을 수 없습니다." }, { status: 404 });
  }

  await admin.from("analyses").update({ status: "analyzing" }).eq("id", id);

  const { data: fileData, error: downloadError } = await admin.storage
    .from("log-files")
    .download(analysis.file_path);

  if (downloadError || !fileData) {
    await admin.from("analyses").update({ status: "error" }).eq("id", id);
    return NextResponse.json({ error: "파일 다운로드 실패" }, { status: 500 });
  }

  const logContent = await fileData.text();
  const truncated = logContent.slice(0, 8000);

  const prompt = `You are a network security analyst. Analyze the following network log and respond ONLY with valid JSON (no markdown, no explanation).

Log content:
${truncated}

Respond with this exact JSON structure:
{
  "threat_level": "HIGH" | "MEDIUM" | "LOW" | "CLEAN",
  "summary": "2-3 sentence summary of findings",
  "threats": [
    { "type": "threat type", "description": "what was found", "severity": "HIGH" | "MEDIUM" | "LOW" }
  ],
  "recommendations": ["action item 1", "action item 2"]
}`;

  try {
    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 1024,
      temperature: 0.1,
    });

    const raw = completion.choices[0]?.message?.content ?? "{}";
    const result = JSON.parse(raw);

    await admin.from("analyses").update({
      status: "done",
      threat_level: result.threat_level,
      summary: result.summary,
      threats: result.threats,
      raw_result: raw,
    }).eq("id", id);

    return NextResponse.json({ success: true });
  } catch {
    await admin.from("analyses").update({ status: "error" }).eq("id", id);
    return NextResponse.json({ error: "AI 분석 실패" }, { status: 500 });
  }
}
