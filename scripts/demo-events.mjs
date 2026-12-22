// Fills the calendar with sample events so the events page and the home
// page's week can be seen with real-looking content, then takes them away.
//
//   node --env-file=.env.local scripts/demo-events.mjs          add them
//   node --env-file=.env.local scripts/demo-events.mjs --remove take them away
//
// Every sample event is owned by DEMO_OWNER, which no Clerk user can be, so
// --remove deletes exactly these and nothing a member posted. Dates are laid
// out around today, so running it again later still gives a full calendar.
// Uses the service-role key: meant for the dev database only.

import { createClient } from '@supabase/supabase-js';

const DEMO_OWNER = 'demo-seed';
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('Run with --env-file=.env.local: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are needed.');
  process.exit(1);
}
const supabase = createClient(url, key, { auth: { persistSession: false } });
console.log(`Database: ${new URL(url).host}`);

if (process.argv.includes('--remove')) {
  const { data, error } = await supabase.from('events').delete().eq('user_id', DEMO_OWNER).select('id');
  if (error) throw new Error(error.message);
  console.log(`Removed ${data.length} sample events.`);
  process.exit(0);
}

const { count } = await supabase.from('events').select('id', { count: 'exact', head: true }).eq('user_id', DEMO_OWNER);
if (count) {
  console.error(`${count} sample events are already there. Run with --remove first to replace them.`);
  process.exit(1);
}

// Today in Briar Chapel, then "day offset + local time" -> ISO timestamp.
const todayYMD = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
function at(dayOffset, time) {
  const [y, m, d] = todayYMD.split('-').map(Number);
  const day = new Date(Date.UTC(y, m - 1, d + dayOffset));
  const [hh, mm] = time.split(':').map(Number);
  // Briar Chapel's UTC offset on that day (EST -5, EDT -4).
  const probe = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), 12));
  const tzName = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', timeZoneName: 'shortOffset' })
    .formatToParts(probe)
    .find((p) => p.type === 'timeZoneName').value; // "GMT-5"
  const offset = Number(tzName.replace('GMT', '')) || 0;
  return new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), hh - offset, mm)).toISOString();
}

