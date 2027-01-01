import { z } from 'zod';
import {
  CAMPUS_AREAS,
  CATEGORIES,
  DESCRIPTION_MAX_LENGTH,
  DESCRIPTION_MIN_LENGTH,
  PHOTO_MAX_SIZE_BYTES,
  TITLE_MAX_LENGTH,
  findBuilding,
} from '../constants/requestOptions.js';

/** Plain-language field names used in error messages and the error summary. */
export const REQUEST_FIELD_LABELS = {
  title: 'Title',
  description: 'Description',
  category: 'Category',
  campusArea: 'Campus area',
  building: 'Building',
  floor: 'Floor',
  room: 'Room or dorm number',
  photo: 'Photo',
};

/** Order in which fields appear on the form (used to order the summary). */
export const REQUEST_FIELD_ORDER = Object.keys(REQUEST_FIELD_LABELS);

const ALLOWED_PHOTO_TYPES = new Set(['image/jpeg', 'image/png']);
const ALLOWED_PHOTO_EXTENSIONS = ['.jpg', '.jpeg', '.png'];

function extractFileList(files) {
  if (!files) return [];
  if (Array.isArray(files)) return files;
  if (typeof FileList !== 'undefined' && files instanceof FileList) {
    return Array.from(files);
  }
  if (typeof files.length === 'number') {
    return Array.from(files);
  }
  return null;
}

function hasAllowedExtension(name = '') {
  const lower = String(name).trim().toLowerCase();
  return ALLOWED_PHOTO_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export const requestFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Title is required')
      .max(TITLE_MAX_LENGTH, `Title must be ${TITLE_MAX_LENGTH} characters or fewer`),
    description: z
      .string()
      .trim()
      .min(
        DESCRIPTION_MIN_LENGTH,
        `Description must be at least ${DESCRIPTION_MIN_LENGTH} characters`
      )
      .max(
        DESCRIPTION_MAX_LENGTH,
        `Description must be ${DESCRIPTION_MAX_LENGTH} characters or fewer`
      ),
    // Dropdown fields use refine() and not z.enum(): an invalid enum value
    // stops Zod from running the dormitory check below, so a missing Category
    // would hide a missing Floor or Room until the next submit.
    category: z
      .string()
      .refine((value) => CATEGORIES.includes(value), 'Category is required. Please select one.'),
    campusArea: z
      .string()
      .refine(
        (value) => CAMPUS_AREAS.includes(value),
        'Campus area is required. Please select one.'
      ),
    building: z
      .string()
      .refine((value) => Boolean(findBuilding(value)), 'Building is required. Please select one.'),
    floor: z.string().trim().max(10, 'Floor must be 10 characters or fewer'),
    room: z.string().trim().max(20, 'Room or dorm number must be 20 characters or fewer'),
    photo: z
      .any()
      .optional()
      .superRefine((files, ctx) => {
        const list = extractFileList(files);
        if (list === null) {
          ctx.addIssue({
            code: 'custom',
            message: 'Choose one JPEG or PNG image up to 5 MB.',
          });
          return;
        }

        if (list.length === 0) return;

        if (list.length > 1) {
          ctx.addIssue({
            code: 'custom',
            message: 'Only one photo may be attached.',
          });
          return;
        }

        const file = list[0];
        if (!file || typeof file.size !== 'number') {
          ctx.addIssue({
            code: 'custom',
            message: 'Photo must be a JPEG or PNG image.',
          });
          return;
        }

        if (file.size === 0) {
          ctx.addIssue({
            code: 'custom',
            message: 'Photo file cannot be empty.',
          });
          return;
        }

        const validMime = ALLOWED_PHOTO_TYPES.has(String(file.type || '').toLowerCase());
        const validExt = !file.name || hasAllowedExtension(file.name);
        if (!validMime || !validExt) {
          ctx.addIssue({
            code: 'custom',
            message: 'Photo must be a JPEG or PNG image.',
          });
          return;
        }

        if (file.size > PHOTO_MAX_SIZE_BYTES) {
          ctx.addIssue({
            code: 'custom',
            message: 'Photo must be 5 MB or smaller.',
          });
        }
      }),
  })
  .superRefine((data, ctx) => {
    const building = findBuilding(data.building);
    if (!building) return;

    if (building.campusArea !== data.campusArea) {
      ctx.addIssue({
        code: 'custom',
        path: ['building'],
        message: 'Building must be in the selected campus area',
      });
    }

    // FR8: floor and room are required only when the building is a dormitory.
    if (building.isDormitory) {
      if (!data.floor) {
        ctx.addIssue({
          code: 'custom',
          path: ['floor'],
          message: 'Floor is required for dormitories',
        });
      }
      if (!data.room) {
        ctx.addIssue({
          code: 'custom',
          path: ['room'],
          message: 'Room or dorm number is required for dormitories',
        });
      }
    }
  });
