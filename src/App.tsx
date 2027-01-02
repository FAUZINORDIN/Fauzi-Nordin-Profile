import { useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { JourneyBiodataSection } from './components/JourneyBiodataSection';
import { VideoClipsSection } from './components/VideoClipsSection';
import { TrainingGallerySection } from './components/TrainingGallerySection';
import { ProgramsExperienceSection } from './components/ProgramsExperienceSection';
import { CertificationsSection } from './components/CertificationsSection';
import { ArticlesSection } from './components/ArticlesSection';
import { ContactFooterSection } from './components/ContactFooterSection';
import { LightboxModal, LightboxSlide } from './components/LightboxModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ReflectionProvider } from './contexts/ReflectionContext';
import { ReflectionAdminModal } from './components/ReflectionAdminModal';

export default function App() {
  const [lightboxState, setLightboxState] = useState<{
    slides: LightboxSlide[];
    index: number;
  } | null>(null);
  const [adminOpen, setAdminOpen] = useState(() => window.location.hash === '#admin');

  useEffect(() => {
    const syncHash = () => {
      if (window.location.hash === '#admin') {
        setAdminOpen(true);
      }
    };
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  const openAdmin = () => {
    setAdminOpen(true);
    if (window.location.hash !== '#admin') {
      window.history.replaceState(null, '', '#admin');
    }
  };

  const closeAdmin = () => {
    setAdminOpen(false);
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  };

  const openLightbox = (slides: LightboxSlide[], index: number) => {
    setLightboxState({ slides, index });
  };

  return (
    <ErrorBoundary>
      <ReflectionProvider>
        <div className="min-h-screen bg-[#FAFAF8] text-[#111827]">
          <Navbar />
          <main>
            <HeroSection onOpenLightbox={openLightbox} />
            <JourneyBiodataSection onOpenLightbox={openLightbox} />
            <VideoClipsSection />
            <TrainingGallerySection onOpenLightbox={openLightbox} />
            <ProgramsExperienceSection />
            <CertificationsSection onOpenLightbox={openLightbox} />
            <ArticlesSection />
            <ContactFooterSection onOpenAdmin={openAdmin} />
          </main>

          {lightboxState && (
            <LightboxModal
              slides={lightboxState.slides}
              initialIndex={lightboxState.index}
              onClose={() => setLightboxState(null)}
            />
          )}

          {adminOpen && <ReflectionAdminModal onClose={closeAdmin} />}
        </div>
      </ReflectionProvider>
    </ErrorBoundary>
  );
}
