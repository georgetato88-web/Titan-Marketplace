import "./globals.css";

export const metadata = {
  title: "Oil-Link | Used and fresh cooking oil exchange",
  description: "Sell used cooking oil to competing buyers and source fresh oil from local suppliers.",
};
export const viewport = { themeColor: "#0f3d2e" };

export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
