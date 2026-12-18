import { z } from "zod";

export const BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
] as const;

export const EXPERTISE_LEVELS = [
  "Beginner",
  "Intermediate",
  "Expert",
] as const;

export const LANGUAGE_PROFICIENCIES = [
  "Basic",
  "Conversational",
  "Fluent",
  "Native",
] as const;

export const familyLoginSchema = z.object({
  mode: z.literal("FAMILY"),
  primaryPhone: z
    .string()
    .trim()
    .min(7, "Please enter a valid primary mobile number"),
});

export const adminLoginSchema = z.object({
  mode: z.literal("ADMIN"),
  email: z.string().trim().email("Valid email is required"),
  password: z.string().min(4, "Password is required"),
});

export const loginSchema = z.discriminatedUnion("mode", [
  familyLoginSchema,
  adminLoginSchema,
]);

export const createFamilySchema = z.object({
  familyCode: z
    .string()
    .trim()
    .min(3, "Family code must be at least 3 characters")
    .max(24)
    .optional(),
  familyName: z.string().trim().min(2, "Family name is required").max(120),
  headName: z.string().trim().min(2, "Family head name is required").max(120),
  wardOrArea: z.string().trim().max(120).optional().nullable(),
  address: z.string().trim().max(300).optional().nullable(),
  primaryPhone: z
    .string()
    .trim()
    .min(7, "Primary mobile number is required for family login and verification")
    .max(24),
  passcode: z.string().trim().min(4, "Passcode must be at least 4 characters").max(64),
  consentGiven: z.boolean().optional(),
});

export const publicFamilyRegistrationSchema = z.object({
  familyCode: z.string().trim().min(1, "Mahall House Number is required").max(24),
  familyName: z.string().trim().min(2, "Family Name is required").max(120),
  headName: z.string().trim().min(2, "Family Head Name is required").max(120),
  wardOrArea: z.string().trim().min(1, "Ward is required").max(120),
  primaryPhone: z.string().regex(/^\d{10}$/, "Enter a 10-digit mobile number using English digits."),
  website: z.string().max(120).optional(),
});

export const updateFamilySchema = z.object({
  familyName: z.string().trim().min(2).max(120).optional(),
  headName: z.string().trim().min(2).max(120).optional(),
  wardOrArea: z.string().trim().max(120).optional().nullable(),
  address: z.string().trim().max(300).optional().nullable(),
  primaryPhone: z.string().trim().max(24).optional().nullable(),
  isActive: z.boolean().optional(),
  newPasscode: z.string().trim().min(4).max(64).optional(),
  consentGiven: z.boolean().optional(),
});

export const memberEducationInputSchema = z.object({
  educationTypeId: z.string().optional().nullable(),
  educationTypeName: z.string().trim().min(1, "Education type is required"),
  courseId: z.string().optional().nullable(),
  courseName: z.string().trim().min(1, "Course name is required"),
  specialisation: z.string().trim().max(160).optional().nullable(),
  institutionName: z.string().trim().max(200).optional().nullable(),
  qualificationStatus: z.enum(["COMPLETED", "PURSUING", "DISCONTINUED"]),
  completionYear: z
    .union([z.number().int().min(1940).max(2040), z.null(), z.undefined()])
    .optional(),
});

export const memberOccupationInputSchema = z.object({
  professionId: z.string().optional().nullable(),
  professionName: z.string().trim().min(1, "Profession / job name is required"),
  jobCategoryId: z.string().optional().nullable(),
  jobCategoryName: z.string().trim().max(120).optional().nullable(),
  organization: z.string().trim().max(180).optional().nullable(),
  jobLocation: z.string().trim().max(160).optional().nullable(),
  experienceYears: z
    .union([z.number().min(0).max(80), z.null(), z.undefined()])
    .optional(),
  isCurrent: z.boolean().default(true),
});

