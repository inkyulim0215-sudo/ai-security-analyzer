import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import ThreatBadge from "@/components/ThreatBadge";
import AnalyzeButton from "@/components/AnalyzeButton";

export default async function AnalysisPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const admin = createAdminClient();
  const { data: analysis } = await admin
    .from("analyses")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (!analysis) notFound();

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <Link href="/dashboard" className="text-gray-500 text-sm hover:text-gray-300 mb-2 inline-block">← 대시보드</Link>
          <h1 className="text-xl font-bold text-white">{analysis.file_name}</h1>
          <p className="text-gray-500 text-xs mt-1">
            {new Date(analysis.created_at).toLocaleString("ko-KR")} · {(analysis.file_size / 1024).toFixed(1)} KB
          </p>
        </div>
        {analysis.threat_level && <ThreatBadge level={analysis.threat_level} />}
      </div>

      {analysis.status === "pending" && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-8 text-center">
          <p className="text-gray-400 text-sm mb-4">AI 분석이 아직 시작되지 않았습니다.</p>
          <AnalyzeButton id={id} />
        </div>
      )}

      {analysis.status === "analyzing" && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-8 text-center">
          <p className="text-gray-400 text-sm">분석 중입니다... 잠시 후 새로고침해주세요.</p>
        </div>
      )}

      {analysis.status === "error" && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-6">
          <p className="text-red-400 text-sm">분석 중 오류가 발생했습니다. 다시 시도해주세요.</p>
          <AnalyzeButton id={id} />
        </div>
      )}

      {analysis.status === "done" && (
        <div className="space-y-4">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
            <h2 className="text-white font-semibold mb-2">요약</h2>
            <p className="text-gray-300 text-sm leading-relaxed">{analysis.summary}</p>
          </div>

          {analysis.threats?.length > 0 && (
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
              <h2 className="text-white font-semibold mb-3">탐지된 위협</h2>
              <div className="space-y-3">
                {analysis.threats.map((t: { type: string; description: string; severity: string }, i: number) => (
                  <div key={i} className="flex items-start gap-3 p-3 bg-gray-800 rounded-lg">
                    <ThreatBadge level={t.severity} />
                    <div>
                      <p className="text-white text-sm font-medium">{t.type}</p>
                      <p className="text-gray-400 text-xs mt-0.5">{t.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
