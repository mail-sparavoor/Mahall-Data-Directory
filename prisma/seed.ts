import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { detectOutsideKerala, normalizePhoneKey } from "../src/lib/utils";
import { INDIAN_EDUCATION_CATALOG } from "../src/data/indian-education";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Mahall Human Resource Directory...");

  // 1. Default Settings
  await prisma.directorySettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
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
    },
  });

  // 2. Admin User
  const adminPasswordHash = await bcrypt.hash("Admin@1234", 10);
  const admin = await prisma.adminUser.upsert({
    where: { email: "admin@mahall.org" },
    update: {},
    create: {
      name: "Mahall Secretary (Admin)",
      email: "admin@mahall.org",
      passwordHash: adminPasswordHash,
      isActive: true,
    },
  });

  // 3. Job Categories & Professions
  const jobCategoryData: Record<string, string[]> = {
    "Healthcare & Medicine": ["Doctor", "Nurse", "Pharmacist", "Lab Technician"],
    "Education & Academia": ["Teacher", "Professor / Lecturer", "Madrasa Usthad"],
    "Information Technology": [
      "Software Developer",
      "UI/UX Designer",
      "System Administrator",
      "Data Analyst",
    ],
    "Finance & Accounting": [
      "Accountant",
      "Chartered Accountant",
      "Banking Officer",
    ],
    "Engineering & Construction": [
      "Civil Engineer",
      "Electrical Engineer",
      "Mechanical Engineer",
      "Architect",
    ],
    "Creative & Media": ["Graphic Designer", "Photographer / Videographer"],
    "Business & Trade": ["Business Owner", "Sales Executive", "Store Manager"],
    "Skilled Trades": ["Electrician", "Plumber", "Driver", "Technician"],
  };

  const professionMap = new Map<string, { id: string; categoryId: string; categoryName: string }>();

  for (const [catName, professions] of Object.entries(jobCategoryData)) {
    const category = await prisma.jobCategory.upsert({
      where: { name: catName },
      update: {},
      create: { name: catName, isActive: true },
    });

    for (const profName of professions) {
      const prof = await prisma.profession.upsert({
        where: { name: profName },
        update: { jobCategoryId: category.id },
        create: {
          name: profName,
          jobCategoryId: category.id,
          isActive: true,
        },
      });
      professionMap.set(profName, {
        id: prof.id,
        categoryId: category.id,
        categoryName: catName,
      });
    }
  }

  // 4. Education Types & Courses (Comprehensive India Catalog)
  const edTypeMap = new Map<string, string>();
  const courseMap = new Map<string, string>();

  for (const item of INDIAN_EDUCATION_CATALOG) {
    const et = await prisma.educationType.upsert({
      where: { name: item.type },
      update: { sortOrder: item.sortOrder },
      create: { name: item.type, sortOrder: item.sortOrder, isActive: true },
    });
    edTypeMap.set(item.type, et.id);

    for (const courseName of item.courses) {
      const existingCourse = await prisma.course.findFirst({
        where: { name: courseName, educationTypeId: et.id },
      });
      const course =
        existingCourse ??
        (await prisma.course.create({
          data: { name: courseName, educationTypeId: et.id, isActive: true },
        }));
      courseMap.set(courseName, course.id);
    }
  }

  // 5. Skill Categories & Skills
  const skillData: Record<string, string[]> = {
    "Technology & Software": [
      "Software Development",
      "Web Development",
      "Mobile App Development",
      "Data Analysis",
      "IT Support",
    ],
    "Design & Media": [
      "Graphic Design",
      "UI/UX Design",
      "Video Editing",
      "Content Writing",
    ],
    "Finance & Management": [
      "Accounting",
      "Tally & GST",
      "Financial Auditing",
      "Project Management",
    ],
    "Healthcare & Medical": [
      "General Medicine",
      "Emergency Care",
      "Patient Counseling",
      "Pharmacy Operations",
    ],
    "Education & Community": [
      "Teaching & Mentoring",
      "Career Guidance",
      "Public Speaking",
      "Youth Counseling",
    ],
    "Trades & Operations": [
      "Electrical Maintenance",
      "Plumbing & HVAC",
      "Construction Supervision",
    ],
  };

  const skillMap = new Map<string, string>();

  for (const [catName, skills] of Object.entries(skillData)) {
    const cat = await prisma.skillCategory.upsert({
      where: { name: catName },
      update: {},
      create: { name: catName, isActive: true },
    });

    for (const skName of skills) {
      const existing = await prisma.skill.findFirst({
        where: { name: skName, skillCategoryId: cat.id },
      });
      const skill =
        existing ??
        (await prisma.skill.create({
          data: {
            name: skName,
            skillCategoryId: cat.id,
            isApproved: true,
            isActive: true,
          },
        }));
      skillMap.set(skName, skill.id);
    }
  }

  // 6. Languages
  const languageNames = [
    "Malayalam",
    "English",
    "Arabic",
    "Hindi",
    "Urdu",
    "Tamil",
    "Kannada",
  ];
  const languageMap = new Map<string, string>();
  for (const langName of languageNames) {
    const lang = await prisma.language.upsert({
      where: { name: langName },
      update: {},
      create: { name: langName, isActive: true },
    });
    languageMap.set(langName, lang.id);
  }

  // 7. Sample Families & Members
  const existingFamiliesCount = await prisma.family.count();
  if (existingFamiliesCount === 0) {
    const familyPasscodeHash = await bcrypt.hash("123456", 10);

    const sampleFamilies = [
      {
        familyCode: "MHL-1001",
        familyName: "Kunnath House",
        headName: "Abdul Kareem K",
        wardOrArea: "Ward 1 - Masjid Road",
        address: "Near Central Juma Masjid, Mahall",
        primaryPhone: "+91 98470 11223",
        members: [
          {
            fullName: "Abdul Kareem K",
            dob: "1968-05-14",
            gender: "MALE" as const,
            whatsapp: "+91 98470 11223",
            mobile: "+91 98470 11223",
            bloodGroup: "O+",
            occupationType: "WORKING" as const,
            status: "APPROVED" as const,
            occupations: [
              {
                profession: "Business Owner",
                organization: "Kunnath Traders",
                location: "Malappuram, Kerala",
                exp: 24,
              },
            ],
            educations: [
              {
                type: "Undergraduate",
                course: "B.Com",
                specialisation: "Commerce",
                institution: "Calicut University",
                status: "COMPLETED" as const,
                year: 1990,
              },
            ],
            skills: ["Project Management", "Accounting"],
            languages: ["Malayalam", "English", "Arabic"],
          },
          {
            fullName: "Dr. Fathima Sahla K",
            dob: "1995-09-22",
            gender: "FEMALE" as const,
            whatsapp: "+91 98470 11224",
            mobile: "+91 98470 11224",
            bloodGroup: "A+",
            occupationType: "WORKING" as const,
            status: "APPROVED" as const,
            occupations: [
              {
                profession: "Doctor",
                organization: "Aster MIMS Hospital",
                location: "Kozhikode, Kerala",
                exp: 4,
              },
            ],
            educations: [
              {
                type: "Undergraduate",
                course: "MBBS",
                specialisation: "General Medicine",
                institution: "Government Medical College, Kozhikode",
                status: "COMPLETED" as const,
                year: 2019,
              },
              {
                type: "Postgraduate",
                course: "MD / MS",
                specialisation: "Pediatrics",
                institution: "Government Medical College, Thrissur",
                status: "COMPLETED" as const,
                year: 2023,
              },
            ],
            skills: ["General Medicine", "Emergency Care", "Patient Counseling"],
            languages: ["Malayalam", "English", "Hindi"],
          },
          {
            fullName: "Salman Faris K",
            dob: "2002-02-11",
            gender: "MALE" as const,
            whatsapp: "+91 98470 11225",
            mobile: null,
            bloodGroup: "O+",
            occupationType: "STUDYING" as const,
            status: "APPROVED" as const,
            occupations: [],
            educations: [
              {
                type: "Undergraduate",
                course: "MBBS",
                specialisation: "Medicine",
                institution: "Jubilee Mission Medical College, Thrissur",
                status: "PURSUING" as const,
                year: null,
              },
            ],
            skills: ["Patient Counseling", "Public Speaking"],
            languages: ["Malayalam", "English"],
          },
        ],
      },
      {
        familyCode: "MHL-1002",
        familyName: "Puthanveettil",
        headName: "Muhammed Basheer P",
        wardOrArea: "Ward 2 - East Bazar",
        address: "East Bazar Junction, Mahall",
        primaryPhone: "+91 94471 22334",
        members: [
          {
            fullName: "Muhammed Basheer P",
            dob: "1972-11-03",
            gender: "MALE" as const,
            whatsapp: "+91 94471 22334",
            mobile: "+91 94471 22334",
            bloodGroup: "B+",
            occupationType: "WORKING" as const,
            status: "APPROVED" as const,
            occupations: [
              {
                profession: "Teacher",
                organization: "GVHSS Mahall",
                location: "Malappuram, Kerala",
                exp: 20,
              },
            ],
            educations: [
              {
                type: "Postgraduate",
                course: "M.Sc",
                specialisation: "Mathematics",
                institution: "Farook College",
                status: "COMPLETED" as const,
                year: 1996,
              },
              {
                type: "Undergraduate",
                course: "B.Ed",
                specialisation: "Mathematics Education",
                institution: "Calicut University",
                status: "COMPLETED" as const,
                year: 1998,
              },
            ],
            skills: ["Teaching & Mentoring", "Career Guidance"],
            languages: ["Malayalam", "English", "Arabic"],
          },
          {
            fullName: "Amina Nasreen P",
            dob: "1998-06-18",
            gender: "FEMALE" as const,
            whatsapp: "+91 94471 22335",
            mobile: null,
            bloodGroup: "B+",
            occupationType: "BOTH" as const,
            status: "APPROVED" as const,
            occupations: [
              {
                profession: "Graphic Designer",
                organization: "PixelCraft Studio (Remote)",
                location: "Kochi, Kerala",
                exp: 3,
              },
            ],
            educations: [
              {
                type: "Postgraduate",
                course: "MA",
                specialisation: "Visual Communication",
                institution: "Mahatma Gandhi University",
                status: "PURSUING" as const,
                year: null,
              },
            ],
            skills: ["Graphic Design", "UI/UX Design", "Video Editing"],
            languages: ["Malayalam", "English"],
          },
        ],
      },
      {
        familyCode: "MHL-1003",
        familyName: "Tharayil House",
        headName: "Hameed Ali T",
        wardOrArea: "Ward 3 - West Colony",
        address: "West Colony Road, Mahall",
        primaryPhone: "+91 98950 33445",
        members: [
          {
            fullName: "Rashid Hameed T",
            dob: "1994-03-27",
            gender: "MALE" as const,
            whatsapp: "+91 98950 33446",
            mobile: "+91 98950 33446",
            bloodGroup: "AB+",
            occupationType: "WORKING" as const,
            status: "APPROVED" as const,
            occupations: [
              {
                profession: "Software Developer",
                organization: "TechNova Systems",
                location: "Bengaluru, Karnataka",
                exp: 6,
              },
            ],
            educations: [
              {
                type: "Undergraduate",
                course: "B.Tech",
                specialisation: "Computer Science & Engineering",
                institution: "NIT Calicut",
                status: "COMPLETED" as const,
                year: 2016,
              },
            ],
            skills: [
              "Software Development",
              "Web Development",
              "Data Analysis",
            ],
            languages: ["Malayalam", "English", "Hindi"],
          },
          {
            fullName: "Nihal Hameed T",
            dob: "1997-12-09",
            gender: "MALE" as const,
            whatsapp: "+971 50 445 8899",
            mobile: "+971 50 445 8899",
            bloodGroup: "A+",
            occupationType: "WORKING" as const,
            status: "APPROVED" as const,
            occupations: [
              {
                profession: "Accountant",
                organization: "Al Noor Logistics LLC",
                location: "Dubai, UAE",
                exp: 5,
              },
            ],
            educations: [
              {
                type: "Undergraduate",
                course: "B.Com",
                specialisation: "Accounting & Finance",
                institution: "MES College",
                status: "COMPLETED" as const,
                year: 2018,
              },
              {
                type: "Professional Certification",
                course: "ACCA",
                specialisation: "International Accounting",
                institution: "ACCA Global",
                status: "COMPLETED" as const,
                year: 2021,
              },
            ],
            skills: ["Accounting", "Tally & GST", "Financial Auditing"],
            languages: ["Malayalam", "English", "Arabic", "Hindi"],
          },
        ],
      },
      {
        familyCode: "MHL-1004",
        familyName: "Valiyaparambil",
        headName: "Umar Farooq V",
        wardOrArea: "Ward 4 - South Gate",
        address: "South Gate Lane, Mahall",
        primaryPhone: "+91 97440 55667",
        members: [
          {
            fullName: "Umar Farooq V",
            dob: "1976-08-19",
            gender: "MALE" as const,
            whatsapp: "+966 55 789 1122",
            mobile: "+966 55 789 1122",
            bloodGroup: "O-",
            occupationType: "WORKING" as const,
            status: "APPROVED" as const,
            occupations: [
              {
                profession: "Civil Engineer",
                organization: "Riyadh Metro Projects",
                location: "Riyadh, Saudi Arabia",
                exp: 16,
              },
            ],
            educations: [
              {
                type: "Undergraduate",
                course: "B.Tech",
                specialisation: "Civil Engineering",
                institution: "TKM College of Engineering",
                status: "COMPLETED" as const,
                year: 1999,
              },
            ],
            skills: ["Construction Supervision", "Project Management"],
            languages: ["Malayalam", "English", "Arabic", "Urdu"],
          },
          {
            fullName: "Zainab Umar V",
            dob: "2004-01-25",
            gender: "FEMALE" as const,
            whatsapp: "+91 97440 55668",
            mobile: null,
            bloodGroup: "O+",
            occupationType: "STUDYING" as const,
            status: "PENDING" as const,
            occupations: [],
            educations: [
              {
                type: "Undergraduate",
                course: "B.Tech",
                specialisation: "Computer Science",
                institution: "CET Trivandrum",
                status: "PURSUING" as const,
                year: null,
              },
            ],
            skills: ["Web Development", "Graphic Design"],
            languages: ["Malayalam", "English"],
          },
          {
            fullName: "Ayisha Umar V",
            dob: "1982-04-12",
            gender: "FEMALE" as const,
            whatsapp: "+91 97440 55669",
            mobile: null,
            bloodGroup: "A+",
            occupationType: "NEITHER" as const,
            status: "DRAFT" as const,
            occupations: [],
            educations: [
              {
                type: "Higher Secondary",
                course: "Plus Two (Humanities)",
                specialisation: "General",
                institution: "GHSS Mahall",
                status: "COMPLETED" as const,
                year: 2000,
              },
            ],
            skills: ["Youth Counseling"],
            languages: ["Malayalam", "Arabic"],
          },
        ],
      },
      {
        familyCode: "MHL-1005",
        familyName: "Mannil House",
        headName: "Shihabudheen M",
        wardOrArea: "Ward 2 - East Bazar",
        address: "Near Madrasa Building, Mahall",
        primaryPhone: "+91 99460 77889",
        members: [
          {
            fullName: "Shihabudheen M",
            dob: "1981-07-30",
            gender: "MALE" as const,
            whatsapp: "+91 99460 77889",
            mobile: "+91 99460 77889",
            bloodGroup: "B-",
            occupationType: "WORKING" as const,
            status: "APPROVED" as const,
            occupations: [
              {
                profession: "Madrasa Usthad",
                organization: "Darul Huda Academy",
                location: "Malappuram, Kerala",
                exp: 15,
              },
            ],
            educations: [
              {
                type: "Islamic Studies",
                course: "Alim / Fazil",
                specialisation: "Islamic Jurisprudence",
                institution: "Darul Huda Islamic University",
                status: "COMPLETED" as const,
                year: 2006,
              },
            ],
            skills: ["Teaching & Mentoring", "Public Speaking", "Youth Counseling"],
            languages: ["Malayalam", "Arabic", "Urdu", "English"],
          },
          {
            fullName: "Irfan Shihab M",
            dob: "2000-10-10",
            gender: "MALE" as const,
            whatsapp: "+91 99460 77890",
            mobile: "+91 99460 77890",
            bloodGroup: "B+",
            occupationType: "WORKING" as const,
            status: "APPROVED" as const,
            occupations: [
              {
                profession: "Electrician",
                organization: "Independent Contractor",
                location: "Thrissur, Kerala",
                exp: 4,
              },
            ],
            educations: [
              {
                type: "Diploma / ITI",
                course: "ITI Electrical",
                specialisation: "Industrial Wiring",
                institution: "Govt ITI Malappuram",
                status: "COMPLETED" as const,
                year: 2019,
              },
            ],
            skills: ["Electrical Maintenance", "Plumbing & HVAC"],
            languages: ["Malayalam", "Hindi"],
          },
        ],
      },
    ];

    for (const famData of sampleFamilies) {
      const family = await prisma.family.create({
        data: {
          familyCode: famData.familyCode,
          familyName: famData.familyName,
          headName: famData.headName,
          wardOrArea: famData.wardOrArea,
          address: famData.address,
          primaryPhone: famData.primaryPhone,
          primaryPhoneNormalized: normalizePhoneKey(famData.primaryPhone) || null,
          passcodeHash: familyPasscodeHash,
          isActive: true,
          consentGiven: true,
          consentAt: new Date(),
        },
      });

      for (const m of famData.members) {
        const primaryOcc = m.occupations[0];
        const primaryProfMeta = primaryOcc
          ? professionMap.get(primaryOcc.profession)
          : undefined;
        const primaryLocation = primaryOcc?.location ?? null;

        await prisma.member.create({
          data: {
            familyId: family.id,
            fullName: m.fullName,
            dateOfBirth: m.dob ? new Date(m.dob) : null,
            gender: m.gender,
            whatsappNumber: m.whatsapp,
            mobileNumber: m.mobile,
            bloodGroup: m.bloodGroup,
            occupationType: m.occupationType,
            primaryProfession: primaryOcc?.profession ?? null,
            primaryJobCategory: primaryProfMeta?.categoryName ?? null,
            primaryOrganization: primaryOcc?.organization ?? null,
            primaryJobLocation: primaryLocation,
            isOutsideKerala: detectOutsideKerala(primaryLocation),
            totalExperienceYears: primaryOcc?.exp ?? null,
            status: m.status,
            consentGiven: m.status !== "DRAFT",
            consentAt: m.status !== "DRAFT" ? new Date() : null,
            submittedAt: m.status !== "DRAFT" ? new Date() : null,
            reviewedAt: m.status === "APPROVED" ? new Date() : null,
            occupations: {
              create: m.occupations.map((occ) => {
                const profMeta = professionMap.get(occ.profession);
                return {
                  professionId: profMeta?.id ?? null,
                  professionName: occ.profession,
                  jobCategoryId: profMeta?.categoryId ?? null,
                  jobCategoryName: profMeta?.categoryName ?? null,
                  organization: occ.organization,
                  jobLocation: occ.location,
                  experienceYears: occ.exp,
                  isCurrent: true,
                };
              }),
            },
            educations: {
              create: m.educations.map((ed) => ({
                educationTypeId: edTypeMap.get(ed.type) ?? null,
                educationTypeName: ed.type,
                courseId: courseMap.get(ed.course) ?? null,
                courseName: ed.course,
                specialisation: ed.specialisation,
                institutionName: ed.institution,
                qualificationStatus: ed.status,
                completionYear: ed.year,
              })),
            },
            skills: {
              create: m.skills
                .filter((s) => skillMap.has(s))
                .map((s) => ({
                  skillId: skillMap.get(s)!,
                  expertiseLevel: "Intermediate",
                })),
            },
            languages: {
              create: m.languages
                .filter((l) => languageMap.has(l))
                .map((l) => ({
                  languageId: languageMap.get(l)!,
                  proficiency: l === "Malayalam" ? "Native" : "Fluent",
                })),
            },
          },
        });
      }
    }

    // Add one pending skill suggestion to showcase Admin moderation
    await prisma.skillSuggestion.create({
      data: {
        name: "Solar Panel Installation",
        suggestedCategory: "Trades & Operations",
        status: "PENDING",
      },
    });

    await prisma.activityLog.create({
      data: {
        actorRole: "ADMIN",
        actorId: admin.id,
        actorLabel: admin.name,
        adminUserId: admin.id,
        action: "SEED_INITIAL_DATA",
        entityType: "SETTINGS",
        details: { message: "Initial Mahall HR Directory master data and sample families seeded." },
      },
    });
  }

  console.log("Seed completed successfully.");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
