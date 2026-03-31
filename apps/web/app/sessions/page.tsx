import { SessionList } from "../../components/session-list";
import { getSessions } from "../../lib/api";

export const dynamic = "force-dynamic";

export default async function SessionsPage() {
  const { sessions } = await getSessions();

  return (
    <main>
      <SessionList sessions={sessions} />
    </main>
  );
}
