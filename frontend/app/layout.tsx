import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "Hidden Tax Estimator - Privacy-Preserving Tax Calculation",
  description: "Secure and private tax estimation using Fully Homomorphic Encryption (FHE) technology powered by Zama FHEVM",
  keywords: ["FHE", "FHEVM", "tax", "privacy", "encryption", "Zama"],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
