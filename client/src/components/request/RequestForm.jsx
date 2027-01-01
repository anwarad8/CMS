import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '../ui/Button';
import { FormError } from '../ui/FormError';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Textarea } from '../ui/Textarea';
import { PhotoUploadField } from './PhotoUploadField';
import { applyServerFormErrors } from '../../api/errorUtils';
import {
  CAMPUS_AREAS,
  CATEGORIES,
  DESCRIPTION_MAX_LENGTH,
  EMPTY_REQUEST_VALUES,
  FLOORS,
  TITLE_MAX_LENGTH,
  getBuildingsForArea,
  isDormitoryBuilding,
} from '../../constants/requestOptions';
import {
  REQUEST_FIELD_LABELS,
  REQUEST_FIELD_ORDER,
  requestFormSchema,
} from '../../validation/requestSchemas';

/** "Title, Category and Building" style list for the error summary. */
function joinFieldNames(fields) {
  const names = fields.map((field) => REQUEST_FIELD_LABELS[field]);
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

const REQUEST_SERVER_FIELD_ALIASES = {
  'location.campusArea': 'campusArea',
  'location.building': 'building',
  'location.floor': 'floor',
  'location.room': 'room',
};

/**
 * New request form (SRS Figure 3.9, FR7, FR8, FR9, FR10, NFR-2.5).
 * Valid data is submitted by the parent through `onValidSubmit(values)`.
 */
export function RequestForm({
  initialValues = EMPTY_REQUEST_VALUES,
  onValidSubmit,
  onCancel,
  submitLabel = 'Submit request',
  cancelLabel = 'Cancel',
  ariaLabel = 'New maintenance request',
  photoHelperText,
}) {
  const [summaryMessage, setSummaryMessage] = useState('');

  const {
    register,
    control,
    handleSubmit,
    setError,
    setFocus,
    setValue,
    trigger,
    formState: { errors, isSubmitting, isSubmitted },
  } = useForm({
    resolver: zodResolver(requestFormSchema),
    mode: 'onTouched',
    // Focus is set by onInvalid below, in the same order as the form fields.
    shouldFocusError: false,
    defaultValues: initialValues,
  });

  const campusArea = useWatch({ control, name: 'campusArea' });
  const building = useWatch({ control, name: 'building' });
  const description = useWatch({ control, name: 'description' }) ?? '';
  const photo = useWatch({ control, name: 'photo' });

  const isDormitory = isDormitoryBuilding(building);
  const buildingOptions = getBuildingsForArea(campusArea).map((item) => item.name);

  // Changing the campus area clears the building, because buildings belong to one area.
  const campusAreaField = register('campusArea', {
    onChange: () => setValue('building', '', { shouldValidate: isSubmitted }),
  });

  // Floor and room become required or optional when the building type changes.
  const buildingField = register('building', {
    onChange: () => {
      if (isSubmitted) trigger(['floor', 'room']);
    },
  });

  function handlePhotoChange(files) {
    setValue('photo', files, { shouldValidate: true, shouldTouch: true, shouldDirty: true });
  }

  async function onValid(values) {
    setSummaryMessage('');
    try {
      await onValidSubmit(values);
    } catch (error) {
      const message = applyServerFormErrors(
        error,
        setError,
        REQUEST_FIELD_ORDER,
        setFocus,
        REQUEST_SERVER_FIELD_ALIASES
      );
      setSummaryMessage(
        message || 'The server rejected some fields. Please review the highlighted fields.'
      );
    }
  }

  function onInvalid(fieldErrors) {
    const invalidFields = REQUEST_FIELD_ORDER.filter((field) => fieldErrors[field]);
    setSummaryMessage(
      `Your request was not submitted. Please correct: ${joinFieldNames(invalidFields)}.`
    );
    if (invalidFields.length > 0) setFocus(invalidFields[0]);
  }

  return (
    <form
      method="post"
      noValidate
      aria-label={ariaLabel}
      onSubmit={handleSubmit(onValid, onInvalid)}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8"
    >
      {summaryMessage && (
        <div className="mb-6">
          <FormError message={summaryMessage} />
        </div>
      )}

      <div className="grid gap-x-8 gap-y-5 md:grid-cols-2">
        {/* Left column: what is wrong */}
        <div className="space-y-5">
          <Input
            label={`Title (max ${TITLE_MAX_LENGTH} characters)`}
            type="text"
            required
            error={errors.title?.message}
            {...register('title')}
          />

          <Textarea
            label={`Description (max ${DESCRIPTION_MAX_LENGTH} characters)`}
            rows={6}
            required
            characterCount={description.length}
            maxCharacters={DESCRIPTION_MAX_LENGTH}
            error={errors.description?.message}
            {...register('description')}
          />

          <PhotoUploadField
            name="photo"
            label="Photo"
            helperText={photoHelperText}
            error={errors.photo?.message}
            value={photo}
            disabled={isSubmitting}
            onChangeFiles={handlePhotoChange}
            onBlur={() => trigger('photo')}
          />

          <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
            <Select
              label="Category"
              options={CATEGORIES}
              placeholder="Select a category"
              required
              error={errors.category?.message}
              {...register('category')}
            />
            <Select
              label="Campus area"
              options={CAMPUS_AREAS}
              placeholder="Select a campus area"
              required
              error={errors.campusArea?.message}
              {...campusAreaField}
            />
          </div>
        </div>

        {/* Right column: where it is */}
        <div className="space-y-5">
          <Select
            label="Building (name or block)"
            options={buildingOptions}
            placeholder={campusArea ? 'Select a building' : 'Select a campus area first'}
            disabled={!campusArea}
            required
            error={errors.building?.message}
            {...buildingField}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
            <Select
              label="Floor"
              options={FLOORS}
              placeholder="Select floor"
              required={isDormitory}
              optionalLabel={!isDormitory}
              error={errors.floor?.message}
              {...register('floor')}
            />
            <Input
              label="Room / dorm number"
              type="text"
              required={isDormitory}
              optionalLabel={!isDormitory}
              error={errors.room?.message}
              {...register('room')}
            />
          </div>

          <p className="text-sm text-slate-700">
            <span className="text-red-600" aria-hidden="true">
              *
            </span>{' '}
            Required. Floor and room are required for dormitories.
          </p>

          <div className="flex flex-col-reverse gap-3 pt-2 lg:flex-row">
            <Button
              type="button"
              variant="secondary"
              disabled={isSubmitting}
              onClick={onCancel}
              className="lg:flex-1"
            >
              {cancelLabel}
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={isSubmitting}
              loadingText="Submitting..."
              className="lg:flex-1"
            >
              {submitLabel}
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}
