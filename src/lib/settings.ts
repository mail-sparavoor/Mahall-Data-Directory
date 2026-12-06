import { unstable_cache } from "next/cache";
import { prisma } from "./prisma";

export interface DirectorySettingsData {
  mahallName: string;
  showMobileToAdminOnly: boolean;
  allowWhatsappContact: boolean;
  allowPhoneContact: boolean;
  includePendingInDirectory: boolean;
  requireMemberConsent: boolean;
  visibleFieldsJson: {
    showDob: boolean;
    showBloodGroup: boolean;
    showOrganization: boolean;
    showWhatsapp: boolean;
    showMobile: boolean;
  };
}

const DEFAULT_SETTINGS: DirectorySettingsData = {
  mahallName: "Mahall Human Resource Directory",
  showMobileToAdminOnly: true,
  allowWhatsappContact: true,
  allowPhoneContact: true,
  includePendingInDirectory: false,
  requireMemberConsent: true,
  visibleFieldsJson: {
    showDob: true,
    showBloodGroup: true,
    showOrganization: true,
    showWhatsapp: true,
    showMobile: true,
  },
};

export const getDirectorySettings = unstable_cache(
  async (): Promise<DirectorySettingsData> => {
    const row = await prisma.directorySettings.findUnique({
      where: { id: "default" },
      select: {
        mahallName: true,
        showMobileToAdminOnly: true,
        allowWhatsappContact: true,
        allowPhoneContact: true,
        includePendingInDirectory: true,
        requireMemberConsent: true,
        visibleFieldsJson: true,
      },
    });

    if (!row) return DEFAULT_SETTINGS;

    const raw = (row.visibleFieldsJson ?? {}) as Record<string, boolean>;
    return {
      mahallName: row.mahallName,
      showMobileToAdminOnly: row.showMobileToAdminOnly,
      allowWhatsappContact: row.allowWhatsappContact,
      allowPhoneContact: row.allowPhoneContact,
      includePendingInDirectory: row.includePendingInDirectory,
      requireMemberConsent: row.requireMemberConsent,
      visibleFieldsJson: {
        showDob: raw.showDob ?? true,
        showBloodGroup: raw.showBloodGroup ?? true,
        showOrganization: raw.showOrganization ?? true,
        showWhatsapp: raw.showWhatsapp ?? true,
        showMobile: raw.showMobile ?? true,
      },
    };
  },
  ["directory-settings"],
  { revalidate: 300, tags: ["directory-settings"] }
);
