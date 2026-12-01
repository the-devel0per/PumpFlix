import { useState } from 'react';

interface DiscoverPaginationProps {
  page: number;
  totalPages: number;
  totalResults: number;
  onPageChange: (nextPage: number) => void;
}

export default function DiscoverPagination({
  page,
  totalPages,
  totalResults,
  onPageChange,
}: DiscoverPaginationProps) {
  const [jumpValue, setJumpValue] = useState('');

  if (totalPages <= 1 && totalResults === 0) return null;

  const handleJump = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(jumpValue);
    if (Number.isInteger(parsed) && parsed >= 1 && parsed <= totalPages) {
      onPageChange(parsed);
      setJumpValue('');
    }
  };

  return (
    <div className="mt-12 pt-6 border-t border-white/[0.09] flex flex-col md:flex-row items-center justify-between gap-4">
      {/* Left: Page summary */}
      <div className="text-xs text-[#92939A]">
        Page <span className="text-[#F5F5F5] font-semibold">{page}</span> of{' '}
        <span className="text-[#F5F5F5] font-semibold">{totalPages}</span>
        {totalResults > 0 && (
          <>
            <span className="mx-2 text-white/20">·</span>
            <span>{totalResults.toLocaleString()} Titles Available</span>
          </>
        )}
      </div>

      {/* Center: Page controls */}
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#111216] border border-white/[0.09] text-[#92939A] hover:text-[#F5F5F5] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          ‹ Prev
        </button>

        {[1, 2, 3]
          .filter((n) => n <= totalPages)
          .map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => onPageChange(n)}
              className={`w-8 h-8 rounded-full text-xs font-bold transition-colors ${
                page === n
                  ? 'bg-[#F5F5F5] text-[#08090B]'
                  : 'bg-[#111216] border border-white/[0.09] text-[#92939A] hover:text-[#F5F5F5]'
              }`}
            >
              {n}
            </button>
          ))}

        {page > 3 && page < totalPages && (
          <>
            <span className="text-[#92939A] px-1 text-xs">…</span>
            <button
              type="button"
              className="min-w-[32px] px-2 h-8 rounded-full text-xs font-bold bg-[#F5F5F5] text-[#08090B]"
            >
              {page}
            </button>
          </>
        )}

        {totalPages > 3 && (
          <>
            <span className="text-[#92939A] px-1 text-xs">…</span>
            <button
              type="button"
              onClick={() => onPageChange(totalPages)}
              className={`px-2.5 h-8 rounded-full text-xs font-bold transition-colors ${
                page === totalPages
                  ? 'bg-[#F5F5F5] text-[#08090B]'
                  : 'bg-[#111216] border border-white/[0.09] text-[#92939A] hover:text-[#F5F5F5]'
              }`}
            >
              {totalPages}
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#111216] border border-white/[0.09] text-[#92939A] hover:text-[#F5F5F5] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          Next ›
        </button>
      </div>

      {/* Right: Jump to page */}
      <form onSubmit={handleJump} className="flex items-center gap-2">
        <label htmlFor="discover-jump-page" className="text-xs text-[#92939A]">
          Jump:
        </label>
        <input
          id="discover-jump-page"
          type="number"
          min={1}
          max={totalPages}
          value={jumpValue}
          onChange={(e) => setJumpValue(e.target.value)}
          placeholder="Page"
          className="w-16 bg-[#111216] border border-white/[0.09] rounded-lg px-2.5 py-1.5 text-xs text-[#F5F5F5] placeholder-[#92939A] focus:outline-none focus:border-[#5FCB87]"
        />
        <button
          type="submit"
          className="px-3.5 py-1.5 rounded-lg bg-[#5FCB87] hover:bg-[#84EFAB] text-[#08090B] text-xs font-bold transition-colors"
        >
          Go
        </button>
      </form>
    </div>
  );
}
