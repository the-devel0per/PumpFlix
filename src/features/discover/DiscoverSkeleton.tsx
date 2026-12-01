export default function DiscoverSkeleton() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-x-5 gap-y-8 mt-2">
      {Array.from({ length: 21 }).map((_, idx) => (
        <div key={idx}>
          <div className="w-full aspect-[2/3] rounded-2xl bg-[#111216] border border-white/[0.06] animate-pulse" />
          <div className="h-4 w-3/4 bg-[#111216] rounded mt-2.5 animate-pulse" />
          <div className="h-3 w-1/2 bg-[#111216] rounded mt-1.5 animate-pulse" />
        </div>
      ))}
    </div>
  );
}
