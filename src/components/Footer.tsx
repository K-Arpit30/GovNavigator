import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="bg-surface-container-lowest border-t border-outline-variant/20 w-full py-16 px-8">
      <div className="max-w-screen-2xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
        <div className="max-w-xs">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-6 h-6 bg-primary rounded-md flex items-center justify-center">
              <span className="material-symbols-outlined text-white text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>rocket_launch</span>
            </div>
            <span className="font-display text-headline-md font-bold text-on-surface">GovNavigator</span>
          </div>
          <p className="text-on-surface-variant text-sm">
            Empowering Indian citizens with AI-driven access to digital infrastructure and governance.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
          <a href="#" className="text-on-surface-variant hover:text-primary transition-colors text-sm font-semibold">Terms</a>
          <a href="#" className="text-on-surface-variant hover:text-primary transition-colors text-sm font-semibold">Privacy</a>
          <a href="#" className="text-on-surface-variant hover:text-primary transition-colors text-sm font-semibold">Contact</a>
        </div>
        <div className="mt-12 pt-8 border-t border-outline-variant/20 flex flex-col md:flex-row justify-between items-center gap-6">
          <p className="text-on-surface-variant text-sm font-medium">
            © {new Date().getFullYear()} GovNavigator. An AI-Native Digital Infrastructure Initiative.
          </p>
        </div>
      </div>
    </footer>
  );
}
