import "./globals.css";

export const metadata = {
  title: "Group Meeting Dashboard",
  description: "Read-only dashboard for group meeting roster from Google Sheets."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh">
      <body>{children}</body>
    </html>
  );
}
