/**
 * BD Geo Utility
 * Provides typed access to Bangladesh geographic data:
 * - Divisions (8)
 * - Districts (64)
 * - Upazilas
 * - Dhaka City areas (Dhaka North / Dhaka South)
 *
 * Data sourced from public/bd-geo/*.json
 */

export interface Division {
  id: string;
  name: string;
  bn_name: string;
  lat?: string;
  long?: string;
}

export interface District {
  id: string;
  division_id: string;
  name: string;
  bn_name: string;
  lat?: string;
  long?: string;
}

export interface Upazila {
  id: string;
  district_id: string;
  name: string;
  bn_name: string;
}

export interface DhakaCityArea {
  division_id: string;
  district_id: string;
  city_corporation: string; // "Dhaka North" | "Dhaka South"
  name: string;
  bn_name: string;
}

// Static imports — Next.js will bundle these at build time
import divisionsData from "../../public/bd-geo/bd-divisions.json";
import districtsData from "../../public/bd-geo/bd-districts.json";
import upazilasData from "../../public/bd-geo/bd-upazilas.json";
import dhakaCityData from "../../public/bd-geo/dhaka-city.json";

export const BD_DIVISIONS: Division[] = (divisionsData as any).divisions || [];

export const BD_DISTRICTS: District[] = (districtsData as any).districts || [];

export const BD_UPAZILAS: Upazila[] = (upazilasData as any).upazilas || [];

export const DHAKA_CITY_AREAS: DhakaCityArea[] = (dhakaCityData as any).dhaka || [];

/** Get all districts belonging to a division */
export function getDistrictsByDivision(divisionId: string): District[] {
  return BD_DISTRICTS.filter((d) => d.division_id === divisionId);
}

/** Get all upazilas belonging to a district */
export function getUpazilasByDistrict(districtId: string): Upazila[] {
  return BD_UPAZILAS.filter((u) => u.district_id === districtId);
}

/** Get Dhaka City areas by city corporation (e.g. "Dhaka North" or "Dhaka South") */
export function getDhakaCityAreasByCorporation(corporation: string): DhakaCityArea[] {
  return DHAKA_CITY_AREAS.filter((a) => a.city_corporation === corporation);
}

/** Get all Dhaka City areas (both North and South) */
export function getAllDhakaCityAreas(): DhakaCityArea[] {
  return DHAKA_CITY_AREAS;
}

/**
 * Check if a district is "Dhaka" so we can show city areas instead of upazilas.
 * The Dhaka district has id "1" in the dataset.
 */
export function isDhakaDistrict(districtId: string): boolean {
  return districtId === "1";
}

/** Find a district by name (case-insensitive) */
export function findDistrictByName(name: string): District | undefined {
  return BD_DISTRICTS.find(
    (d) => d.name.toLowerCase() === name.toLowerCase(),
  );
}

/** Find a division by name (case-insensitive) */
export function findDivisionByName(name: string): Division | undefined {
  return BD_DIVISIONS.find(
    (d) => d.name.toLowerCase() === name.toLowerCase(),
  );
}
