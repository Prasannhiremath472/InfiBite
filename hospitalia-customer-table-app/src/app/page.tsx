import { redirect } from "next/navigation";

export default function HomePage() {
  redirect("/v/the-willow-cafe?table=14");
}
