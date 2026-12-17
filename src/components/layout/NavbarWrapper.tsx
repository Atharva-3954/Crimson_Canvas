import { Navbar } from "@/components/layout/Navbar";
import { getVerifiedUser } from "@/lib/auth";

/**
 * Server wrapper reading the verified user inside Suspense without blocking page content.
 */
export async function NavbarWrapper() {
  const user = await getVerifiedUser();
  return <Navbar initialUser={user} />;
}
