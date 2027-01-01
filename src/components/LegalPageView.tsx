import { ArrowLeft } from 'lucide-react';
import { type LegalPageSlug, type SiteSettings } from '../lib/types';

interface LegalPageViewProps {
  slug: LegalPageSlug;
  settings: SiteSettings;
  onBack: () => void;
}

export function LegalPageView({ slug, settings, onBack }: LegalPageViewProps) {
  const contentMap: Record<LegalPageSlug, { title: string; paragraphs: string[] }> = {
    about: {
      title: 'ನಮ್ಮ ಬಗ್ಗೆ (About VICHARA360)',
      paragraphs: [
        'ವಿಚಾರ360 (VICHARA360) ಕರ್ನಾಟಕದ ಸಮಗ್ರ, ನಿಖರ ಮತ್ತು ಸ್ವತಂತ್ರ ಕನ್ನಡ ಡಿಜಿಟಲ್ ದಿನಪತ್ರಿಕೆಯಾಗಿದೆ. ರಾಜ್ಯದ ಪ್ರತಿಯೊಂದು ಜಿಲ್ಲೆ, ತಾಲೂಕು ಮತ್ತು ಗ್ರಾಮೀಣ ಭಾಗದ ಧ್ವನಿಯನ್ನು ಡಿಜಿಟಲ್ ವೇದಿಕೆಗೆ ತರುವುದು ನಮ್ಮ ಮೂಲ ಧ್ಯೇಯವಾಗಿದೆ.',
        'ಕರ್ನಾಟಕ, ರಾಜಕೀಯ, ಸಿನಿಮಾ, ಕ್ರೀಡೆ, ತಂತ್ರಜ್ಞಾನ, ಕೃಷಿ, ಶಿಕ್ಷಣ, ಉದ್ಯೋಗ, ವ್ಯಾಪಾರ ಮತ್ತು ಆರೋಗ್ಯ ಕ್ಷೇತ್ರಗಳ ಕುರಿತು ವಸ್ತುನಿಷ್ಠ ವರದಿಗಾರಿಕೆ ಮತ್ತು ಆಳವಾದ ವಿಶ್ಲೇಷಣೆಯನ್ನು ನಮ್ಮ ಸಂಪಾದಕೀಯ ತಂಡ ನಿರಂತರವಾಗಿ ಪ್ರಕಟಿಸುತ್ತದೆ.',
      ],
    },
    contact: {
      title: 'ಸಂಪರ್ಕಿಸಿ (Contact Us)',
      paragraphs: [
        `ಸಂಪಾದಕೀಯ ವಿಭಾಗ, ಸುದ್ದಿ ಮಾಹಿತಿ ಅಥವಾ ಪ್ರಕಟಣಾ ವಿಚಾರಣೆಗಳಿಗಾಗಿ ನಮಗೆ ಇಮೇಲ್ ಮಾಡಿ: ${settings.contactEmail}`,
        `ಕಚೇರಿ ವಿಳಾಸ: ${settings.officeAddress}`,
        'ಜಾಹೀರಾತು ಹಾಗೂ ಪ್ರಾಯೋಜಕತ್ವದ ವಿವರಗಳಿಗಾಗಿ ನಿಮ್ಮ ಸಂಸ್ಥೆಯ ಮಾಹಿತಿಯೊಂದಿಗೆ ಮೇಲಿನ ಇಮೇಲ್ ವಿಳಾಸವನ್ನು ಸಂಪರ್ಕಿಸಿ.',
      ],
    },
    'editorial-policy': {
      title: 'ಸಂಪಾದಕೀಯ ನೀತಿ (Editorial Policy)',
      paragraphs: [
        'ವಿಚಾರ360 ಸತ್ಯನಿಷ್ಠೆ, ನಿಷ್ಪಕ್ಷಪಾತತೆ ಮತ್ತು ಸಾರ್ವಜನಿಕ ಹಿತಾಸಕ್ತಿಯನ್ನು ತನ್ನ ಪತ್ರಿಕೋದ್ಯಮದ ಮೂಲ ತತ್ವಗಳಾಗಿ ಪಾಲಿಸುತ್ತದೆ.',
        'ಪ್ರತಿಯೊಂದು ಸುದ್ದಿಯನ್ನು ಪ್ರಕಟಿಸುವ ಮೊದಲು ವಿಶ್ವಾಸಾರ್ಹ ಮೂಲಗಳಿಂದ ಪರಿಶೀಲಿಸಲಾಗುತ್ತದೆ. ಯಾವುದೇ ವ್ಯಕ್ತಿ, ಸಂಸ್ಥೆ ಅಥವಾ ಸಮುದಾಯದ ಬಗ್ಗೆ ಅಪಪ್ರಚಾರ ಅಥವಾ ಪೂರ್ವಾಗ್ರಹಪೀಡಿತ ವರದಿಗಳನ್ನು ನಾವು ಬೆಂಬಲಿಸುವುದಿಲ್ಲ.',
      ],
    },
    'privacy-policy': {
      title: 'ಗೌಪ್ಯತಾ ನೀತಿ (Privacy Policy)',
      paragraphs: [
        'ವಿಚಾರ360 ಓದುಗರ ಗೌಪ್ಯತೆಯನ್ನು ಗೌರವಿಸುತ್ತದೆ. ನಮ್ಮ ಜಾಲತಾಣವನ್ನು ಓದಲು ಯಾವುದೇ ವೈಯಕ್ತಿಕ ಮಾಹಿತಿಯನ್ನು ನೀಡುವ ಅಗತ್ಯವಿಲ್ಲ.',
        'ಓದುಗರ ಅನುಭವವನ್ನು ಉತ್ತಮಪಡಿಸಲು ಮತ್ತು ಒಟ್ಟು ಭೇಟಿಗಳ ಸಂಖ್ಯೆಯನ್ನು ಅಳೆಯಲು ಅನಾಮಧೇಯ ವಿಶ್ಲೇಷಣಾ ಮಾಹಿತಿಯನ್ನು ಮಾತ್ರ ಬಳಸಲಾಗುತ್ತದೆ. ಆಡ್ಮಿನ್ ಲಾಗಿನ್ ಮಾಹಿತಿಯನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ರಕ್ಷಿಸಲಾಗುತ್ತದೆ.',
      ],
    },
    terms: {
      title: 'ನಿಯಮಗಳು ಮತ್ತು ಷರತ್ತುಗಳು (Terms and Conditions)',
      paragraphs: [
        'ವಿಚಾರ360 ಜಾಲತಾಣದಲ್ಲಿ ಪ್ರಕಟವಾಗುವ ಎಲ್ಲಾ ಲೇಖನಗಳು, ಛಾಯಾಚಿತ್ರಗಳು ಮತ್ತು ಗ್ರಾಫಿಕ್ಸ್ ವಿನ್ಯಾಸಗಳು ಹಕ್ಕುಸ್ವಾಮ್ಯ ಕಾಯ್ದೆಯಡಿಯಲ್ಲಿ ರಕ್ಷಿಸಲ್ಪಟ್ಟಿವೆ.',
        'ಪೂರ್ವಾನುಮತಿಯಿಲ್ಲದೆ ಯಾವುದೇ ವಾಣಿಜ್ಯ ಉದ್ದೇಶಕ್ಕೆ ವಿಷಯವನ್ನು ಪುನರ್‌ಪ್ರಕಟಿಸುವುದು ಅಥವಾ ವಿರೂಪಗೊಳಿಸುವುದು ನಿಷಿದ್ಧ.',
      ],
    },
    disclaimer: {
      title: 'ಹಕ್ಕುತ್ಯಾಗ (Disclaimer)',
      paragraphs: [
        'ಜಾಲತಾಣದಲ್ಲಿನ ಮಾಹಿತಿಯ ನಿಖರತೆಯನ್ನು ಕಾಪಾಡಲು ಸಂಪಾದಕೀಯ ತಂಡ ನಿರಂತರವಾಗಿ ಶ್ರಮಿಸುತ್ತದೆ. ಆದರೂ ಲೇಖನಗಳಲ್ಲಿನ ಅಭಿಪ್ರಾಯಗಳು ಆಯಾ ಲೇಖಕರ ವೈಯಕ್ತಿಕ ವಿಚಾರಗಳಾಗಿರುತ್ತವೆ.',
        'ಆರೋಗ್ಯ, ಉದ್ಯೋಗ, ಹಣಕಾಸು ಅಥವಾ ಕೃಷಿಗೆ ಸಂಬಂಧಿಸಿದ ಮಾಹಿತಿಯನ್ನು ಕೇವಲ ಮಾರ್ಗದರ್ಶನವಾಗಿ ಮಾತ್ರ ಪರಿಗಣಿಸಿ, ಅಗತ್ಯವಿದ್ದಾಗ ಸಂಬಂಧಿತ ತಜ್ಞರನ್ನು ಅಥವಾ ಅಧಿಕೃತ ಇಲಾಖೆಗಳನ್ನು ಸಂಪರ್ಕಿಸಿ.',
      ],
    },
    'corrections-policy': {
      title: 'ತಿದ್ದುಪಡಿ ನೀತಿ (Corrections Policy)',
      paragraphs: [
        'ಯಾವುದೇ ಪ್ರಕಟಿತ ಸುದ್ದಿಯಲ್ಲಿ ತಾಂತ್ರಿಕ ಅಥವಾ ವಾಸ್ತವಿಕ ದೋಷ ಕಂಡುಬಂದಲ್ಲಿ, ಅದನ್ನು ತಕ್ಷಣವೇ ಸರಿಪಡಿಸಿ ಓದುಗರಿಗೆ ಪಾರದರ್ಶಕವಾಗಿ ತಿಳಿಸುವುದು ನಮ್ಮ ಜವಾಬ್ದಾರಿ.',
        `ತಿದ್ದುಪಡಿ ವಿನಂತಿಗಳನ್ನು ಲೇಖನದ ಶೀರ್ಷಿಕೆ ಮತ್ತು ವಿವರಗಳೊಂದಿಗೆ ${settings.contactEmail} ವಿಳಾಸಕ್ಕೆ ಕಳುಹಿಸಬಹುದು.`,
      ],
    },
    'advertisement-policy': {
      title: 'ಜಾಹೀರಾತು ನೀತಿ (Advertisement Policy)',
      paragraphs: [
        'ವಿಚಾರ360 ಜಾಲತಾಣದಲ್ಲಿನ ಎಲ್ಲಾ ಜಾಹೀರಾತುಗಳು ಮತ್ತು ಪ್ರಾಯೋಜಿತ ವಿಷಯಗಳನ್ನು ಸಂಪಾದಕೀಯ ಸುದ್ದಿಗಳಿಂದ ಸ್ಪಷ್ಟವಾಗಿ ಬೇರ್ಪಡಿಸಿ “ಜಾಹೀರಾತು” ಎಂಬ ಲೇಬಲ್‌ನೊಂದಿಗೆ ಪ್ರದರ್ಶಿಸಲಾಗುತ್ತದೆ.',
        'ದಾರಿತಪ್ಪಿಸುವ, ಕಾನೂನುಬಾಹಿರ ಅಥವಾ ಸಾರ್ವಜನಿಕ ಹಿತಕ್ಕೆ ವಿರುದ್ಧವಾದ ಜಾಹೀರಾತುಗಳನ್ನು ಪ್ರಕಟಿಸುವುದಿಲ್ಲ. Google AdSense ಮತ್ತು ನೇರ ಬ್ರ್ಯಾಂಡ್ ಸಹಭಾಗಿತ್ವಕ್ಕೆ ನಾವು ಸಿದ್ಧರಾಗಿದ್ದೇವೆ.',
      ],
    },
  };

  const page = contentMap[slug];

  return (
    <section className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-ink-soft hover:text-press mb-8 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>ಮುಖಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ</span>
      </button>

      <div className="border-t-2 border-ink pt-6 space-y-6">
        <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-ink leading-snug">
          {page.title}
        </h1>
        <div className="space-y-5 text-base sm:text-[17px] leading-[1.85] text-ink-soft">
          {page.paragraphs.map((text, idx) => (
            <p key={idx}>{text}</p>
          ))}
        </div>
      </div>
    </section>
  );
}
