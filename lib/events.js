export function validateEvent(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input))
    return { error: 'Invalid event.' };
  const event = {
    title: String(input.title || '').trim(),
    event_date: String(input.event_date || '').trim(),
    location: String(input.location || '').trim(),
    details: String(input.details || '').trim(),
    published: input.published === true,
  };
  const date = new Date(`${event.event_date}T00:00:00Z`);
  if (
    !event.title ||
    event.title.length > 150 ||
    event.location.length > 200 ||
    event.details.length > 4000 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(event.event_date) ||
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== event.event_date
  )
    return { error: 'Enter a title and a valid date. Keep the title under 150 characters.' };
  return { event };
}