// [day offset, start, end (same-day time or [offset, time]), category, title, location, description, status?]
const SAMPLES = [
  [-12, '08:00', '12:00', 'yard_sale', 'Moving sale on Great Ridge', 'Great Ridge Parkway', 'Furniture, kids bikes, a treadmill and a garage full of tools. Everything must go.'],
  [-9, '18:30', '20:00', 'meetup', 'New neighbors welcome night', 'Briar Chapel Clubhouse', 'Just moved in? Come meet the folks on your street. Snacks provided.'],
  [-7, '09:00', '10:30', 'sports', 'Saturday pickleball round robin', 'Pickleball courts', 'All levels. Bring a paddle if you have one; spares on hand.'],
  [-5, '17:00', null, 'community', 'Tree lighting on the Great Lawn', 'Great Lawn', 'Hot cocoa, carols from the school choir and the big switch-on at dusk.'],
  [-3, '19:00', '21:00', 'group', 'Book club: winter pick', 'Clubhouse library', 'We are reading something cozy for the holidays. New members welcome.'],
  [-1, '07:30', '08:30', 'sports', 'Trail run, 5K loop', 'Trailhead at Boulder Point', 'Easy pace, no one left behind.'],
  [0, '10:00', '11:00', 'group', 'Dog walk around the lake', 'Lake loop trailhead', 'Leashed pups of every size. Meet by the bench.'],
  [0, '15:30', '17:00', 'meetup', 'Cookie swap', 'Pavilion by the pool', 'Bring a dozen, leave with a dozen of everyone else\'s.'],
  [0, '19:00', '20:30', 'community', 'Holiday lights stroll', 'Starts at the Clubhouse', 'A slow walk past the best-lit houses in the neighborhood.'],
  [1, '18:00', '19:00', 'sports', 'Youth basketball practice', 'Gym at the school', 'Ages 8 to 12. Parents please stay for pickup.'],
  [2, '12:00', '13:00', 'meetup', 'Lunch for remote workers', 'Café on the square', 'Work from home? Come have lunch with other people who do.'],
  [2, '18:00', '19:30', 'other', 'HOA open office hours', 'Amenity center office', 'Questions about the pool passes, landscaping or architectural review.', 'cancelled'],
  [3, '08:00', [5, '17:00'], 'community', 'Holiday food drive', 'Clubhouse lobby', 'Drop off canned goods and toiletries any time over these three days. Everything goes to the county pantry.'],
  [4, '09:00', '13:00', 'yard_sale', 'Neighborhood-wide yard sale', 'All over Briar Chapel', 'Over 30 houses taking part. A map of addresses goes up the night before.'],
  [4, '10:00', '11:30', 'group', 'Gardening club seed swap', 'Community garden', 'Trade seeds and plans for the spring beds.'],
  [4, '14:00', '15:00', 'sports', 'Golf scramble', 'Driving range', 'Teams of four, drawn at random.'],
  [4, '16:00', '17:00', 'meetup', 'Parents and toddlers playdate', 'Playground by the pond', 'Swings, snacks and other grown-ups to talk to.'],
  [4, '19:00', '22:00', 'community', 'Winter bonfire and s\'mores', 'Fire pit at the Great Lawn', 'We bring the fire and the marshmallows. You bring a chair.'],
  [7, '18:30', '20:00', 'group', 'Chess night', 'Clubhouse game room', 'Boards provided. Beginners very welcome.'],
  [9, '23:00', [10, '00:30'], 'community', 'New Year\'s Eve countdown on the lawn', 'Great Lawn', 'Sparkling cider, a countdown and the noise makers we hand out at the door.'],
  [11, '09:00', '10:00', 'sports', 'New Year\'s Day polar plunge', 'Community pool', 'Very cold. Very fun. Towels and coffee waiting.'],
  [13, '08:00', '11:00', 'yard_sale', 'Post-holiday decor sale', 'Cul-de-sac on Hollow Rock', 'Ornaments, wreaths, inflatables. Half price after ten.'],
  [16, '19:00', '20:30', 'meetup', 'Monthly trivia night', 'Café on the square', 'Teams of up to six. Winners pick next month\'s theme.'],
  [18, '10:00', '12:00', 'community', 'Trail clean-up morning', 'Boulder Point trailhead', 'Gloves and bags provided. Coffee afterwards.'],
  [20, '14:00', '16:00', 'other', 'Tax prep Q&A with a neighbor CPA', 'Clubhouse meeting room', 'Free, informal and not official advice.'],
  [23, '09:00', '10:30', 'sports', 'Saturday pickleball round robin', 'Pickleball courts', 'All levels. Bring a paddle if you have one; spares on hand.'],
  [27, '18:30', '20:00', 'group', 'Book club: January pick', 'Clubhouse library', 'Second meeting of the season.'],
];

// Group-category samples are attached to the existing groups in turn, so
// group cards and pages have a next event to show.
const { data: groups } = await supabase.from('groups').select('id').eq('status', 'active').order('created_at');
let nextGroup = 0;
const groupFor = (category) => (category === 'group' && groups?.length ? groups[nextGroup++ % groups.length].id : null);

const rows = SAMPLES.map(([day, start, end, category, title, location, description, status]) => ({
  user_id: DEMO_OWNER,
  group_id: groupFor(category),
  title,
  description,
  category,
  location,
  address: null,
  event_date: at(day, start),
  end_date: end === null ? null : Array.isArray(end) ? at(end[0], end[1]) : at(day, end),
  status: status ?? 'upcoming',
  max_attendees: null,
  image_url: null,
}));

const { error } = await supabase.from('events').insert(rows);
if (error) throw new Error(error.message);
console.log(`Added ${rows.length} sample events around ${todayYMD}. Remove them with --remove.`);
