"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="vi">
      <body className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <div className="rounded-2xl border border-white/10 bg-slate-900 p-6 text-center">
          <h2 className="text-lg font-bold">Đã xảy ra lỗi</h2>
          <p className="mt-2 text-xs text-slate-400">{error.message}</p>
          <button
            type="button"
            onClick={() => reset()}
            className="mt-4 rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950"
          >
            Thử lại
          </button>
        </div>
      </body>
    </html>
  );
}
