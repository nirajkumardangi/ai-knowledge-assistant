import "./globals.css";

export const metadata = {
  title: "AI Knowledge Assistant",
  description: "Enterprise internal knowledge assistant powered by local RAG.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
