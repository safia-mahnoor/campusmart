import { Empty } from "@/components/ui";
export default function NotFound() {
  return (
    <div id="not-found">
      <Empty
        title="This page isn’t on the noticeboard."
        body="It may have moved, been removed, or belong to a different account."
      />
    </div>
  );
}
