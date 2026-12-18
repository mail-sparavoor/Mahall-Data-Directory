import type { Metadata } from "next";
import { PublicFamilyRegistrationForm } from "@/components/public-family-registration-form";

export const metadata: Metadata = {
  title: "Family Registration | Mahall Human Resource Directory",
  description: "Register your family with the Mahall Human Resource Directory.",
};

export default function RegisterFamilyPage() {
  return <PublicFamilyRegistrationForm />;
}
