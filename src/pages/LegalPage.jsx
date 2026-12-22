import { useEffect } from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import SEO from './Home/SEO';

export default function LegalPage({ mode = 'privacy' }) {
  const isPrivacy = mode === 'privacy';
  const title = isPrivacy ? 'Privacy Policy' : 'Terms of Service';

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [mode]);

  return (
    <div className="min-h-screen bg-[#15161B] text-[#F5F5F5] pt-28 pb-20 px-6 sm:px-10">
      <SEO
        title={title}
        description={`PumpFlix ${title} — learn how PumpFlix handles data, local storage, analytics, and third-party media metadata.`}
        url={`https://www.pumpflix.app/${isPrivacy ? 'privacy' : 'terms'}`}
      />

      <div className="max-w-3xl mx-auto rounded-2xl bg-[#1C1E26]/70 border border-white/[0.08] p-6 sm:p-10">
        <div className="text-[10px] font-bold tracking-[0.22em] uppercase text-[#5FCB87] mb-2">
          Legal
        </div>
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight mb-2">{title}</h1>
        <p className="text-xs text-[#969696] mb-8">Last updated: December 2026</p>

        {isPrivacy ? (
          <div className="space-y-6 text-sm text-[#C8C9D0] leading-relaxed">
            <section>
              <h2 className="text-base font-bold text-[#F5F5F5] mb-2">1. Information We Store</h2>
              <p>
                PumpFlix operates primarily as a local-first web application. Your watchlist, continue-watching
                progress, and playback preferences are stored locally in your browser via{' '}
                <code className="text-[#5FCB87]">localStorage</code> and{' '}
                <code className="text-[#5FCB87]">sessionStorage</code>. You can clear this data at any time
                through your browser settings.
              </p>
            </section>
            <section>
              <h2 className="text-base font-bold text-[#F5F5F5] mb-2">2. Analytics &amp; Performance</h2>
              <p>
                We use Firebase Analytics, Vercel Analytics, and Vercel Speed Insights to understand aggregate
                traffic, page performance, and application stability. These services collect anonymized usage
                telemetry and do not sell your personal information.
              </p>
            </section>
            <section>
              <h2 className="text-base font-bold text-[#F5F5F5] mb-2">3. Third-Party Services</h2>
              <p>
                Catalog metadata and artwork are fetched from TMDB and AniList. Embedded video streams are
                served by third-party providers. Those external services operate under their own respective
                privacy policies.
              </p>
            </section>
          </div>
        ) : (
          <div className="space-y-6 text-sm text-[#C8C9D0] leading-relaxed">
            <section>
              <h2 className="text-base font-bold text-[#F5F5F5] mb-2">1. Acceptance of Terms</h2>
              <p>
                By accessing or using PumpFlix, you agree to be bound by these Terms of Service and all
                applicable laws. If you do not agree, please discontinue use of the application.
              </p>
            </section>
            <section>
              <h2 className="text-base font-bold text-[#F5F5F5] mb-2">2. Content &amp; Third-Party Links</h2>
              <p>
                PumpFlix does not host or store any media files on its own servers. Metadata is provided via
                public APIs (such as TMDB and AniList), and playback is delivered via external third-party
                embed providers.
              </p>
            </section>
            <section>
              <h2 className="text-base font-bold text-[#F5F5F5] mb-2">3. Disclaimer</h2>
              <p>
                The service is provided &ldquo;as is&rdquo; without warranties of any kind. Availability of
                third-party metadata or streams may change at any time without notice.
              </p>
            </section>
          </div>
        )}

        <div className="mt-10 pt-6 border-t border-white/[0.08] flex items-center justify-between text-xs text-[#969696]">
          <Link to="/" className="hover:text-[#5FCB87] transition-colors">
            ← Back to Home
          </Link>
          <Link
            to={isPrivacy ? '/terms' : '/privacy'}
            className="hover:text-[#5FCB87] transition-colors"
          >
            {isPrivacy ? 'Terms of Service →' : 'Privacy Policy →'}
          </Link>
        </div>
      </div>
    </div>
  );
}

LegalPage.propTypes = {
  mode: PropTypes.oneOf(['privacy', 'terms']),
};
