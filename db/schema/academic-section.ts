import { sql } from "drizzle-orm";
import { pgTable, serial, varchar, boolean, timestamp, check, uniqueIndex } from "drizzle-orm/pg-core";

// Exactly the same whitespace set as normalizeAcademicLabel (including Unicode spaces).
const whitespace = sql.raw(String.raw`U&'[\0009-\000D\0020\0085\00A0\1680\2000-\200A\2028\2029\202F\205F\3000]+'`);

/** Grade 12 catalog only; research-group labels remain independent. */
export const academicSections = pgTable("academic_sections", {
    id: serial("id").primaryKey(),
    strand: varchar("strand", { length: 50 }).notNull(),
    section: varchar("section", { length: 50 }).notNull(),
    schoolYear: varchar("school_year", { length: 20 }).notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, t => [
    uniqueIndex("academic_sections_cohort_unique").on(t.schoolYear, sql`lower(${t.strand})`, sql`lower(${t.section})`),
    check("academic_sections_strand_check", sql`length(${t.strand}) > 0 and ${t.strand} = btrim(regexp_replace(${t.strand}, ${whitespace}, ' ', 'g'))`),
    check("academic_sections_section_check", sql`length(${t.section}) > 0 and ${t.section} = btrim(regexp_replace(${t.section}, ${whitespace}, ' ', 'g'))`),
    // CASE avoids casting malformed values even when PostgreSQL reorders predicates.
    check("academic_sections_year_check", sql`case when ${t.schoolYear} ~ '^[1-9][0-9]{3}-[1-9][0-9]{3}$'
        then right(${t.schoolYear}, 4)::integer = left(${t.schoolYear}, 4)::integer + 1 else false end`),
]);
