export function ageFromDob(value, now = new Date()) {
  if (!value) return null;
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  let age = now.getUTCFullYear() - date.getUTCFullYear();
  if (
    now.getUTCMonth() < date.getUTCMonth() ||
    (now.getUTCMonth() === date.getUTCMonth() && now.getUTCDate() < date.getUTCDate())
  )
    age--;
  return age;
}
export function validateRecord(input) {
  const clean = {};
  for (const key of [
    'full_name',
    'dob',
    'phone',
    'community',
    'address',
    'emergency_name',
    'emergency_relationship',
    'emergency_phone',
    'status',
    'notes',
  ])
    clean[key] = String(input[key] || '').trim();
  if (
    !clean.full_name ||
    !clean.dob ||
    !clean.phone ||
    !clean.emergency_name ||
    !clean.emergency_phone
  )
    return {
      error: 'Name, date of birth, phone number and emergency contact name and phone are required.',
    };
  if (Object.values(clean).some((value) => value.length > 4000))
    return { error: 'A field is too long.' };
  const date = new Date(`${clean.dob}T00:00:00Z`);
  const age = ageFromDob(clean.dob);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(clean.dob) ||
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== clean.dob ||
    age < 0 ||
    age > 120
  )
    return { error: 'Enter a valid date of birth within the last 120 years.' };
  if (
    !['Active', 'Under review', 'Temporarily inactive', 'No longer receiving support'].includes(
      clean.status
    )
  )
    return { error: 'Please select a valid status.' };
  for (const key of ['occupation', 'denomination']) {
    if (input[key] != null && typeof input[key] !== 'string')
      return { error: 'Occupation and denomination must be text.' };
    clean[key] = (input[key] || '').trim();
    if (clean[key].length > 200)
      return { error: 'Occupation and denomination must be 200 characters or less.' };
  }
  clean.gender = String(input.gender || '');
  clean.emergency_priority = String(input.emergency_priority || 'None');
  if (!['Female', 'Male'].includes(clean.gender))
    return { error: 'Please select female or male for gender.' };
  if (!['None', 'Urgent', 'Critical'].includes(clean.emergency_priority))
    return { error: 'Select a valid emergency priority.' };
  const count = input.number_of_children;
  if (count === undefined || count === null || count === '') clean.number_of_children = null;
  else if (!/^\d+$/.test(String(count)) || Number(count) > 50)
    return { error: 'Enter a whole number of children between 0 and 50.' };
  else clean.number_of_children = Number(count);
  const names = input.children_names ?? [];
  if (
    !Array.isArray(names) ||
    names.length > 50 ||
    names.some((name) => typeof name !== 'string' || name.trim().length > 200)
  )
    return { error: 'Each child name must be text of no more than 200 characters.' };
  clean.children_names = names.map((name) => name.trim()).filter(Boolean);
  if (
    clean.children_names.length &&
    (clean.number_of_children === null || clean.children_names.length > clean.number_of_children)
  )
    return { error: 'Enter the number of children before adding their names.' };
  return { clean };
}
