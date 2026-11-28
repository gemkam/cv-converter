import "./globals.css";
import { Analytics } from "@vercel/analytics/next";

export const metadata = {
  title: "CV Converter | ATS CV in any country format",
  description: "Convert your CV to Irish, European, Canadian, American, UK, Gulf and more. All ATS friendly.",
};

export const viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
