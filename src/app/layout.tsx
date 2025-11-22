import "~/styles/globals.css";

import { TRPCReactProvider } from "~/trpc/react";
import { Inter, Poppins } from "next/font/google";

// Load fonts
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: 'swap',
});

const poppins = Poppins({
  weight: ['400', '500', '600', '700'],
  subsets: ["latin"],
  variable: "--font-poppins",
  display: 'swap',
});

export const metadata = {
  title: "Smart Content Management System",
  description: "A modern, AI-powered CMS with advanced analytics and intelligent content organization",
  icons: [{ rel: "icon", url: "/favicon.ico" }],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#111827" />
      </head>
      <body className={`font-sans ${inter.variable} ${poppins.variable} bg-gray-900 text-gray-100 antialiased`}>
        <TRPCReactProvider>
          <div className="min-h-screen animate-fade-in">
            {children}
          </div>
        </TRPCReactProvider>
      </body>
    </html>
  );
}
