import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { HospitaliaProvider } from "@/context/HospitaliaContext";

export const metadata: Metadata = {
  title: "HOSPITALIA — Smart QR & NFC Hospitality SaaS Platform",
  description: "Enterprise guest engagement and digital operations platform for restaurants, canteens and cafés in India.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${GeistSans.variable} ${GeistMono.variable} font-sans antialiased text-[#18181B] bg-[#F8F9FA]`}
      >
        <HospitaliaProvider>{children}</HospitaliaProvider>
      </body>
    </html>
  );
}
