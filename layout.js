import "./globals.css";

export const metadata = {
  title: "Titan Marketplace | Business Exchange",
  description: "A B2B marketplace for used cooking oil collection and fresh cooking oil supply."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
