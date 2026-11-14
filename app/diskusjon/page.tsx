"use client";

import CommentThread from "@/components/CommentThread";
import { PageTitle } from "@/components/ui";

export default function DiskusjonPage() {
  return (
    <>
      <PageTitle eyebrow="Felles prat" title="Diskusjon" intro="Felles prat om turen. Diskusjon om et bestemt hus finner du på siden til huset." />
      <div className="card">
        <CommentThread houseId={null} placeholder="Hva tenker du om turen?" />
      </div>
    </>
  );
}
