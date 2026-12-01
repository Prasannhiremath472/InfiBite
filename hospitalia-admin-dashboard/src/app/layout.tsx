import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { HospitaliaProvider } from "@/context/HospitaliaContext";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "HOSPITALIA — Smart QR & NFC Hospitality SaaS Platform",
  description: "Enterprise guest engagement and digital operations platform for UK hospitality venues.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased text-[#18181B] bg-[#F8F9FA]`}
      >
        <HospitaliaProvider>{children}</HospitaliaProvider>
      </body>
    </html>
  );
}
