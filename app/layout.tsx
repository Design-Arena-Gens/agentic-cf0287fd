export const metadata = {
  title: "Genius Kids Academy ? Promo Video",
  description: "Abacus & Vedic Maths ? Smart Minds Start Here!",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
