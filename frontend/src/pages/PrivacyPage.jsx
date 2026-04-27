import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import AppLogo from '../components/AppLogo';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#08060f] text-white">
      {/* Header */}
      <header className="border-b border-white/10 px-4 py-5 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <Link to="/" className="flex items-center gap-3" data-testid="privacy-header-logo">
            <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-white/5">
              <AppLogo className="h-10 w-10 object-contain" alt="SWAVE logo" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-outfit text-lg font-semibold tracking-[0.22em] text-white">SWAVE</span>
              <span className="text-[10px] uppercase tracking-[0.32em] text-swave-text-muted">Growth Operating System</span>
            </div>
          </Link>
          <Link
            to="/"
            className="flex items-center gap-2 text-sm text-swave-text-muted transition-colors hover:text-white"
            data-testid="privacy-back-home"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
        </div>
      </header>

      {/* Content */}
      <main className="px-4 py-16 sm:px-6 lg:px-8" data-testid="privacy-content">
        <div className="mx-auto max-w-4xl">
          <h1 className="font-outfit text-4xl font-bold tracking-tight text-white sm:text-5xl" data-testid="privacy-title">
            Privacy Policy
          </h1>
          <p className="mt-3 text-sm text-swave-text-muted" data-testid="privacy-last-updated">
            Last Updated: April 2026
          </p>

          <div className="mt-12 space-y-12 text-swave-text-body leading-7">
            {/* Section 1 */}
            <section data-testid="privacy-section-1">
              <h2 className="font-outfit text-lg font-semibold text-white">1. Introduction</h2>
              <div className="mt-4 space-y-4">
                <p>
                  SWAVE ("we", "our", or "us") is committed to protecting your privacy and handling your data transparently.
                </p>
                <p>
                  This Privacy Policy explains how we collect, use, and safeguard your information when you use our website, platform, and services.
                </p>
                <p>
                  By using SWAVE, you agree to the practices described in this policy.
                </p>
              </div>
            </section>

            {/* Section 2 */}
            <section data-testid="privacy-section-2">
              <h2 className="font-outfit text-lg font-semibold text-white">2. Information We Collect</h2>
              <div className="mt-4 space-y-4">
                <p>We collect only the information necessary to provide our services:</p>
                <ul className="list-disc space-y-2 pl-6">
                  <li><span className="font-medium text-white">Personal Information:</span> Name, email address, phone number</li>
                  <li><span className="font-medium text-white">Business Information:</span> Company details and service requirements</li>
                  <li><span className="font-medium text-white">Assessment Data:</span> Responses submitted through our growth assessment tools</li>
                  <li><span className="font-medium text-white">Platform Data:</span> Information from connected accounts (e.g., Instagram, Facebook) when you authorize access via Meta</li>
                  <li><span className="font-medium text-white">Usage Data:</span> Platform interactions, feature usage, and activity logs</li>
                </ul>
                <p>We do not collect unnecessary or unrelated personal data.</p>
              </div>
            </section>

            {/* Section 3 */}
            <section data-testid="privacy-section-3">
              <h2 className="font-outfit text-lg font-semibold text-white">3. How We Use Your Information</h2>
              <div className="mt-4 space-y-4">
                <p>We use your information strictly to:</p>
                <ul className="list-disc space-y-2 pl-6">
                  <li>Deliver and improve SWAVE services</li>
                  <li>Generate growth recommendations and strategies</li>
                  <li>Manage communication and support</li>
                  <li>Process billing and transactions</li>
                  <li>Analyze performance and platform usage</li>
                  <li>Maintain security and prevent fraud</li>
                </ul>
                <p>We do not sell, rent, or trade your personal data.</p>
              </div>
            </section>

            {/* Section 4 */}
            <section data-testid="privacy-section-4">
              <h2 className="font-outfit text-lg font-semibold text-white">4. Third-Party Services & Platform Integrations</h2>
              <div className="mt-4 space-y-4">
                <p>SWAVE integrates with third-party services to operate effectively, including:</p>
                <ul className="list-disc space-y-2 pl-6">
                  <li>Meta platforms (Instagram and Facebook APIs)</li>
                  <li>Payment providers (e.g., Stripe, PayPal)</li>
                  <li>Communication services (email and messaging providers)</li>
                </ul>
                <p>
                  When you connect a social account, we access only the data necessary to provide requested functionality, in accordance with Meta's Platform Terms.
                </p>
                <p>We do not use platform data for unrelated purposes.</p>
              </div>
            </section>

            {/* Section 5 */}
            <section data-testid="privacy-section-5">
              <h2 className="font-outfit text-lg font-semibold text-white">5. Data Storage & Security</h2>
              <div className="mt-4 space-y-4">
                <p>We implement industry-standard safeguards to protect your data:</p>
                <ul className="list-disc space-y-2 pl-6">
                  <li>Secure cloud-based storage</li>
                  <li>Encryption of sensitive information (including access tokens)</li>
                  <li>Restricted system access</li>
                </ul>
                <p>
                  While no system is completely secure, we take reasonable and appropriate measures to protect your information.
                </p>
              </div>
            </section>

            {/* Section 6 */}
            <section data-testid="privacy-section-6">
              <h2 className="font-outfit text-lg font-semibold text-white">6. Your Rights & Control</h2>
              <div className="mt-4 space-y-4">
                <p>You maintain full control over your data. You may:</p>
                <ul className="list-disc space-y-2 pl-6">
                  <li>Access your personal data</li>
                  <li>Request corrections</li>
                  <li>Request deletion of your data</li>
                  <li>Disconnect third-party integrations at any time</li>
                </ul>
                <p>Disconnecting a platform account immediately stops further data access.</p>
              </div>
            </section>

            {/* Section 7 */}
            <section data-testid="privacy-section-7">
              <h2 className="font-outfit text-lg font-semibold text-white">7. Data Deletion</h2>
              <div className="mt-4 space-y-4">
                <p>You can request deletion of your data at any time.</p>
                <p>Methods include:</p>
                <ul className="list-disc space-y-2 pl-6">
                  <li>Contacting us directly</li>
                  <li>Using in-app account controls (if available)</li>
                  <li>Platform-based requests (e.g., via Meta data deletion tools)</li>
                </ul>
                <p>For Meta integrations, we comply with all platform data deletion requirements.</p>
                <p>Requests are processed within a reasonable timeframe.</p>
              </div>
            </section>

            {/* Section 8 */}
            <section data-testid="privacy-section-8">
              <h2 className="font-outfit text-lg font-semibold text-white">8. Contact Information</h2>
              <div className="mt-4 space-y-4">
                <p>For any questions or data requests, contact us:</p>
                <p>
                  <span className="font-medium text-white">Email:</span>{' '}
                  <a
                    href="mailto:support@swaveservices.com"
                    className="text-swave-primary transition-colors hover:text-swave-primary/80"
                    data-testid="privacy-contact-email"
                  >
                    support@swaveservices.com
                  </a>
                </p>
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 px-4 py-8 sm:px-6 lg:px-8" data-testid="privacy-footer">
        <div className="mx-auto max-w-4xl text-center">
          <p className="text-sm text-swave-text-muted">
            &copy; {new Date().getFullYear()} SWAVE. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
