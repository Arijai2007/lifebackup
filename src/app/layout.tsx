import type { Metadata } from "next";
import "./style.css";
import "@xyflow/react/dist/style.css";
import { Workspace } from "../components/workspace";
export const metadata: Metadata = { title:"LifeBackup | Back up the people who count on you", description:"Explore how life decisions change the financial safety net your family depends on." };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="en"><body><Workspace>{children}</Workspace></body></html>; }