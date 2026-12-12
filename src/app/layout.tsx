import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata={title:"CommonGround — Find your people",description:"Make thoughtful, international friendships around shared interests."};
export default function RootLayout({children}:{children:React.ReactNode}) {
 return <html lang="en"><body>{children}</body></html>;
}