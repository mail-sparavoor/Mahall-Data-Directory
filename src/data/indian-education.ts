import jamiathulHindInstitutions from "./jamiathul-hind-institutions.json";

export const INDIAN_EDUCATION_CATALOG: Array<{
  type: string;
  sortOrder: number;
  courses: string[];
}> = [
  {
    type: "SSLC or below",
    sortOrder: 1,
    courses: [
      "LKG",
      "UKG",
      "Class 1",
      "Class 2",
      "Class 3",
      "Class 4",
      "Class 5",
      "Class 6",
      "Class 7",
      "Class 8",
      "Class 9",
      "SSLC / Class 10",
      "CBSE Class 10",
      "ICSE Class 10",
      "THSLC",
      "NIOS Secondary (10th)",
    ],
  },
  {
    type: "Higher Secondary",
    sortOrder: 2,
    courses: [
      "Plus One",
      "Plus Two",
      "VHSE (Vocational Higher Secondary)",
      "CBSE Class 11",
      "CBSE Class 12",
      "ISC Class 11 / 12",
      "NIOS Senior Secondary",
    ],
  },
  {
    type: "Diploma / ITI",
    sortOrder: 3,
    courses: [
      "Diploma in Engineering (Polytechnic)",
      "ITI Certificate",
      "Diploma in Nursing (GNM)",
      "ANM (Auxiliary Nurse Midwifery)",
      "D.Pharm (Diploma in Pharmacy)",
      "D.El.Ed / TTC",
      "Diploma in Medical Lab Technology (DMLT)",
      "Diploma in Computer Applications (DCA)",
      "PGDCA",
      "Diploma in Hotel Management",
      "Diploma in Graphic Design & Multimedia",
      "Diploma in Accounting & Tally",
    ],
  },
  {
    type: "Undergraduate",
    sortOrder: 4,
    courses: [
      "B.Tech",
      "B.E",
      "B.Arch",
      "MBBS",
      "BDS",
      "BAMS",
      "BHMS",
      "BUMS",
      "B.Pharm",
      "B.Sc Nursing",
      "BPT (Physiotherapy)",
      "B.Sc Allied Health / MLT",
      "B.Com",
      "BBA",
      "BBM",
      "BCA",
      "B.Sc",
      "BA",
      "BSW (Social Work)",
      "B.Ed",
      "LLB (3-Year)",
      "BA LLB / BBA LLB (5-Year)",
      "BVSc & AH (Veterinary)",
      "BHM (Hotel Management)",
      "B.Des (Design)",
      "B.Voc",
    ],
  },
  {
    type: "Postgraduate",
    sortOrder: 5,
    courses: [
      "M.Tech",
      "M.E",
      "M.Arch",
      "MD / MS",
      "MDS",
      "DM / MCh",
      "M.Pharm",
      "M.Sc Nursing",
      "MPT",
      "MPH (Public Health)",
      "MBA",
      "PGDM",
      "M.Com",
      "MCA",
      "M.Sc",
      "MA",
      "MSW (Social Work)",
      "M.Ed",
      "LLM",
      "M.Des",
    ],
  },
  {
    type: "Doctorate / PhD",
    sortOrder: 6,
    courses: [
      "Ph.D (Engineering & Technology)",
      "Ph.D (Medicine & Health Sciences)",
      "Ph.D (Science)",
      "Ph.D (Commerce & Management)",
      "Ph.D (Humanities & Social Sciences)",
      "Ph.D (Islamic Studies)",
      "Post-Doctoral Fellowship",
    ],
  },
  {
    type: "Professional Certification",
    sortOrder: 7,
    courses: [
      "Chartered Accountancy (CA)",
      "Company Secretary (CS)",
      "Cost & Management Accountant (CMA)",
      "ACCA",
      "CFA",
      "CPA",
      "PMP / Project Management",
      "Cloud / AWS / Azure Certification",
      "Digital Marketing Certification",
    ],
  },
  {
    type: "Islamic Studies",
    sortOrder: 8,
    courses: [
      "Mukhthasar",
      "Muthawwal",
      "Integrated Islamic Studies",
      "Da'wa Course",
      "Hifz-ul-Quran",
      "Alim / Fazil",
      "Hudawi",
      "Wafy / Wafiyya",
      "Afzal-ul-Ulama",
      "Dars Studies",
      "Qira'at / Tajweed",
      "Sanad / Hadith Studies",
      "Fiqh / Sharia Studies",
      "BA / MA Islamic Studies",
    ],
  },
];

