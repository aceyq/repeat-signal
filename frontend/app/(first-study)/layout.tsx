import type { ReactNode } from "react";
import { ArchiveNote } from "@/components/archive-note";

export default function FirstStudyLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <ArchiveNote />
      {children}
    </>
  );
}
