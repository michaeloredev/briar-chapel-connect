import type { Metadata } from "next";
import { Suspense } from "react";
import { Atkinson_Hyperlegible_Next, Rubik } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import BreadcrumbsBar from "@/components/common/BreadcrumbsBar";
import BreadcrumbTitleProvider from "@/components/common/BreadcrumbTitleProvider";
import RoleProvider from "@/components/auth/RoleProvider";
import ThemeProvider from "@/components/theme/ThemeProvider";
import { NO_FLASH_THEME_SCRIPT } from "@/components/theme/no-flash-theme-script";

// Headings use Rubik and body text Atkinson Hyperlegible Next, which was drawn
// for readability. globals.css maps them to font-display and font-sans.
const rubik = Rubik({
  variable: "--font-rubik",
  subsets: ["latin"],
});

const atkinson = Atkinson_Hyperlegible_Next({
  variable: "--font-atkinson",
  subsets: ["latin"],
  // next/font has no metrics for this face, so it can't build a size-matched
  // fallback and warns on every request. Name the fallback ourselves instead.
  adjustFontFallback: false,
  fallback: ["system-ui", "sans-serif"],
});

export const metadata: Metadata = {
  title: "Briar Chapel Connect - Your Neighborhood Hub",
  description:
    "Find local services, buy and sell items, discover community events in Briar Chapel",
};

/** Site colors and fonts for Clerk's screens; the --auth-* values switch with the theme (globals.css). */
const CLERK_APPEARANCE = {
  variables: {
    colorPrimary: 'var(--auth-primary)',
    colorPrimaryForeground: 'var(--auth-primary-fg)',
    colorBackground: 'var(--auth-bg)',
    colorForeground: 'var(--auth-fg)',
    colorMutedForeground: 'var(--auth-muted-fg)',
    colorInput: 'var(--auth-input)',
    colorInputForeground: 'var(--auth-fg)',
    colorNeutral: 'var(--auth-neutral)',
    fontFamily: 'var(--font-atkinson), system-ui, sans-serif',
    borderRadius: '0.75rem',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider
      publishableKey={process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}
      signInUrl={process.env.NEXT_PUBLIC_CLERK_SIGN_IN_URL}
      signUpUrl={process.env.NEXT_PUBLIC_CLERK_SIGN_UP_URL}
      signInFallbackRedirectUrl={process.env.NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL}
      signUpFallbackRedirectUrl={process.env.NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL}
      appearance={CLERK_APPEARANCE}
    >
      <html lang="en" suppressHydrationWarning>
        <head>
          <script dangerouslySetInnerHTML={{ __html: NO_FLASH_THEME_SCRIPT }} />
        </head>
        <body
          className={`${rubik.variable} ${atkinson.variable} antialiased flex flex-col min-h-screen`}
        >
          <ThemeProvider>
            <RoleProvider>
              <BreadcrumbTitleProvider>
                <Header />
                <div className="bg-linear-to-b from-page-top to-page-bottom dark:from-page-top-dark dark:to-page-bottom-dark">
                  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <Suspense fallback={null}>
                      <BreadcrumbsBar />
                    </Suspense>
                  </div>
                </div>
                {/* Fills the space between the header and footer, so the footer
                    sits at the bottom of short pages. Pages fill it with flex-1. */}
                <div className="flex flex-1 flex-col bg-linear-to-b from-page-top to-page-bottom dark:from-page-top-dark dark:to-page-bottom-dark">
                  {children}
                </div>
                <Footer />
              </BreadcrumbTitleProvider>
            </RoleProvider>
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