// Institution Pools (Kerala school lists loaded lazily on demand)
let SCHOOL_INSTITUTIONS: string[] = [];
let HIGHER_SECONDARY_SCHOOLS: string[] = [];
let keralaSchoolsLoadPromise: Promise<{
  allSchools: string[];
  higherSecondarySchools: string[];
}> | null = null;

export async function loadKeralaSchools(): Promise<{
  allSchools: string[];
  higherSecondarySchools: string[];
}> {
  if (SCHOOL_INSTITUTIONS.length > 0 && HIGHER_SECONDARY_SCHOOLS.length > 0) {
    return {
      allSchools: SCHOOL_INSTITUTIONS,
      higherSecondarySchools: HIGHER_SECONDARY_SCHOOLS,
    };
  }
  if (!keralaSchoolsLoadPromise) {
    keralaSchoolsLoadPromise = import("./kerala-schools.json").then((mod) => {
      const data = mod.default ?? mod;
      SCHOOL_INSTITUTIONS = data.allSchools;
      HIGHER_SECONDARY_SCHOOLS = data.higherSecondarySchools;
      return {
        allSchools: SCHOOL_INSTITUTIONS,
        higherSecondarySchools: HIGHER_SECONDARY_SCHOOLS,
      };
    });
  }
  return keralaSchoolsLoadPromise;
}

const HIGHER_SECONDARY_STREAMS = [
  "Science (Biology / Maths)",
  "Science (Computer Science)",
  "Commerce",
  "Humanities",
  "Vocational (VHSE)",
];

const POLYTECHNIC_ITI_INSTITUTIONS = [
  "Department of Technical Education, Kerala (Polytechnic)",
  "Government Polytechnic College",
  "Government ITI (NCVT / SCVT)",
  "Private / Aided Polytechnic College",
  "Keltron / C-DIT Center",
  "NIELIT (DOEACC)",
  "SCERT Kerala (D.El.Ed / TTC)",
  "Kerala University of Health Sciences (KUHS)",
];

const ENGINEERING_INSTITUTIONS = [
  "APJ Abdul Kalam Technological University (KTU)",
  "Cochin University of Science and Technology (CUSAT)",
  "NIT Calicut",
  "IIT Palakkad",
  "IIT Madras",
  "IIT Bombay",
  "IIT Delhi",
  "IIT Kanpur",
  "IIT Kharagpur",
  "IIT Roorkee",
  "IIT Hyderabad",
  "IIT Guwahati",
  "IISc Bengaluru",
  "IIST Thiruvananthapuram",
  "NIT Surathkal",
  "NIT Tiruchirappalli",
  "NIT Warangal",
  "BITS Pilani",
  "VIT Vellore",
  "Manipal Institute of Technology (MAHE)",
  "College of Engineering Trivandrum (CET)",
  "TKM College of Engineering, Kollam",
  "Government Engineering College, Thrissur",
  "Model Engineering College (MEC), Thrikkakara",
  "Mar Athanasius College of Engineering, Kothamangalam",
  "NSS College of Engineering, Palakkad",
  "Government Engineering College, Kozhikode",
  "MEA Engineering College, Perinthalmanna",
  "MES College of Engineering, Kuttippuram",
  "Anna University, Chennai",
  "University of Calicut",
];

