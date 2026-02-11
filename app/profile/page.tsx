import type { Metadata } from "next";
import ProfileClient from "./ProfileClient";

export const metadata: Metadata = {
  title: "Profile",
  description: "Manage your Block21 profile details.",
};

export default function ProfilePage() {
  return (
    <div className="min-h-screen bg-transparent">
      <main className="pt-32 pb-16 px-4">
        <div className="container mx-auto max-w-2xl">
          <ProfileClient />
        </div>
      </main>
    </div>
  );
}
