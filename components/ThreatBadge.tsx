const colors: Record<string, string> = {
  HIGH: "bg-red-500/20 text-red-400 border-red-500/30",
  MEDIUM: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  LOW: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  CLEAN: "bg-green-500/20 text-green-400 border-green-500/30",
};

export default function ThreatBadge({ level }: { level: string }) {
  return (
    <span className={`inline-block px-2.5 py-1 rounded-md border text-xs font-semibold ${colors[level] ?? colors.LOW}`}>
      {level}
    </span>
  );
}