export const memberSkillInputSchema = z.object({
  skillId: z.string().min(1),
  expertiseLevel: z.string().trim().max(40).optional().nullable(),
  yearsOfExperience: z
    .union([z.number().min(0).max(80), z.null(), z.undefined()])
    .optional(),
});

export const customSkillSuggestionInputSchema = z.object({
  name: z.string().trim().min(2).max(80),
  suggestedCategory: z.string().trim().max(80).optional().nullable(),
});

export const memberLanguageInputSchema = z.object({
  languageId: z.string().min(1),
  proficiency: z.string().trim().max(40).optional().nullable(),
});

const isEnglishOnly = (val?: string | null) =>
  !val || /^[\x20-\x7E\r\n\t]*$/.test(val);

const isTenDigitPhone = (val?: string | null) => {
  if (!val || !val.trim()) return true;
  return /^(\+\d{1,4}\s*)?\d{10}$/.test(val.trim());
};

export const memberUpsertSchema = z
  .object({
    familyId: z.string().optional(), // Only honored for ADMIN; FAMILY_HEAD uses session.familyId
    fullName: z
      .string()
      .trim()
      .min(2, "Full name is required")
      .max(140)
      .refine(isEnglishOnly, "Please enter in English only."),
    dateOfBirth: z.string().optional().nullable(),
    gender: z.enum(["MALE", "FEMALE", "OTHER"]),
    maritalStatus: z
      .enum(["SINGLE", "MARRIED", "WIDOWED", "DIVORCED"])
      .optional()
      .default("SINGLE"),
    spouseOfId: z.string().optional().nullable(),
    whatsappNumber: z
      .string()
      .trim()
      .max(24)
      .optional()
      .nullable()
      .refine(isTenDigitPhone, "WhatsApp number must be exactly 10 digits."),
    mobileNumber: z
      .string()
      .trim()
      .max(24)
      .optional()
      .nullable()
      .refine(isTenDigitPhone, "Mobile number must be exactly 10 digits."),
    bloodGroup: z.string().trim().max(10).optional().nullable(),
    occupationType: z.enum(["WORKING", "STUDYING", "BOTH", "NEITHER"], {
      error: "Please select an occupation",
    }),
    occupations: z.array(memberOccupationInputSchema).default([]),
    educations: z.array(memberEducationInputSchema).default([]),
    skills: z.array(memberSkillInputSchema).default([]),
    skillSuggestions: z.array(customSkillSuggestionInputSchema).default([]),
    languages: z.array(memberLanguageInputSchema).default([]),
    consentGiven: z.boolean().default(false),
    submissionAction: z
      .enum(["DRAFT", "SUBMIT", "APPROVE", "REJECT"])
      .default("SUBMIT"),
    rejectionReason: z.string().trim().max(400).optional().nullable(),
  })
  .superRefine((data, ctx) => {
    if (data.submissionAction !== "DRAFT" && !data.consentGiven) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["consentGiven"],
        message:
          "Member / family consent is required before submitting profile information.",
      });
    }
    if (
      (data.occupationType === "WORKING" || data.occupationType === "BOTH") &&
      data.submissionAction !== "DRAFT" &&
      data.occupations.length === 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["occupations"],
        message: "Please add at least one job / profession record.",
      });
    }
  });

export const directorySettingsSchema = z.object({
  mahallName: z.string().trim().min(2).max(160),
  showMobileToAdminOnly: z.boolean(),
  allowWhatsappContact: z.boolean(),
  allowPhoneContact: z.boolean(),
  includePendingInDirectory: z.boolean(),
  requireMemberConsent: z.boolean(),
  visibleFieldsJson: z
    .object({
      showDob: z.boolean().default(true),
      showBloodGroup: z.boolean().default(true),
      showOrganization: z.boolean().default(true),
      showWhatsapp: z.boolean().default(true),
      showMobile: z.boolean().default(true),
    })
    .optional(),
});
