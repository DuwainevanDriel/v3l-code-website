import Link from "next/link";
import { siteConfig } from "@/lib/site";

export default function LandingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <header className="site-container flex items-center py-4">
        <Link
          href="/"
          className="font-display inline-flex min-h-11 items-center text-xl font-bold"
        >
          {siteConfig.name}
        </Link>
      </header>
      <main id="main">{children}</main>
    </>
  );
}
