import './globals.css';
export const metadata = {
  title: 'Ekow Prince Ministries | Hope in action',
  description: 'Supporting widows, restoring hope, and strengthening communities in Ghana.',
};
export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