const MEDICAL_INSTITUTIONS = [
  "Kerala University of Health Sciences (KUHS)",
  "AIIMS New Delhi",
  "Government Medical College, Kozhikode",
  "Government Medical College, Thiruvananthapuram",
  "Government Medical College, Thrissur",
  "Government Medical College, Kottayam",
  "Government Medical College, Ernakulam",
  "Government Medical College, Manjeri",
  "Government Medical College, Kannur (Pariyaram)",
  "Government Medical College, Alappuzha",
  "Amrita Institute of Medical Sciences, Kochi",
  "Jubilee Mission Medical College, Thrissur",
  "MES Medical College, Perinthalmanna",
  "KMCT Medical College, Kozhikode",
  "Azeezia Institute of Medical Sciences, Kollam",
  "Pushpagiri Institute of Medical Sciences, Thiruvalla",
  "Yenepoya University, Mangaluru",
  "Kasturba Medical College (KMC), Manipal / Mangaluru",
  "Christian Medical College (CMC), Vellore",
  "St. John's Medical College, Bengaluru",
  "Jamia Hamdard, New Delhi",
  "Kerala Veterinary & Animal Sciences University (KVASU)",
];

const GENERAL_UNIVERSITIES_AND_COLLEGES = [
  "University of Calicut",
  "University of Kerala",
  "Mahatma Gandhi University (MGU), Kottayam",
  "Kannur University",
  "Cochin University of Science and Technology (CUSAT)",
  "Central University of Kerala, Kasaragod",
  "Sree Sankaracharya University of Sanskrit",
  "Thunchath Ezhuthachan Malayalam University",
  "Farook College, Kozhikode",
  "MES Mampad College",
  "MES Ponnani College",
  "MES Kalladi College, Mannarkkad",
  "PSMO College, Tirurangadi",
  "EMEA College of Arts and Science, Kondotty",
  "Sir Syed College, Taliparamba",
  "St. Joseph's College, Devagiri, Kozhikode",
  "Maharaja's College, Ernakulam",
  "Sacred Heart College, Thevara",
  "St. Teresa's College, Ernakulam",
  "University College, Thiruvananthapuram",
  "Victoria College, Palakkad",
  "Brennan College, Thalassery",
  "University of Delhi (DU)",
  "Jawaharlal Nehru University (JNU), New Delhi",
  "Jamia Millia Islamia, New Delhi",
  "Aligarh Muslim University (AMU)",
  "Banaras Hindu University (BHU)",
  "University of Hyderabad",
  "IISER Thiruvananthapuram",
  "University of Mumbai",
  "Savitribai Phule Pune University",
  "University of Madras",
  "Loyola College, Chennai",
  "Christ University, Bengaluru",
  "Osmania University, Hyderabad",
  "IGNOU (Indira Gandhi National Open University)",
  "Sreenarayanaguru Open University, Kerala",
];

const MANAGEMENT_INSTITUTIONS = [
  "IIM Kozhikode",
  "IIM Ahmedabad",
  "IIM Bangalore",
  "IIM Calcutta",
  "Cochin University of Science and Technology (CUSAT)",
  "University of Calicut",
  "University of Kerala",
  "Mahatma Gandhi University (MGU), Kottayam",
  "Kannur University",
  "NIT Calicut (School of Management)",
  "Rajagiri Business School, Kochi",
  "SCMS Cochin School of Business",
  "Farook Institute of Management Studies (FIMS)",
  "Christ University, Bengaluru",
  "Symbiosis International University, Pune",
  "Xavier Institute of Management (XIM / XLRI)",
  "Jamia Millia Islamia, New Delhi",
  "Aligarh Muslim University (AMU)",
  "IGNOU (Indira Gandhi National Open University)",
];

const PROFESSIONAL_BODIES = [
  "ICAI (Institute of Chartered Accountants of India)",
  "ICSI (Institute of Company Secretaries of India)",
  "ICMAI (Institute of Cost Accountants of India)",
  "ACCA Global",
  "CFA Institute",
  "AICPA",
  "PMI (Project Management Institute)",
  "AWS / Microsoft / Google Cloud Academy",
];

const ISLAMIC_INSTITUTIONS = Array.from(
  new Set([
    ...jamiathulHindInstitutions,
    "Darul Huda Islamic University, Chemmad",
    "Markazu Saqafathi Sunniyya, Karanthur",
    "Jamia Nooriyya Arabiyya, Pattikkad",
    "Coordination of Islamic Colleges (Wafy / Wafiyya)",
    "Madeenathunnoor / Jamia Markaz",
    "Sullamussalam Arabic College, Areacode",
    "Rouzathul Uloom Arabic College, Farook",
    "Anvarul Islam Arabic College, Kuniyil",
    "University of Calicut (Arabic / Islamic Studies)",
    "Aligarh Muslim University (AMU)",
    "Jamia Millia Islamia, New Delhi",
    "Local Mahall Madrasa / Dars",
  ])
);

