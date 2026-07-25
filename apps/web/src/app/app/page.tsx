import { permanentRedirect } from "next/navigation";

export default function AppPage() {
  permanentRedirect("/dashboard");
}
