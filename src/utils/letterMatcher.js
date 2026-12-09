/**
 * Normalizes text for case-insensitive comparison and duplicate detection.
 */
export function normalizeText(value) {
  return String(value ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

/**
 * Formats a JS Date or Firestore Timestamp into YYYY-MM-DD in IST (Asia/Kolkata).
 */
export function getISTDateString(dateInput) {
  if (!dateInput) return null;
  const dateObj =
    typeof dateInput.toDate === 'function' ? dateInput.toDate() : new Date(dateInput);
  if (Number.isNaN(dateObj.getTime())) return null;

  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(dateObj);
}

/**
 * Returns today's date string (YYYY-MM-DD) in IST (Asia/Kolkata).
 */
export function getTodayISTDateString() {
  return getISTDateString(new Date());
}

/**
 * Matches a request's entered fields (or manually typed lookup values) against all
 * blood_requests records in the Firestore database.
 */
export function findDatabaseMatches(target, allRequests = []) {
  const targetId = target?.id || null;
  const normPatient = normalizeText(target?.patientName);
  const normHospital = normalizeText(target?.hospitalName);
  const targetDate = String(target?.date || '').trim();

  const exactDuplicates = [];
  const samePatientOther = [];
  const sameHospitalSameDate = [];

  for (const item of allRequests) {
    if (!item || (targetId && item.id === targetId)) continue;

    const itemPatient = item.patientNameNormalized || normalizeText(item.patientName);
    const itemHospital = item.hospitalNameNormalized || normalizeText(item.hospitalName);
    const itemDate = String(item.date || '').trim();

    const patientMatches = Boolean(normPatient && itemPatient === normPatient);
    const hospitalMatches = Boolean(normHospital && itemHospital === normHospital);
    const dateMatches = Boolean(targetDate && itemDate === targetDate);

    if (patientMatches && hospitalMatches && dateMatches) {
      exactDuplicates.push(item);
    } else if (patientMatches) {
      samePatientOther.push(item);
    } else if (hospitalMatches && dateMatches) {
      sameHospitalSameDate.push(item);
    }
  }

  let status = 'Unique Entry (No Database Match)';
  if (exactDuplicates.length > 0) {
    status = 'Exact Duplicate Found in Database';
  } else if (samePatientOther.length > 0 || sameHospitalSameDate.length > 0) {
    status = 'Related Records Found in Database';
  }

  return {
    status,
    exactDuplicates,
    samePatientOther,
    sameHospitalSameDate,
  };
}

/**
 * Compares admin's manually typed values from the demand letter against the user's submitted form.
 */
export function compareManualEntryWithForm(manualValues, submittedRequest) {
  const patientMatched =
    normalizeText(manualValues?.patientName) ===
    (submittedRequest?.patientNameNormalized || normalizeText(submittedRequest?.patientName));
  const dateMatched =
    String(manualValues?.date || '').trim() === String(submittedRequest?.date || '').trim();
  const hospitalMatched =
    normalizeText(manualValues?.hospitalName) ===
    (submittedRequest?.hospitalNameNormalized || normalizeText(submittedRequest?.hospitalName));

  const matchedCount = [patientMatched, dateMatched, hospitalMatched].filter(Boolean).length;

  let overallStatus = 'Mismatch';
  if (matchedCount === 3) overallStatus = 'Matched';
  else if (matchedCount >= 1) overallStatus = 'Partial Match';

  return {
    overallStatus,
    fields: {
      patientName: patientMatched,
      date: dateMatched,
      hospitalName: hospitalMatched,
    },
  };
}
