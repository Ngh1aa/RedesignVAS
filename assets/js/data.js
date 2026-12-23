/* =====================================================================
   ALDERMERE: data shared by every page and flow (there is no server).
   Aldermere is fictional. Campuses, fees, articles and jobs are samples.
   Dates are worked out from the day of the visit, so the demo never expires.
   ===================================================================== */
(function () {
  const now = new Date();
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const inDays = (n) => iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() + n));
  /* The school year starts in August. */
  const startYear = now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1;
  const nextAugust = now.getMonth() >= 7 ? now.getFullYear() + 1 : now.getFullYear();
  const nextJanuary = now.getFullYear() + 1;
  const nextMarch31 = iso(now) <= `${now.getFullYear()}-03-10` ? `${now.getFullYear()}-03-31` : `${now.getFullYear() + 1}-03-31`;
  const photo = (id) => `https://images.unsplash.com/photo-${id}?w=1200&h=750&fit=crop&auto=format&q=75`;

  const campuses = [
    { id: "thao-dien", name: "Thảo Điền", district: "Thủ Đức City", districtKey: "thu-duc", address: "1 Bến Hồ Street, Thảo Điền, Thủ Đức City", phone: "028 0000 0101", levels: ["early-years", "primary", "lower", "upper"], programmes: ["heritage", "horizon", "global"], ages: "Ages 2–18", area: "4.2 ha", tagline: "The main campus, beside the river.", highlight: "The main campus, with a two-storey library, a 420-seat theatre and a playing field that runs down to the river.", facilities: ["Two-storey library", "420-seat theatre", "25 m pool", "Grass playing field", "Six laboratories"], tourDays: [1, 2, 3, 4, 5, 6], photo: "1562774053-701939374585", alt: "Brick and stone main building behind a wide lawn" },
    { id: "saigon-south", name: "Saigon South", district: "District 7", districtKey: "district-7", address: "20 Cầu Trăng Street, Tân Phú, District 7", phone: "028 0000 0102", levels: ["early-years", "primary", "lower", "upper"], programmes: ["heritage", "horizon", "global"], ages: "Ages 2–18", area: "3.1 ha", tagline: "Science and sport under one roof.", highlight: "The science wing, maker workshop and sports hall stand around a courtyard shaded by trees.", facilities: ["Science wing", "Maker workshop", "Sports hall", "Swimming pool", "Biology garden"], tourDays: [1, 2, 3, 4, 5, 6], photo: "1576495199011-eb94736d05d6", alt: "Modern glass building beside a path across a lawn" },
    { id: "garden", name: "The Garden", district: "Gò Vấp District", districtKey: "go-vap", address: "8 Hàng Sao Street, Ward 5, Gò Vấp District", phone: "028 0000 0103", levels: ["early-years", "primary"], programmes: ["heritage", "horizon", "global"], ages: "Ages 2–11", area: "1.4 ha", tagline: "Made for the first years of school.", highlight: "A low-rise campus for Early Years and Primary, where every classroom opens onto the garden.", facilities: ["Learning garden", "Children’s kitchen", "Music room", "Picture-book library"], tourDays: [1, 2, 3, 4, 5], photo: "1564981797816-1043664bf78d", alt: "Tall glass-walled library looking out onto trees" },
    { id: "ba-son", name: "Ba Son", district: "District 1", districtKey: "district-1", address: "12 Xưởng Cũ Street, Bến Nghé, District 1", phone: "028 0000 0104", levels: ["lower", "upper"], programmes: ["heritage", "horizon", "global"], ages: "Ages 11–18", area: "0.9 ha", tagline: "Secondary school in the middle of the city.", highlight: "Secondary classes in a converted brick building, close to museums, theatres and our university counselling office.", facilities: ["University counselling office", "Research room", "Debating chamber", "Recording studio"], tourDays: [2, 4, 6], photo: "1592280771190-3e2e4d571952", alt: "Long red-brick building with a glass entrance hall" },
  ];

  const programmes = [
    { id: "heritage", code: "Heritage", name: "Bilingual foundation", short: "Vietnamese curriculum, stronger English", english: 35, summary: "The full Vietnamese curriculum, with English taught to an academic level.", fit: "Families who want strong Vietnamese, the complete national curriculum and confident English.", outcome: "National high school diploma and an academic English certificate", levels: ["early-years", "primary", "lower", "upper"] },
    { id: "horizon", code: "Horizon", name: "International bilingual", short: "Two curricula, side by side", english: 55, summary: "Two curricula side by side, with Maths, Science and English taught to an international framework.", fit: "Families who want to keep universities in Vietnam and abroad both open.", outcome: "National high school diploma and an international secondary certificate", levels: ["early-years", "primary", "lower", "upper"] },
    { id: "global", code: "Global", name: "Fully international", short: "Taught in English, from Grade 1", english: 80, summary: "Subjects are taught in English to an international framework, with weekly Vietnamese and Vietnam Studies.", fit: "Families already planning for university abroad who want most lessons in English.", outcome: "An international baccalaureate or A Levels", levels: ["primary", "lower", "upper"] },
  ];

  const grades = [
    { id: "k1", label: "Early Years K1 (age 3)", band: "early-years", level: "early-years" },
    { id: "k2", label: "Early Years K2 (age 4)", band: "early-years", level: "early-years" },
    { id: "k3", label: "Early Years K3 (age 5)", band: "early-years", level: "early-years" },
    ...[1, 2, 3, 4, 5].map((n) => ({ id: `g${n}`, label: `Grade ${n}`, band: "1-5", level: "primary" })),
    ...[6, 7, 8].map((n) => ({ id: `g${n}`, label: `Grade ${n}`, band: "6-8", level: "lower" })),
    { id: "g9", label: "Grade 9", band: "9-12", level: "lower" },
    ...[10, 11, 12].map((n) => ({ id: `g${n}`, label: `Grade ${n}`, band: "9-12", level: "upper" })),
  ];

  const tuition = {
    schoolYear: `${startYear}–${startYear + 1}`,
    bands: [
      { id: "early-years", label: "Early Years", base: 320000000 },
      { id: "1-5", label: "Grades 1–5", base: 420000000 },
      { id: "6-8", label: "Grades 6–8", base: 520000000 },
      { id: "9-12", label: "Grades 9–12", base: 620000000 },
    ],
    programmeFactor: { heritage: 1, horizon: 1.16, global: 1.35 },
    campusOffset: { "thao-dien": 20000000, "saigon-south": 15000000, "garden": 0, "ba-son": 10000000 },
    plans: [
      { id: "one", label: "Once a year", installments: 1, factor: 0.97, note: "3% less when paid in one go" },
      { id: "two", label: "Twice a year", installments: 2, factor: 1, note: "One payment each semester" },
      { id: "four", label: "Four times a year", installments: 4, factor: 1.03, note: "3% more when paid quarterly" },
    ],
    applicationFee: 2000000,
    reservationFee: 20000000,
    siblingDiscount: { none: 0, one: 0.05, two: 0.1 },
    extras: [
      { id: "meal", label: "School meals", amount: 18000000 },
      { id: "bus", label: "School bus (average route)", amount: 22000000 },
    ],
  };

  const terms = [
    [`${nextJanuary}-01`, `Second semester, January ${nextJanuary}`],
    [`${nextAugust}-08`, `${nextAugust}–${nextAugust + 1} school year, August ${nextAugust}`],
    ["asap", "As soon as a place opens"],
  ];

  const tours = {
    slots: ["08:30", "10:00", "14:00", "15:30"],
    daysAhead: 14,
    capacityNote: "Up to four families per time.",
    takenPattern: [
      { campus: "thao-dien", weekday: 2, slot: "08:30" },
      { campus: "thao-dien", weekday: 4, slot: "10:00" },
      { campus: "saigon-south", weekday: 1, slot: "10:00" },
      { campus: "saigon-south", weekday: 3, slot: "14:00" },
      { campus: "saigon-south", weekday: 5, slot: "08:30" },
      { campus: "garden", weekday: 2, slot: "15:30" },
      { campus: "ba-son", weekday: 4, slot: "14:00" },
    ],
    fullyBookedOffset: 3,
  };

  const events = [
    { date: inDays(9), title: "Open day", place: "Thảo Điền campus", time: "09:00", href: "book-a-visit/?campus=thao-dien" },
    { date: inDays(16), title: "Choosing a pathway: evening talk", place: "Online", time: "19:30", href: "admissions/?intent=inquire#enquire" },
    { date: inDays(24), title: "Student seasonal concert", place: "Thảo Điền Theatre", time: "18:00", href: "school-life/#arts" },
    { date: inDays(33), title: "A morning in Early Years", place: "The Garden", time: "08:30", href: "book-a-visit/?campus=garden" },
  ];

  const news = {
    categories: ["Academics", "Events", "Community", "Families", "Sport"],
    articles: [
      { slug: "library-evenings", cat: "Community", date: inDays(-6), author: "Communications team", title: "Thảo Điền library now opens in the evening for families", excerpt: "Parents can read with their children in the library until 20:00, Monday to Thursday.", img: photo("1481627834876-b7833e8f5570"), body: ["The two-storey library at Thảo Điền now stays open until 20:00 from Monday to Thursday.", "A librarian is on duty each evening, and one quiet corner is kept for families with young children.", "Parents come in with their pick-up card. There is no need to book."] },
      { slug: "garden-robot", cat: "Academics", date: inDays(-14), author: "Science department", title: "A garden robot built by Grade 8 starts work", excerpt: "A semester project by three student teams is now running in the biology garden at Saigon South.", img: photo("1532094349884-543bc11b234d"), body: ["Three Grade 8 teams designed robots that measure soil moisture and water each bed only when it needs it.", "After two failed trials, the winning team chose a simpler design with fewer sensors that is easier to repair.", "The robot will run until the end of the semester, and its readings will be used in statistics lessons."] },
      { slug: "winter-concert", cat: "Events", date: inDays(-21), author: "Arts department", title: "Winter concert: 64 students, one programme they edited themselves", excerpt: "Students from Grades 9 to 12 chose the music, wrote the introductions and ran the stage.", img: photo("1507838153414-b4b713384a76"), body: ["Students edited this year’s concert themselves, from the running order to the lighting.", "The Primary choir opened the evening and the Secondary strings closed it.", "A recording will be shared with the families of everyone who took part."] },
      { slug: "autumn-swim-meet", cat: "Sport", date: inDays(-30), author: "Physical Education department", title: "The swim meet that scores improvement", excerpt: "Each swimmer is compared with their own time from last semester, as well as with the winner.", img: photo("1519315901367-f34ff9154487"), body: ["This year’s meet between campuses gave points for how much each swimmer’s time had improved.", "It gave students who have only just learned to swim a reason to enter.", "The department will score next semester’s running event the same way."] },
      { slug: "choosing-for-grade-1", cat: "Families", date: inDays(-38), author: "Admissions", title: "Choosing a pathway for Grade 1: five questions to start with", excerpt: "Questions from Admissions that help families tell Heritage, Horizon and Global apart.", img: photo("1503676260728-1c00da094a0b"), body: ["The first question is where your family hopes your child will go to university. Their English today matters less.", "The next is which language your child uses to tell a story, to joke and to say they are sad.", "Admissions suggests sitting in on a lesson in two pathways before you decide."] },
      { slug: "vietnam-studies-week", cat: "Academics", date: inDays(-47), author: "Vietnam Studies department", title: "Vietnam Studies week: a neighbourhood map drawn by students", excerpt: "Grade 5 interviewed neighbours and drew the history of the streets around the school.", img: photo("1521587760476-6c12a4b040da"), body: ["Each group took one street and met at least three people who had lived there for more than ten years.", "The finished map is four metres long and hangs in the library entrance.", "Vietnam Studies is a required subject in all three pathways."] },
      { slug: "graduation", cat: "Events", date: inDays(-160), author: "Communications team", title: "Graduation: the oldest students say goodbye to the youngest", excerpt: "By tradition, each Grade 12 student gives a book to a child in Grade 1.", img: photo("1541339907198-e08756dedf3f"), body: ["Each Grade 12 student picks a book that changed how they think, writes a dedication and gives it to a child in Grade 1.", "The child keeps the book until their own graduation.", "The tradition began with the school’s first graduating class."] },
      { slug: "no-bells", cat: "Academics", date: inDays(-175), author: "Academic office", title: "A semester without bells", excerpt: "Ba Son tried longer lessons with no bell between them. Here is what teachers wrote down.", img: photo("1580582932707-520aed937b7b"), body: ["Lessons of 80 minutes left time for discussion and for experiments.", "The hardest part was that year groups took their breaks at different times for the first two weeks.", "Grades 10 to 12 will keep the longer lessons, and the school is still reviewing them for Grades 6 to 9."] },
    ],
  };

  const scholarships = [
    { id: "scholar", name: "Aldermere Scholar award", short: "Aldermere Scholar", minGrade: 1, maxGrade: 11, minScore: 8.5, needs: "achievement", value: "Up to 50% of annual tuition", deadline: nextMarch31, summary: "For students with outstanding results and at least one academic, arts or sports achievement." },
    { id: "trailblazer", name: "Trailblazer award", short: "Trailblazer", minGrade: 6, maxGrade: 11, minScore: 7.0, needs: "community", value: "Up to 30% of annual tuition", deadline: nextMarch31, summary: "For students who have started or led a project that helped their community." },
  ];

  const jobs = [
    { id: "primary-teacher", title: "Primary Teacher, Horizon pathway", dept: "teaching", deptLabel: "Teaching", campus: "Saigon South", type: "Full-time", posted: inDays(-20), deadline: inDays(35), summary: "Teach Maths, Science and English to one class of up to 18 students in Grades 1–5.", duties: ["Plan lessons to an international framework", "Track progress and speak with parents regularly", "Work with the Vietnamese co-teacher in a bilingual class"], requirements: ["A degree in education or equivalent", "At least two years of teaching experience", "Academic-level English"] },
    { id: "maths-teacher", title: "Secondary Maths Teacher", dept: "teaching", deptLabel: "Teaching", campus: "Ba Son", type: "Full-time", posted: inDays(-26), deadline: inDays(28), summary: "Teach Maths in English to Grades 6–10, including the group preparing for A Levels.", duties: ["Teach and write assessments", "Coach the advanced Maths group", "Join subject meetings across campuses"], requirements: ["A degree in Maths or Maths education", "A Level experience is an advantage", "Good spoken English"] },
    { id: "early-years-teacher", title: "Bilingual Early Years Teacher", dept: "teaching", deptLabel: "Teaching", campus: "The Garden", type: "Full-time", posted: inDays(-12), deadline: inDays(42), summary: "Work with children aged 3–5 in a bilingual class where they learn through play.", duties: ["Run play-based activities", "Observe and record each child’s development", "Write the class diary for parents"], requirements: ["A diploma or degree in early childhood education", "Patience and warmth with young children", "Conversational English"] },
    { id: "lifeguard", title: "Pool Lifeguard", dept: "support", deptLabel: "Student support", campus: "Thảo Điền", type: "Part-time", posted: inDays(-18), deadline: inDays(21), summary: "Keep students safe during swimming lessons and water activities.", duties: ["Supervise the pool in shifts", "Check rescue equipment every day", "Work with the PE teachers"], requirements: ["A current lifeguard certificate", "Good physical health", "School experience is an advantage"] },
    { id: "school-nurse", title: "School Nurse", dept: "support", deptLabel: "Student support", campus: "The Garden", type: "Full-time", posted: inDays(-15), deadline: inDays(30), summary: "Look after students’ health, give first aid and support healthy habits.", duties: ["Give first aid and respond to incidents", "Keep student health records", "Teach health habits suited to each age"], requirements: ["A nursing degree or diploma", "A licence to practise", "At least one year of experience"] },
    { id: "admissions-intern", title: "Admissions Intern", dept: "office", deptLabel: "Office", campus: "Saigon South", type: "Internship", posted: inDays(-8), deadline: inDays(45), summary: "Welcome families, prepare application files and help run open days.", duties: ["Welcome families and show them around", "Keep application files up to date", "Help organise events"], requirements: ["A third- or fourth-year university student", "Good with people", "Comfortable with office software"] },
    { id: "content-specialist", title: "Content Specialist", dept: "office", deptLabel: "Office", campus: "Thảo Điền", type: "Full-time", posted: inDays(-22), deadline: inDays(24), summary: "Write about school life, events and admissions across the school’s channels.", duties: ["Write and edit articles and video scripts", "Plan the content calendar", "Collect stories from each campus"], requirements: ["At least two years of content experience", "Clear, careful writing", "Fluent Vietnamese and English"] },
  ];

  const records = { applications: [], tours: [], scholarshipApps: [], jobApps: [], alumni: null, contacts: [], inquiries: [], savedPath: null, tuitionCalc: null, wizards: {} };

  window.SCHOOL_SEED = Object.freeze({ version: 3, campuses, programmes, grades, tuition, terms, tours, events, news, scholarships, jobs, records });

  const labels = { levels: { "early-years": "Early Years", "primary": "Primary", lower: "Lower Secondary", upper: "Upper Secondary" } };
  window.SCHOOL_DATA = {
    programmes, campuses, labels,
    programmeById: (id) => programmes.find((item) => item.id === id),
    campusById: (id) => campuses.find((item) => item.id === id),
    matchingCampuses: (level, programme) => campuses.filter((c) => c.levels.includes(level) && c.programmes.includes(programme)),
  };
})();