// Specialisation Pools
const ENGINEERING_SPECIALISATIONS = [
  "Computer Science & Engineering",
  "Information Technology",
  "Artificial Intelligence & Data Science",
  "Cyber Security",
  "Electronics & Communication Engineering",
  "Electrical & Electronics Engineering",
  "Mechanical Engineering",
  "Civil Engineering",
  "Chemical Engineering",
  "Biomedical Engineering",
  "Automobile Engineering",
  "Aerospace Engineering",
  "Robotics & Automation",
];

const ITI_TRADES = [
  "Electrician",
  "Fitter",
  "Mechanic Motor Vehicle",
  "Plumber",
  "Welder",
  "Refrigeration & Air Conditioning (HVAC)",
  "Electronics Mechanic",
  "Draughtsman Civil",
  "COPA (Computer Operator & Programming Assistant)",
  "Surveyor",
];

const MEDICAL_PG_SPECIALISATIONS = [
  "General Medicine",
  "Pediatrics",
  "General Surgery",
  "Orthopedics",
  "Obstetrics & Gynecology",
  "Cardiology",
  "Neurology",
  "Dermatology",
  "Ophthalmology",
  "ENT",
  "Psychiatry",
  "Radiology",
  "Anesthesiology",
  "Pathology",
  "Community Medicine",
  "Emergency Medicine",
];

const DENTAL_PG_SPECIALISATIONS = [
  "Orthodontics",
  "Oral & Maxillofacial Surgery",
  "Prosthodontics",
  "Periodontics",
  "Endodontics & Conservative Dentistry",
  "Pedodontics",
];

const NURSING_PG_SPECIALISATIONS = [
  "Medical-Surgical Nursing",
  "Obstetrics & Gynecological Nursing",
  "Pediatric Nursing",
  "Psychiatric Nursing",
  "Community Health Nursing",
];

const PHARMACY_PG_SPECIALISATIONS = [
  "Pharmaceutics",
  "Pharmacology",
  "Pharmaceutical Chemistry",
  "Clinical Pharmacy / Pharmacy Practice",
];

const COMMERCE_SPECIALISATIONS = [
  "Accounting & Finance",
  "Taxation & Auditing",
  "Co-operation",
  "Computer Applications",
  "Banking & Insurance",
  "International Business",
];

const MANAGEMENT_SPECIALISATIONS = [
  "Finance",
  "Human Resource Management",
  "Marketing Management",
  "Operations & Supply Chain",
  "Business Analytics",
  "Healthcare & Hospital Management",
  "International Business",
  "Information Systems / IT",
];

const SCIENCE_SPECIALISATIONS = [
  "Mathematics",
  "Physics",
  "Chemistry",
  "Computer Science",
  "Data Science & Statistics",
  "Biotechnology",
  "Microbiology",
  "Biochemistry",
  "Botany",
  "Zoology",
  "Psychology",
  "Food Technology & Nutrition",
  "Environmental Science",
  "Electronics",
];

const ARTS_SPECIALISATIONS = [
  "English Language & Literature",
  "Malayalam",
  "Arabic",
  "Urdu",
  "Hindi",
  "Economics",
  "History",
  "Political Science",
  "Sociology",
  "Islamic History",
  "Journalism & Mass Communication",
  "Psychology",
];

const EDUCATION_DEGREE_SPECIALISATIONS = [
  "Mathematics",
  "Physical Science",
  "Natural Science",
  "Social Science",
  "English",
  "Malayalam",
  "Arabic",
  "Commerce",
];

const LAW_SPECIALISATIONS = [
  "Corporate & Business Law",
  "Constitutional & Administrative Law",
  "Criminal Law",
  "Intellectual Property Law",
  "International Law",
  "Taxation Law",
];

const DESIGN_SPECIALISATIONS = [
  "Graphic Design & Visual Communication",
  "UI/UX & Product Design",
  "Fashion Design",
  "Interior Design",
  "Animation & Multimedia",
];

