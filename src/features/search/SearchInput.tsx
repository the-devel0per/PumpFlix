import { BiSearch } from 'react-icons/bi';
import { FaTimes } from 'react-icons/fa';

interface SearchInputProps {
  value: string;
  onChange: (next: string) => void;
  onSubmit: () => void;
  onClear: () => void;
  loading?: boolean;
}

export default function SearchInput({
  value,
  onChange,
  onSubmit,
  onClear,
  loading = false,
}: SearchInputProps) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="w-full max-w-[880px] mx-auto"
    >
      <div className="relative flex items-center h-[64px] sm:h-[74px] rounded-full bg-[#111216] border border-white/[0.09] focus-within:border-[#5FCB87] transition-colors duration-200 px-6">
        <BiSearch className="text-[#92939A] text-xl sm:text-2xl shrink-0 mr-4" />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Search anime, movies, TV shows, actors, studios..."
          aria-label="Search PumpFlix"
          autoFocus
          className="w-full bg-transparent text-[#F5F5F5] placeholder-[#92939A] text-base sm:text-lg font-normal focus:outline-none pr-10"
        />

        {loading && (
          <div className="w-4 h-4 rounded-full border-2 border-white/20 border-t-[#5FCB87] animate-spin mr-3 shrink-0" />
        )}

        {value && (
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear search"
            className="w-8 h-8 rounded-full bg-[#191A1F] hover:bg-white/10 text-[#92939A] hover:text-[#F5F5F5] flex items-center justify-center transition-colors shrink-0"
          >
            <FaTimes className="text-xs" />
          </button>
        )}
      </div>
    </form>
  );
}
