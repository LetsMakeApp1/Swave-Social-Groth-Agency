import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import AppLogo from '../components/AppLogo';

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#08060f] text-white">
      {/* Header */}
      <header className="border-b border-white/10 px-4 py-5 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <Link to="/" className="flex items-center gap-3" data-testid="terms-header-logo">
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
            data-testid="terms-back-home"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
        </div>
      </header>

      {/* Content */}
      <main className="px-4 py-16 sm:px-6 lg:px-8" data-testid="terms-content">
        <div className="mx-auto max-w-4xl">
          <h1 className="font-outfit text-4xl font-bold tracking-tight text-white sm:text-5xl" data-testid="terms-title">
            Terms of Service
          </h1>
          <p className="mt-3 text-sm text-swave-text-muted" data-testid="terms-last-updated">
            Last Updated: April 2026
          </p>

          <div className="mt-12 space-y-12 text-swave-text-body leading-7">
            {/* Section 1 */}
            <section data-testid="terms-section-1">
              <h2 className="font-outfit text-lg font-semibold text-white">1. Acceptance of Terms</h2>
              <div className="mt-4 space-y-4">
                <p>
                  By accessing or using SWAVE ("we", "our", or "us"), you agree to be bound by these Terms of Service.
                </p>
                <p>
                  If you do not agree, you may not use the platform or services.
                </p>
              </div>
            </section>

            {/* Section 2 */}
            <section data-testid="terms-section-2">
              <h2 className="font-outfit text-lg font-semibold text-white">2. Services Provided</h2>
              <div className="mt-4 space-y-4">
                <p>SWAVE provides a growth operating system that includes:</p>
                <ul className="list-disc space-y-2 pl-6">
                  <li>Business assessments and recommendations</li>
                  <li>Marketing and growth services</li>
                  <li>Content creation and management tools</li>
                  <li>Automation and analytics features</li>
                </ul>
                <p>All services are provided on an "as available" basis and may evolve over time.</p>
              </div>
            </section>

            {/* Section 3 */}
            <section data-testid="terms-section-3">
              <h2 className="font-outfit text-lg font-semibold text-white">3. User Responsibilities</h2>
              <div className="mt-4 space-y-4">
                <p>By using SWAVE, you agree to:</p>
                <ul className="list-disc space-y-2 pl-6">
                  <li>Provide accurate and complete information</li>
                  <li>Maintain the security of your account credentials</li>
                  <li>Use the platform in compliance with applicable laws and platform policies</li>
                  <li>Not misuse, disrupt, or attempt unauthorized access to the system</li>
                </ul>
                <p>You are responsible for all activity under your account.</p>
              </div>
            </section>

            {/* Section 4 */}
            <section data-testid="terms-section-4">
              <h2 className="font-outfit text-lg font-semibold text-white">4. Payments & Billing</h2>
              <div className="mt-4 space-y-4">
                <p>Some services require payment, including subscriptions or one-time services.</p>
                <ul className="list-disc space-y-2 pl-6">
                  <li>Payments are processed through third-party providers (e.g., Stripe, PayPal)</li>
                  <li>Pricing, billing terms, and service scope will be clearly communicated</li>
                  <li>SWAVE does not guarantee specific business results or outcomes</li>
                </ul>
                <p>Failure to complete payment may result in service suspension.</p>
              </div>
            </section>

            {/* Section 5 */}
            <section data-testid="terms-section-5">
              <h2 className="font-outfit text-lg font-semibold text-white">5. Third-Party Integrations</h2>
              <div className="mt-4 space-y-4">
                <p>SWAVE integrates with third-party platforms, including social media services such as Instagram and Facebook.</p>
                <p>By connecting your accounts:</p>
                <ul className="list-disc space-y-2 pl-6">
                  <li>You authorize SWAVE to access and use permitted data to provide services</li>
                  <li>You acknowledge that third-party platforms operate independently</li>
                  <li>SWAVE is not responsible for outages, API changes, or limitations imposed by those platforms</li>
                </ul>
                <p>Use of such integrations must comply with the respective platform terms.</p>
              </div>
            </section>

            {/* Section 6 */}
            <section data-testid="terms-section-6">
              <h2 className="font-outfit text-lg font-semibold text-white">6. Intellectual Property</h2>
              <div className="mt-4 space-y-4">
                <p>All platform content, systems, and software are the property of SWAVE unless otherwise stated.</p>
                <ul className="list-disc space-y-2 pl-6">
                  <li>Clients retain ownership of their own content and data</li>
                  <li>You may not copy, distribute, or reverse-engineer SWAVE systems without permission</li>
                  <li>Any custom deliverables may be subject to separate agreements</li>
                </ul>
              </div>
            </section>

            {/* Section 7 */}
            <section data-testid="terms-section-7">
              <h2 className="font-outfit text-lg font-semibold text-white">7. Termination</h2>
              <div className="mt-4 space-y-4">
                <p>We may suspend or terminate access to SWAVE if:</p>
                <ul className="list-disc space-y-2 pl-6">
                  <li>Terms are violated</li>
                  <li>The platform is misused</li>
                  <li>Required payments are not fulfilled</li>
                </ul>
                <p>You may stop using SWAVE at any time.</p>
                <p>Upon termination, access to services and data may be limited or removed.</p>
              </div>
            </section>

            {/* Section 8 */}
            <section data-testid="terms-section-8">
              <h2 className="font-outfit text-lg font-semibold text-white">8. Limitation of Liability</h2>
              <div className="mt-4 space-y-4">
                <p>To the maximum extent permitted by law:</p>
                <ul className="list-disc space-y-2 pl-6">
                  <li>SWAVE is not liable for indirect, incidental, or consequential damages</li>
                  <li>We are not responsible for losses resulting from platform downtime, third-party services, or external factors</li>
                  <li>All services are provided without guarantees of specific performance or results</li>
                </ul>
              </div>
            </section>

            {/* Section 9 */}
            <section data-testid="terms-section-9">
              <h2 className="font-outfit text-lg font-semibold text-white">9. Changes to Terms</h2>
              <div className="mt-4 space-y-4">
                <p>We may update these Terms from time to time.</p>
                <p>Continued use of SWAVE after updates constitutes acceptance of the revised Terms.</p>
              </div>
            </section>

            {/* Section 10 */}
            <section data-testid="terms-section-10">
              <h2 className="font-outfit text-lg font-semibold text-white">10. Contact Information</h2>
              <div className="mt-4 space-y-4">
                <p>For questions regarding these Terms:</p>
                <p>
                  <span className="font-medium text-white">Email:</span>{' '}
                  <a
                    href="mailto:support@swaveservices.com"
                    className="text-swave-primary transition-colors hover:text-swave-primary/80"
                    data-testid="terms-contact-email"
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
      <footer className="border-t border-white/10 px-4 py-8 sm:px-6 lg:px-8" data-testid="terms-footer">
        <div className="mx-auto max-w-4xl text-center">
          <p className="text-sm text-swave-text-muted">
            &copy; {new Date().getFullYear()} SWAVE. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
