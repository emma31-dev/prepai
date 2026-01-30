import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { 
  LandingHeader, 
  HeroSection, 
  FeaturesSection, 
  LogoStrip, 
  LandingFooter,
  BackgroundBlobs,
  ShowcaseSection,
  StatsSection,
  IntegrationsSection,
  ProctoringSection,
  PremiumFeaturesSection,
} from "../components/landing";

const Landing = () => {
  const location = useLocation();

  // Handle hash navigation on page load
  useEffect(() => {
    if (location.hash) {
      const sectionId = location.hash.replace('#', '');
      setTimeout(() => {
        const element = document.getElementById(sectionId);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    }
  }, [location.hash]);

  return (
    <div className="min-h-screen relative overflow-x-hidden scroll-smooth" style={{ backgroundColor: '#F8FAFC' }}>
      {/* Background Blobs */}
      <BackgroundBlobs />
      
      {/* Content */}
      <div className="relative z-10">
        <LandingHeader />
        <HeroSection />
        <LogoStrip />
        <section id="features">
          <FeaturesSection />
        </section>
        <section id="integrations">
          <IntegrationsSection />
        </section>
        <section id="proctoring">
          <ProctoringSection />
        </section>
        <section id="premium">
          <PremiumFeaturesSection />
        </section>
        <section id="solutions">
          <ShowcaseSection />
        </section>
        <section id="resources">
          <StatsSection />
        </section>
        <LandingFooter />
      </div>
    </div>
  );
};

export default Landing;