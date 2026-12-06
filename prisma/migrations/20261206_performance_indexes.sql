-- Mahall Human Resource Directory: Performance Indexes Migration
-- Run against Supabase PostgreSQL (Session Pooler / Direct SQL Editor)

-- 1. Enable pg_trgm for fast case-insensitive ILIKE '%...%' substring searches
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 2. Composite & filter B-tree indexes
CREATE INDEX IF NOT EXISTS "Family_headName_idx" ON "Family" ("headName");
CREATE INDEX IF NOT EXISTS "Family_wardOrArea_idx" ON "Family" ("wardOrArea");
CREATE INDEX IF NOT EXISTS "Family_isActive_familyCode_idx" ON "Family" ("isActive", "familyCode");

CREATE INDEX IF NOT EXISTS "JobCategory_isActive_idx" ON "JobCategory" ("isActive");
CREATE INDEX IF NOT EXISTS "Profession_isActive_idx" ON "Profession" ("isActive");
CREATE INDEX IF NOT EXISTS "EducationType_isActive_sortOrder_idx" ON "EducationType" ("isActive", "sortOrder");
CREATE INDEX IF NOT EXISTS "Course_isActive_educationTypeId_idx" ON "Course" ("isActive", "educationTypeId");
CREATE INDEX IF NOT EXISTS "SkillCategory_isActive_idx" ON "SkillCategory" ("isActive");
CREATE INDEX IF NOT EXISTS "Skill_isActive_isApproved_idx" ON "Skill" ("isActive", "isApproved");
CREATE INDEX IF NOT EXISTS "Language_isActive_idx" ON "Language" ("isActive");

CREATE INDEX IF NOT EXISTS "Member_maritalStatus_idx" ON "Member" ("maritalStatus");
CREATE INDEX IF NOT EXISTS "Member_spouseOfId_idx" ON "Member" ("spouseOfId");
CREATE INDEX IF NOT EXISTS "Member_status_occupationType_idx" ON "Member" ("status", "occupationType");
CREATE INDEX IF NOT EXISTS "Member_status_isOutsideKerala_idx" ON "Member" ("status", "isOutsideKerala");
CREATE INDEX IF NOT EXISTS "Member_status_updatedAt_fullName_idx" ON "Member" ("status", "updatedAt" DESC, "fullName" ASC);
CREATE INDEX IF NOT EXISTS "Member_familyId_status_idx" ON "Member" ("familyId", "status");

CREATE INDEX IF NOT EXISTS "ActivityLog_entityType_entityId_createdAt_idx" ON "ActivityLog" ("entityType", "entityId", "createdAt" DESC);

-- 3. Trigram GIN indexes for directory search across names, professions, locations, and education
CREATE INDEX IF NOT EXISTS "Member_fullName_trgm_idx" ON "Member" USING gin ("fullName" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "Member_primaryProfession_trgm_idx" ON "Member" USING gin ("primaryProfession" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "Member_primaryJobCategory_trgm_idx" ON "Member" USING gin ("primaryJobCategory" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "Member_primaryJobLocation_trgm_idx" ON "Member" USING gin ("primaryJobLocation" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "MemberEducation_courseName_trgm_idx" ON "MemberEducation" USING gin ("courseName" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "MemberEducation_specialisation_trgm_idx" ON "MemberEducation" USING gin ("specialisation" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "MemberEducation_institutionName_trgm_idx" ON "MemberEducation" USING gin ("institutionName" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "MemberOccupation_professionName_trgm_idx" ON "MemberOccupation" USING gin ("professionName" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "MemberOccupation_jobLocation_trgm_idx" ON "MemberOccupation" USING gin ("jobLocation" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "Family_familyName_trgm_idx" ON "Family" USING gin ("familyName" gin_trgm_ops);