const ISLAMIC_SPECIALISATIONS = [
  "Islamic Jurisprudence (Fiqh)",
  "Quran & Tafsir",
  "Hadith Studies",
  "Arabic Language & Literature",
  "Islamic Theology (Aqeedah)",
  "Islamic History & Civilization",
];

export interface CourseEducationMeta {
  needsSpecialisation: boolean;
  specialisations: string[];
  institutions: string[];
}

const NO_SPECIALISATION_COURSES = new Set([
  // SSLC or below (LKG to SSLC)
  "LKG",
  "UKG",
  "Class 1",
  "Class 2",
  "Class 3",
  "Class 4",
  "Class 5",
  "Class 6",
  "Class 7",
  "Class 8",
  "Class 9",
  "SSLC / Class 10",
  "SSLC / Class 10 (Kerala State)",
  "SSLC / 10th",
  "CBSE Class 10",
  "ICSE Class 10",
  "NIOS Secondary (10th)",
  "THSLC",
  // Diplomas / Certs where course name itself is specific
  "Diploma in Nursing (GNM)",
  "ANM (Auxiliary Nurse Midwifery)",
  "D.Pharm (Diploma in Pharmacy)",
  "D.El.Ed / TTC",
  "Diploma in Medical Lab Technology (DMLT)",
  "Diploma in Computer Applications (DCA)",
  "PGDCA",
  "Diploma in Hotel Management",
  "Diploma in Graphic Design & Multimedia",
  "Diploma in Accounting & Tally",
  // General UG professional courses without branch split
  "MBBS",
  "BDS",
  "BAMS",
  "BHMS",
  "BUMS",
  "B.Pharm",
  "B.Sc Nursing",
  "BPT (Physiotherapy)",
  "B.Arch",
  "BCA",
  "MCA",
  "BVSc & AH (Veterinary)",
  "BHM (Hotel Management)",
  "BSW (Social Work)",
  "LLB (3-Year)",
  "BA LLB / BBA LLB (5-Year)",
  // Professional certifications
  "Chartered Accountancy (CA)",
  "Company Secretary (CS)",
  "Cost & Management Accountant (CMA)",
  "ACCA",
  "CFA",
  "CPA",
  "PMP / Project Management",
  "Cloud / AWS / Azure Certification",
  "Digital Marketing Certification",
  // Islamic self-contained levels
  "Hifz-ul-Quran",
  "Dars Studies",
  "Qira'at / Tajweed",
  "Wafy / Wafiyya",
  "Afzal-ul-Ulama",
]);

