import "./globals.css";

export const metadata = {
  title: "Study Buddy",
  description: "Plan better. Focus deeper. Feel calmer."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
