const DEFAULT_SUGGESTIONS = [
  'Demon Slayer',
  'Christopher Nolan',
  'Cillian Murphy',
  'Attack on Titan',
  'A24',
  'HBO',
  'Margot Robbie',
];

interface SearchSuggestionsProps {
  suggestions?: string[];
  onSelect: (query: string) => void;
}

export default function SearchSuggestions({
  suggestions = DEFAULT_SUGGESTIONS,
  onSelect,
}: SearchSuggestionsProps) {
  return (
    <div className="mt-5 flex items-center justify-start sm:justify-center gap-2 overflow-x-auto hide-scrollbar pb-1 max-w-[880px] mx-auto">
      {suggestions.map((item) => (
        <button
          key={item}
          type="button"
          onClick={() => onSelect(item)}
          className="shrink-0 px-4 py-1.5 rounded-full bg-[#111216] border border-white/[0.09] hover:border-[#5FCB87]/50 hover:text-[#F5F5F5] text-[#92939A] text-xs font-medium transition-colors"
        >
          {item}
        </button>
      ))}
    </div>
  );
}
