"use client";
import { Badge } from "../components/SettingsCard";
import { SettingsSection } from "../components/SettingsSection";
import { ContactInformationCard } from "./ContactInformationCard";
import { PersonalInformationForm } from "./PersonalInformationForm";
import { ProfessionalProfileCard } from "./ProfessionalProfileCard";
import { ProfilePhotoCard } from "./ProfilePhotoCard";
export function AccountProfile() {
  return (
    <SettingsSection title="Account & Profile" desc="Manage your personal information and account identity across Aptiverse."
      badge={<Badge tone="cyan">● Active Account</Badge>}>
      <ProfilePhotoCard />
      <PersonalInformationForm />
      <ContactInformationCard />
      <ProfessionalProfileCard />
    </SettingsSection>
  );
}
