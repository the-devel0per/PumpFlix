import { useEffect, useState } from 'react';
import { HiSparkles } from 'react-icons/hi';
import { fetchPopularPeople } from '../../pages/Home/Fetcher';
import PersonCard, { PersonItem } from './PersonCard';

export default function TrendingPeople() {
  const [people, setPeople] = useState<PersonItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    fetchPopularPeople(1, controller.signal)
      .then((list) => {
        setPeople(list.slice(0, 10));
        setLoading(false);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setLoading(false);
      });
    return () => controller.abort();
  }, []);

  if (!loading && people.length === 0) return null;

  return (
    <section className="mb-14">
      <div className="flex items-center gap-2 mb-5">
        <HiSparkles className="text-[#5FCB87] text-base" />
        <h2 className="text-[#F5F5F5] text-lg sm:text-xl font-bold tracking-tight">
          Trending Stars &amp; Directors
        </h2>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-3.5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-[196px] rounded-2xl bg-[#111216] border border-white/[0.06] animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-3.5">
          {people.map((person) => (
            <PersonCard key={person.id} person={person} />
          ))}
        </div>
      )}
    </section>
  );
}
