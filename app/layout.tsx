import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import BreadcrumbsBar from "@/components/common/BreadcrumbsBar";
import BreadcrumbTitleProvider from "@/components/common/BreadcrumbTitleProvider";
import RoleProvider from "@/components/auth/RoleProvider";
import ThemeProvider from "@/components/theme/ThemeProvider";
import { NO_FLASH_THEME_SCRIPT } from "@/components/theme/no-flash-theme-script";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Briar Chapel Connect - Your Neighborhood Hub",
  description:
    "Find local services, buy and sell items, discover community events in Briar Chapel",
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
    >
      <html lang="en" suppressHydrationWarning>
        <head>
          <script dangerouslySetInnerHTML={{ __html: NO_FLASH_THEME_SCRIPT }} />
        </head>
        <body
          className={`${geistSans.variable} ${geistMono.variable} antialiased flex flex-col min-h-screen`}
        >
          <ThemeProvider>
            <RoleProvider>
              <BreadcrumbTitleProvider>
                <Header />
                <div className="bg-linear-to-b from-page-top to-page-bottom dark:from-slate-900 dark:to-slate-800">
                  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <Suspense fallback={null}>
                      <BreadcrumbsBar />
                    </Suspense>
                  </div>
                </div>
                {/* Fills the space between the header and footer, so the footer
                    sits at the bottom of short pages. Pages fill it with flex-1. */}
                <div className="flex flex-1 flex-col bg-linear-to-b from-page-top to-page-bottom dark:from-slate-900 dark:to-slate-800">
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
