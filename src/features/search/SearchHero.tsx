import SearchInput from './SearchInput';
import SearchSuggestions from './SearchSuggestions';

interface SearchHeroProps {
  query: string;
  onQueryChange: (next: string) => void;
  onSubmit: () => void;
  onClear: () => void;
  onSelectSuggestion: (term: string) => void;
  loading?: boolean;
}

export default function SearchHero({
  query,
  onQueryChange,
  onSubmit,
  onClear,
  onSelectSuggestion,
  loading = false,
}: SearchHeroProps) {
  return (
    <section className="pt-8 pb-12 text-center">
      <p className="text-[11px] font-bold tracking-[0.25em] uppercase text-[#92939A] mb-3">
        SEARCH PUMPFLIX
      </p>
      <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-[#F5F5F5] mb-8">
        What are we watching <span className="text-[#92939A]">tonight?</span>
      </h1>

      <SearchInput
        value={query}
        onChange={onQueryChange}
        onSubmit={onSubmit}
        onClear={onClear}
        loading={loading}
      />

      <SearchSuggestions onSelect={onSelectSuggestion} />
    </section>
  );
}
