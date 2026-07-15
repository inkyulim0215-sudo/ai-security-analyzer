import FileUploader from "@/components/FileUploader";

export default function UploadPage() {
  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">로그 파일 업로드</h1>
        <p className="text-gray-400 text-sm mt-1">
          네트워크 로그를 업로드하면 AI가 위협을 분석합니다
        </p>
      </div>
      <FileUploader />
    </div>
  );
}
