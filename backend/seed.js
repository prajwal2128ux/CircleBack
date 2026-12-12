require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Connection = require('./models/Connection');
const Memory = require('./models/Memory');
const Community = require('./models/Community');
const CommunityPost = require('./models/CommunityPost');
const Message = require('./models/Message');
const Opportunity = require('./models/Opportunity');
const Reunion = require('./models/Reunion');
const Trip = require('./models/Trip');
const Volunteer = require('./models/Volunteer');
const Notification = require('./models/Notification');

const seed = async () => {
  await connectDB();

  await Promise.all([
    User.deleteMany({}),
    Connection.deleteMany({}),
    Memory.deleteMany({}),
    Community.deleteMany({}),
    CommunityPost.deleteMany({}),
    Message.deleteMany({}),
    Opportunity.deleteMany({}),
    Reunion.deleteMany({}),
    Trip.deleteMany({}),
    Volunteer.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  const users = await User.create([
    {
      name: 'Aarav Mehta',
      email: 'aarav@circleback.com',
      password: 'password123',
      role: 'user',
      institution: 'National Institute of Technology',
      institutionType: 'College',
      batchYear: '2018',
      department: 'Computer Science',
      company: 'Stripe',
      jobTitle: 'Senior Software Engineer',
      location: 'San Francisco, USA',
      headline: 'Senior Software Engineer at Stripe | NIT Class of 2018',
      bio: 'Building distributed payment systems. Always excited to reconnect with NIT 2018 batchmates and mentor students.',
      skills: ['React', 'Node.js', 'Distributed Systems', 'MongoDB'],
      education: [
        {
          school: 'National Institute of Technology',
          degree: 'B.Tech',
          field: 'Computer Science',
          startYear: '2014',
          endYear: '2018',
        },
        {
          school: 'St. Xavier High School',
          degree: 'High School',
          field: 'Science',
          startYear: '2012',
          endYear: '2014',
        },
      ],
      experience: [
        {
          company: 'Stripe',
          title: 'Senior Software Engineer',
          location: 'San Francisco, USA',
          period: '2021 - Present',
          description: 'Core checkout and ledger infrastructure.',
        },
      ],
    },
    {
      name: 'Priya Nair',
      email: 'priya@circleback.com',
      password: 'password123',
      role: 'community_admin',
      institution: 'National Institute of Technology',
      institutionType: 'College',
      batchYear: '2018',
      department: 'Computer Science',
      company: 'Atlassian',
      jobTitle: 'Product Manager',
      location: 'Bengaluru, India',
      headline: 'Product Manager at Atlassian | NIT Alumni Chapter Lead',
      bio: 'Leading the NIT 2018 Alumni Chapter and organizing global reunions.',
      skills: ['Product Strategy', 'Agile', 'Community Building'],
    },
    {
      name: 'Liam OConnor',
      email: 'liam@circleback.com',
      password: 'password123',
      role: 'user',
      institution: 'St. Xavier High School',
      institutionType: 'School',
      batchYear: '2014',
      department: 'Science',
      company: 'Spotify',
      jobTitle: 'Staff Frontend Engineer',
      location: 'London, UK',
      headline: 'Staff Frontend Engineer at Spotify | St. Xavier 2014',
      bio: 'Music lover, traveler, and UI craftsman.',
      skills: ['React', 'TypeScript', 'Design Systems'],
    },
    {
      name: 'Sofia Chen',
      email: 'sofia@circleback.com',
      password: 'password123',
      role: 'user',
      institution: 'National Institute of Technology',
      institutionType: 'College',
      batchYear: '2019',
      department: 'Electronics',
      company: 'NVIDIA',
      jobTitle: 'Hardware Architect',
      location: 'Austin, USA',
      headline: 'Hardware Architect at NVIDIA | NIT 2019',
      bio: 'Passionate about silicon design, hiking, and alumni mentorship.',
      skills: ['VLSI', 'Architecture', 'Mentorship'],
    },
    {
      name: 'Elena Vance',
      email: 'admin@circleback.com',
      password: 'password123',
      role: 'super_admin',
      institution: 'CircleBack Global',
      institutionType: 'Workplace',
      batchYear: '2015',
      department: 'Operations',
      company: 'CircleBack',
      jobTitle: 'Platform Director',
      location: 'New York, USA',
      headline: 'Super Admin & Platform Director at CircleBack',
      bio: 'Keeping global alumni communities connected, safe, and thriving.',
      skills: ['Governance', 'Operations', 'Community'],
    },
  ]);

  const [aarav, priya, liam, sofia, elena] = users;

  await Connection.create([
    { requester: aarav._id, recipient: priya._id, status: 'accepted' },
    { requester: aarav._id, recipient: liam._id, status: 'accepted' },
    { requester: sofia._id, recipient: aarav._id, status: 'pending', note: 'Hey Aarav! Remember the 2018 tech fest?' },
  ]);

  await Memory.create([
    {
      author: aarav._id,
      title: 'Late Night Hackathon at Main Auditorium',
      caption: '36 hours of endless coffee, debugging, and winning our first college hackathon in 2017. Still miss those hostel canteen samosas!',
      imageUrl: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=900&q=80',
      institution: 'National Institute of Technology',
      yearTag: '2017',
      location: 'Main Campus',
      likes: [priya._id, sofia._id],
      comments: [
        { user: priya._id, text: 'Best weekend of senior year! Still have our team t-shirt.' },
      ],
    },
    {
      author: liam._id,
      title: 'Graduation Day Throwback',
      caption: 'Throwback to the day we tossed our caps and promised to meet every five years. Glad to see everyone thriving around the world.',
      imageUrl: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=900&q=80',
      institution: 'St. Xavier High School',
      yearTag: '2014',
      location: 'Courtyard',
      likes: [aarav._id],
    },
  ]);

  const communities = await Community.create([
    {
      name: 'NIT Computer Science Alumni',
      institution: 'National Institute of Technology',
      category: 'College',
      batchRange: '2010 - 2024',
      description: 'Official alumni network for NIT Computer Science graduates worldwide. Share referrals, memories, and meetup plans.',
      admin: priya._id,
      members: [priya._id, aarav._id, sofia._id],
    },
    {
      name: 'St. Xavier Class of 2014',
      institution: 'St. Xavier High School',
      category: 'School',
      batchRange: '2014',
      description: 'School friends from St. Xavier High School 2014 batch. Catch up on life, families, and upcoming reunions.',
      admin: priya._id,
      members: [priya._id, liam._id, aarav._id],
    },
  ]);

  await CommunityPost.create([
    {
      community: communities[0]._id,
      author: priya._id,
      content: 'Welcome everyone to the NIT CS Alumni Hub! Drop your current city and role in the comments so batchmates nearby can connect.',
      likes: [aarav._id, sofia._id],
      comments: [{ user: aarav._id, text: 'San Francisco! Happy to grab coffee with anyone visiting.' }],
    },
  ]);

  await Message.create([
    { sender: priya._id, recipient: aarav._id, text: 'Hey Aarav! Are you joining the 2026 NIT Global Reunion?', read: false },
    { sender: liam._id, recipient: aarav._id, text: 'Long time no see! Let us catch up next week.', read: true },
    { sender: aarav._id, recipient: liam._id, text: 'Definitely Liam! How is London treating you?', read: true },
  ]);

  await Opportunity.create([
    {
      postedBy: aarav._id,
      title: 'Frontend Engineer (Alumni Referral)',
      company: 'Stripe',
      location: 'San Francisco / Remote',
      type: 'Full-time',
      salaryRange: '$150k - $185k',
      description: 'Looking for strong React & TypeScript engineers to join our Checkout experience team. Happy to refer CircleBack alumni directly.',
      skillsRequired: ['React', 'TypeScript', 'CSS', 'REST APIs'],
      applyLink: 'https://stripe.com/jobs',
    },
    {
      postedBy: priya._id,
      title: 'Product Management Intern - Summer 2027',
      company: 'Atlassian',
      location: 'Bengaluru, India',
      type: 'Internship',
      salaryRange: 'Competitive Stipend',
      description: 'Open to final-year students and recent graduates from our alumni network.',
      skillsRequired: ['Product Thinking', 'SQL', 'User Research'],
    },
  ]);

  await Reunion.create([
    {
      organizer: priya._id,
      title: 'NIT Class of 2018 Grand Reunion',
      institution: 'National Institute of Technology',
      batchYear: '2018',
      date: new Date('2027-02-14T18:00:00Z'),
      time: '18:30',
      location: 'Taj West End, Bengaluru',
      isVirtual: false,
      description: 'An unforgettable evening of dinner, live music, campus stories, and networking with the Class of 2018.',
      maxAttendees: 150,
      rsvps: [
        { user: priya._id, status: 'going' },
        { user: aarav._id, status: 'going' },
        { user: sofia._id, status: 'interested' },
      ],
    },
    {
      organizer: elena._id,
      title: 'Global Virtual Alumni Coffee Mixer',
      institution: 'CircleBack Global',
      batchYear: 'All Batches',
      date: new Date('2027-01-20T16:00:00Z'),
      time: '16:00',
      location: 'Zoom Breakout Rooms',
      isVirtual: true,
      description: 'Meet alumni from 30+ countries in curated 15-minute speed-networking rounds.',
      maxAttendees: 300,
      rsvps: [{ user: elena._id, status: 'going' }],
    },
  ]);

  await Trip.create([
    {
      organizer: liam._id,
      title: 'Amalfi Coast Alumni Summer Escape',
      destination: 'Amalfi Coast, Italy',
      startDate: new Date('2027-06-10'),
      endDate: new Date('2027-06-16'),
      budgetEstimate: '$1,400 per person',
      maxTravelers: 10,
      description: 'A 6-day coastal road trip with old college and school friends. Exploring Positano, Capri, and Ravello.',
      itinerary: [
        { day: 'Day 1', activity: 'Arrive in Naples & transfer to Sorrento' },
        { day: 'Day 2', activity: 'Boat tour to Capri & Blue Grotto' },
        { day: 'Day 3', activity: 'Positano beach day & cliffside dinner' },
      ],
      participants: [liam._id, aarav._id],
      discussions: [{ user: aarav._id, text: 'Count me in! Looking at flights from SFO.' }],
    },
  ]);

  await Volunteer.create([
    {
      organizer: sofia._id,
      title: 'STEM Career Mentorship Weekend',
      cause: 'Mentorship',
      organization: 'Future Builders Foundation',
      location: 'Austin, TX / Hybrid',
      date: new Date('2027-01-28'),
      spotsNeeded: 25,
      description: 'Pair up with first-generation college students for mock interviews, resume reviews, and career guidance.',
      volunteers: [sofia._id, aarav._id],
    },
    {
      organizer: priya._id,
      title: 'Campus & Lakefront Clean-Up Drive',
      cause: 'Environment',
      organization: 'Green Alumni Initiative',
      location: 'Bengaluru, India',
      date: new Date('2027-02-07'),
      spotsNeeded: 40,
      description: 'Join fellow alumni for a morning lakefront restoration and sapling plantation drive.',
      volunteers: [priya._id],
    },
  ]);

  await Notification.create([
    {
      recipient: aarav._id,
      sender: sofia._id,
      type: 'friend_request',
      title: 'New Connection Request',
      message: 'Sofia Chen wants to reconnect with you on CircleBack.',
      link: '/connections',
    },
    {
      recipient: aarav._id,
      sender: priya._id,
      type: 'message',
      title: 'New Message',
      message: 'Priya Nair: Hey Aarav! Are you joining the 2026 NIT Global Reunion?',
      link: `/messages?user=${priya._id}`,
    },
  ]);

  console.log('CircleBack database seeded successfully!');
  await mongoose.connection.close();
};

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
