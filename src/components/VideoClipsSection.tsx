import { ArrowUpRight } from 'lucide-react';
import { CONTACT_INFO, VIDEO_CLIPS } from '../data/siteData';

export function VideoClipsSection() {
  const isSingle = VIDEO_CLIPS.length === 1;

  return (
    <section id="videos" className="py-16 md:py-24 bg-white border-b border-[#E5E4DF]">
      <div className="max-w-[1200px] mx-auto px-4 md:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold text-[#8A2851] mb-2">
            Koleksi Video Latihan &amp; Promosi
          </p>
          <h2 className="font-[family-name:var(--font-display)] text-2xl md:text-4xl font-semibold text-[#0F223A] tracking-tight text-balance">
            Video Klip
          </h2>
          <p className="text-sm md:text-base text-[#4B5563] mt-2">
            Tonton rakaman promosi dan perkongsian ringkas berkaitan program latihan serta kepakaran pengurusan sumber manusia.
          </p>
        </div>

        {isSingle ? (
          (() => {
            const video = VIDEO_CLIPS[0];
            return (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
                <div className="lg:col-span-8">
                  <div className="aspect-video w-full rounded-xl overflow-hidden border border-[#E5E4DF] bg-[#0F223A]">
                    <video
                      src={video.src}
                      poster={video.poster}
                      controls
                      playsInline
                      preload="metadata"
                      aria-label={video.title}
                      className="w-full h-full object-contain bg-[#062f2c]"
                    >
                      Pelayar anda tidak menyokong paparan video HTML5.
                    </video>
                  </div>
                </div>

                <div className="lg:col-span-4 flex flex-col justify-center">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B7280] mb-3 tabular-nums">
                    <span className="font-medium text-[#8A2851]">{video.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{video.duration}</span>
                    <span aria-hidden="true">·</span>
                    <span>{video.format}</span>
                  </div>

                  <h3 className="font-[family-name:var(--font-display)] text-2xl md:text-3xl font-semibold text-[#0F223A] tracking-tight leading-snug mb-3">
                    {video.title}
                  </h3>

                  <p className="text-sm md:text-[15px] text-[#4B5563] leading-relaxed mb-5">
                    {video.description}
                  </p>

                  <ul className="list-disc pl-4 space-y-2 pt-5 border-t border-[#E5E4DF] mb-6 text-sm text-[#374151] marker:text-[#8A2851]">
                    {video.highlights.map((item) => (
                      <li key={item} className="leading-snug">
                        {item}
                      </li>
                    ))}
                  </ul>

                  <div>
                    <a
                      href={CONTACT_INFO.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-[#0F223A] hover:bg-[#8A2851] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8A2851]"
                    >
                      <span>Tanya Mengenai Kursus</span>
                      <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>
            );
          })()
        ) : (
          <div
            className={`grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 ${
              VIDEO_CLIPS.length === 3 || VIDEO_CLIPS.length >= 5 ? 'lg:grid-cols-3' : ''
            }`}
          >
            {VIDEO_CLIPS.map((video) => (
              <article
                key={video.id}
                className="bg-[#FAFAF8] border border-[#E5E4DF] rounded-xl overflow-hidden flex flex-col"
              >
                <div className="aspect-video w-full border-b border-[#E5E4DF] bg-[#0F223A]">
                  <video
                    src={video.src}
                    poster={video.poster}
                    controls
                    playsInline
                    preload="metadata"
                    aria-label={video.title}
                    className="w-full h-full object-contain"
                  >
                    Pelayar anda tidak menyokong paparan video HTML5.
                  </video>
                </div>

                <div className="p-6 flex-1 flex flex-col">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B7280] mb-2 tabular-nums">
                    <span className="font-medium text-[#8A2851]">{video.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{video.duration}</span>
                    <span aria-hidden="true">·</span>
                    <span>{video.format}</span>
                  </div>
                  <h3 className="font-[family-name:var(--font-display)] text-xl font-semibold text-[#0F223A] leading-snug mb-2">
                    {video.title}
                  </h3>
                  <p className="text-sm text-[#4B5563] leading-relaxed mb-4">
                    {video.description}
                  </p>

                  <ul className="list-disc pl-4 space-y-1.5 pt-4 border-t border-[#E5E4DF] mb-5 text-sm text-[#374151] marker:text-[#8A2851]">
                    {video.highlights.map((item) => (
                      <li key={item} className="leading-snug">
                        {item}
                      </li>
                    ))}
                  </ul>

                  <div className="mt-auto">
                    <a
                      href={CONTACT_INFO.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#0F223A] hover:bg-[#8A2851] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8A2851]"
                    >
                      <span>Tanya Mengenai Kursus</span>
                      <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
