import { StaffList, type ListParams } from "../StaffList";

export default async function StaffPeoplePage({ searchParams }: { searchParams: Promise<ListParams> }) {
  return <StaffList sp={await searchParams} />;
}
