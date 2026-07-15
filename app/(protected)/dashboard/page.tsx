import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import ThreatBadge from "@/components/ThreatBadge";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const admin = createAdminClient();
  const { data: analyses } = await admin
    .from("analyses")
    .select("id, file_name, file_size, status, threat_level, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">대시보드</h1>
          <p className="text-gray-400 text-sm mt-1">네트워크 로그 분석 결과</p>
        </div>
        <Link
          href="/upload"
          className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-2 rounded-lg transition-colors"
        >
          + 파일 업로드
        </Link>
      </div>

      {!analyses || analyses.length === 0 ? (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-12 text-center">
          <p className="text-gray-500 text-sm mb-4">아직 분석된 로그가 없습니다</p>
          <Link
            href="/upload"
            className="inline-block bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-2 rounded-lg"
          >
            로그 파일 업로드
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {analyses.map((a) => (
            <Link
              key={a.id}
              href={`/analysis/${a.id}`}
              className="block bg-gray-900 border border-gray-800 hover:border-gray-600 rounded-xl p-4 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-white text-sm font-medium">{a.file_name}</p>
                  <p className="text-gray-500 text-xs mt-0.5">
                    {new Date(a.created_at).toLocaleString("ko-KR")} · {(a.file_size / 1024).toFixed(1)} KB
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {a.status === "done" && a.threat_level ? (
                    <ThreatBadge level={a.threat_level} />
                  ) : (
                    <span className="text-gray-500 text-xs">{a.status}</span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
