import { Empty } from "@/components/ui";
export default function Missing() {
  return (
    <Empty
      title="That find is no longer available."
      body="The listing may be a draft, removed, or from a suspended store. Explore something else."
    />
  );
}