export function getEducationMetaForCourse(
  courseName: string,
  educationTypeName?: string
): CourseEducationMeta {
  const c = (courseName || "").trim();
  const et = (educationTypeName || "").trim();

  // Check if course doesn't need specialisation
  const hideSpec =
    NO_SPECIALISATION_COURSES.has(c) ||
    (!c && et === "SSLC or below");

  // SSLC or below (LKG to SSLC)
  if (
    et === "SSLC or below" ||
    c === "LKG" ||
    c === "UKG" ||
    c.startsWith("Class ") && !c.includes("11") && !c.includes("12") ||
    c.includes("SSLC") ||
    c.includes("Class 10") ||
    c.includes("THSLC") ||
    c.includes("NIOS Secondary")
  ) {
    return {
      needsSpecialisation: false,
      specialisations: [],
      institutions: SCHOOL_INSTITUTIONS,
    };
  }

  // Higher Secondary (Plus One, Plus Two, VHSE, CBSE 11/12, ISC 11/12)
  if (
    et === "Higher Secondary" ||
    c.includes("Plus One") ||
    c.includes("Plus Two") ||
    c.includes("Class 11") ||
    c.includes("Class 12") ||
    c.includes("VHSE") ||
    c.includes("Senior Secondary")
  ) {
    return {
      needsSpecialisation: true,
      specialisations: HIGHER_SECONDARY_STREAMS,
      institutions: HIGHER_SECONDARY_SCHOOLS,
    };
  }

  // Islamic Studies
  if (
    et === "Islamic Studies" ||
    c.includes("Hifz") ||
    c.includes("Alim") ||
    c.includes("Hudawi") ||
    c.includes("Wafy") ||
    c.includes("Afzal") ||
    c.includes("Dars") ||
    c.includes("Qira") ||
    c.includes("Islamic") ||
    c.includes("Mukhthasar") ||
    c.includes("Muthawwal") ||
    c.includes("Da'wa") ||
    c.includes("Sanad") ||
    c.includes("Fiqh")
  ) {
    return {
      needsSpecialisation: !hideSpec,
      specialisations: hideSpec ? [] : ISLAMIC_SPECIALISATIONS,
      institutions: ISLAMIC_INSTITUTIONS,
    };
  }

  // Professional Certifications
  if (
    et === "Professional Certification" ||
    c.includes("CA)") ||
    c.includes("ACCA") ||
    c.includes("CMA") ||
    c.includes("Company Secretary") ||
    c.includes("CFA") ||
    c.includes("CPA") ||
    c.includes("PMP") ||
    c.includes("AWS") ||
    c.includes("Digital Marketing")
  ) {
    return {
      needsSpecialisation: false,
      specialisations: [],
      institutions: PROFESSIONAL_BODIES,
    };
  }

  // ITI & Polytechnic
  if (c === "ITI Certificate" || c === "ITI Electrical") {
    return {
      needsSpecialisation: true,
      specialisations: ITI_TRADES,
      institutions: POLYTECHNIC_ITI_INSTITUTIONS,
    };
  }

  if (
    c === "Diploma in Engineering (Polytechnic)" ||
    c === "Diploma in Engineering"
  ) {
    return {
      needsSpecialisation: true,
      specialisations: ENGINEERING_SPECIALISATIONS,
      institutions: POLYTECHNIC_ITI_INSTITUTIONS,
    };
  }

  if (
    c.includes("Diploma") ||
    c.includes("ANM") ||
    c.includes("D.Pharm") ||
    c.includes("D.El.Ed") ||
    c === "PGDCA"
  ) {
    const inst =
      c.includes("Nursing") ||
      c.includes("ANM") ||
      c.includes("D.Pharm") ||
      c.includes("DMLT")
        ? MEDICAL_INSTITUTIONS
        : POLYTECHNIC_ITI_INSTITUTIONS;
    return {
      needsSpecialisation: false,
      specialisations: [],
      institutions: inst,
    };
  }

  // Engineering & Architecture
  if (
    c === "B.Tech" ||
    c === "B.E" ||
    c === "M.Tech" ||
    c === "M.E" ||
    c === "Ph.D (Engineering & Technology)"
  ) {
    return {
      needsSpecialisation: true,
      specialisations: ENGINEERING_SPECIALISATIONS,
      institutions: ENGINEERING_INSTITUTIONS,
    };
  }

  if (c === "B.Arch" || c === "M.Arch") {
    return {
      needsSpecialisation: c === "M.Arch",
      specialisations:
        c === "M.Arch"
          ? ["Urban Design", "Landscape Architecture", "Sustainable Architecture"]
          : [],
      institutions: ENGINEERING_INSTITUTIONS,
    };
  }

  // Medical, Dental, Nursing, Pharmacy, Allied Health
  if (c === "MD / MS" || c === "DM / MCh" || c === "Ph.D (Medicine & Health Sciences)") {
    return {
      needsSpecialisation: true,
      specialisations: MEDICAL_PG_SPECIALISATIONS,
      institutions: MEDICAL_INSTITUTIONS,
    };
  }

  if (c === "MDS") {
    return {
      needsSpecialisation: true,
      specialisations: DENTAL_PG_SPECIALISATIONS,
      institutions: MEDICAL_INSTITUTIONS,
    };
  }

  if (c === "M.Sc Nursing") {
    return {
      needsSpecialisation: true,
      specialisations: NURSING_PG_SPECIALISATIONS,
      institutions: MEDICAL_INSTITUTIONS,
    };
  }

  if (c === "M.Pharm") {
    return {
      needsSpecialisation: true,
      specialisations: PHARMACY_PG_SPECIALISATIONS,
      institutions: MEDICAL_INSTITUTIONS,
    };
  }

  if (
    c === "MBBS" ||
    c === "BDS" ||
    c === "BAMS" ||
    c === "BHMS" ||
    c === "BUMS" ||
    c === "B.Pharm" ||
    c === "B.Sc Nursing" ||
    c === "BPT (Physiotherapy)" ||
    c === "BVSc & AH (Veterinary)"
  ) {
    return {
      needsSpecialisation: false,
      specialisations: [],
      institutions: MEDICAL_INSTITUTIONS,
    };
  }

  if (c === "B.Sc Allied Health / MLT" || c === "MPT" || c === "MPH (Public Health)") {
    return {
      needsSpecialisation: true,
      specialisations: [
        "Medical Laboratory Technology",
        "Radiology & Imaging",
        "Optometry",
        "Cardiovascular Technology",
        "Dialysis Technology",
        "Epidemiology & Public Health",
      ],
      institutions: MEDICAL_INSTITUTIONS,
    };
  }

  // Management & Commerce
  if (c === "MBA" || c === "PGDM" || c === "BBA" || c === "BBM") {
    return {
      needsSpecialisation: true,
      specialisations: MANAGEMENT_SPECIALISATIONS,
      institutions:
        c === "MBA" || c === "PGDM"
          ? MANAGEMENT_INSTITUTIONS
          : GENERAL_UNIVERSITIES_AND_COLLEGES,
    };
  }

  if (
    c === "B.Com" ||
    c === "M.Com" ||
    c === "Ph.D (Commerce & Management)"
  ) {
    return {
      needsSpecialisation: true,
      specialisations: COMMERCE_SPECIALISATIONS,
      institutions: GENERAL_UNIVERSITIES_AND_COLLEGES,
    };
  }

  // Science
  if (c === "B.Sc" || c === "M.Sc" || c === "Ph.D (Science)") {
    return {
      needsSpecialisation: true,
      specialisations: SCIENCE_SPECIALISATIONS,
      institutions: GENERAL_UNIVERSITIES_AND_COLLEGES,
    };
  }

  // Arts & Humanities
  if (c === "BA" || c === "MA" || c === "Ph.D (Humanities & Social Sciences)") {
    return {
      needsSpecialisation: true,
      specialisations: ARTS_SPECIALISATIONS,
      institutions: GENERAL_UNIVERSITIES_AND_COLLEGES,
    };
  }

  // Education (B.Ed / M.Ed)
  if (c === "B.Ed" || c === "M.Ed") {
    return {
      needsSpecialisation: true,
      specialisations: EDUCATION_DEGREE_SPECIALISATIONS,
      institutions: GENERAL_UNIVERSITIES_AND_COLLEGES,
    };
  }

  // Law
  if (c === "LLM") {
    return {
      needsSpecialisation: true,
      specialisations: LAW_SPECIALISATIONS,
      institutions: GENERAL_UNIVERSITIES_AND_COLLEGES,
    };
  }

  // Design
  if (c === "B.Des (Design)" || c === "M.Des") {
    return {
      needsSpecialisation: true,
      specialisations: DESIGN_SPECIALISATIONS,
      institutions: ENGINEERING_INSTITUTIONS,
    };
  }

  // Social Work
  if (c === "MSW (Social Work)") {
    return {
      needsSpecialisation: true,
      specialisations: [
        "Medical & Psychiatric Social Work",
        "Community Development",
        "Family & Child Welfare",
        "Human Resource Management",
      ],
      institutions: GENERAL_UNIVERSITIES_AND_COLLEGES,
    };
  }

  // Fallback for any other course
  return {
    needsSpecialisation: !hideSpec,
    specialisations: hideSpec
      ? []
      : Array.from(
          new Set([
            ...SCIENCE_SPECIALISATIONS,
            ...COMMERCE_SPECIALISATIONS,
            ...ARTS_SPECIALISATIONS,
            ...ENGINEERING_SPECIALISATIONS,
          ])
        ),
    institutions: Array.from(
      new Set([
        ...GENERAL_UNIVERSITIES_AND_COLLEGES,
        ...ENGINEERING_INSTITUTIONS,
        ...MEDICAL_INSTITUTIONS,
        ...SCHOOL_INSTITUTIONS,
      ])
    ),
  };
}
