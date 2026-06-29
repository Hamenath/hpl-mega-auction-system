export interface Player {
  id: string;
  name: string;
  roll_number: string;
  department: string;
  year: string;
  room_number: string;
  sports: string[];
  skills: string[];
  height: string;
  weight: string;
  achievements: string[];
  photo_url: string;
  status: 'available' | 'sold' | 'unsold';
  purchased_by: string | null;
  purchase_price: number | null;
}

export interface House {
  id: string; // 'red' | 'blue' | 'green' | 'yellow'
  name: string;
  logo: string;
  captain: string;
  vice_captain: string;
  budget: number;
  remaining_budget: number;
  wins: number;
  losses: number;
  points: number;
}

export const INITIAL_HOUSES: House[] = [
  {
    id: 'red',
    name: 'Red Dragons',
    logo: '🐉',
    captain: 'Aarav Mehta',
    vice_captain: 'Kabir Sharma',
    budget: 100000000, // ₹10 Crores
    remaining_budget: 100000000,
    wins: 5,
    losses: 3,
    points: 15
  },
  {
    id: 'blue',
    name: 'Blue Hawks',
    logo: '🦅',
    captain: 'Rohan Verma',
    vice_captain: 'Aditya Sen',
    budget: 100000000, // ₹10 Crores
    remaining_budget: 100000000,
    wins: 6,
    losses: 2,
    points: 18
  },
  {
    id: 'green',
    name: 'Green Titans',
    logo: '🛡️',
    captain: 'Vikram Singh',
    vice_captain: 'Siddharth Roy',
    budget: 100000000, // ₹10 Crores
    remaining_budget: 100000000,
    wins: 4,
    losses: 4,
    points: 12
  },
  {
    id: 'yellow',
    name: 'Yellow Sparks',
    logo: '⚡',
    captain: 'Ishaan Nair',
    vice_captain: 'Rahul Gupta',
    budget: 100000000, // ₹10 Crores
    remaining_budget: 100000000,
    wins: 7,
    losses: 1,
    points: 21
  }
];

export const INITIAL_PLAYERS: Player[] = [
  {
    id: 'p1',
    name: 'Arjun "The Bullet" Kumar',
    roll_number: 'CS22B1001',
    department: 'Computer Science',
    year: '3rd Year',
    room_number: 'H1-302',
    sports: ['Cricket', 'Athletics'],
    skills: ['Fast Bowling', '100m Sprint', 'Power Hitter'],
    height: "6'1\"",
    weight: '78 kg',
    achievements: ['Gold Medalist Inter-Hostel 100m', 'Best Bowler HPL 2025'],
    photo_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
    status: 'available',
    purchased_by: null,
    purchase_price: null
  },
  {
    id: 'p2',
    name: 'Devendra "Wall" Yadav',
    roll_number: 'ME21B2042',
    department: 'Mechanical Engineering',
    year: '4th Year',
    room_number: 'H2-105',
    sports: ['Football', 'Powerlifting'],
    skills: ['Defense Leader', 'Squat 180kg', 'Commanding Presence'],
    height: "5'10\"",
    weight: '85 kg',
    achievements: ['Inter-College Football Captain 2025', 'Strongest Man Hostel 2'],
    photo_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
    status: 'available',
    purchased_by: null,
    purchase_price: null
  },
  {
    id: 'p3',
    name: 'Shreya "Smash" Patel',
    roll_number: 'EE23B1089',
    department: 'Electrical Engineering',
    year: '2nd Year',
    room_number: 'H4-004',
    sports: ['Badminton', 'Table Tennis'],
    skills: ['Jumping Smash', 'Quick Reflexes', 'Spin Serve'],
    height: "5'6\"",
    weight: '58 kg',
    achievements: ['Winner Inter-Hostel Girls Singles Badminton', 'Runner Up Mixed Doubles'],
    photo_url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
    status: 'available',
    purchased_by: null,
    purchase_price: null
  },
  {
    id: 'p4',
    name: 'Rishi "Dribbler" Anand',
    roll_number: 'CH22B3005',
    department: 'Chemical Engineering',
    year: '3rd Year',
    room_number: 'H1-415',
    sports: ['Basketball', 'Volleyball'],
    skills: ['Point Guard', '3-Pointer Specialist', 'Playmaker'],
    height: "6'3\"",
    weight: '80 kg',
    achievements: ['MVP Inter-College Basketball tournament', 'Most Assists HPL 2025'],
    photo_url: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150',
    status: 'available',
    purchased_by: null,
    purchase_price: null
  },
  {
    id: 'p5',
    name: 'Manish "The Wall" Rawat',
    roll_number: 'CE21B4012',
    department: 'Civil Engineering',
    year: '4th Year',
    room_number: 'H3-211',
    sports: ['Cricket', 'Kabaddi'],
    skills: ['Wicketkeeper', 'Solid Defense', 'Kabaddi Raider'],
    height: "5'9\"",
    weight: '72 kg',
    achievements: ['Highest run-scorer in HPL 2025', 'Best Raider Inter-Hostel 2024'],
    photo_url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150',
    status: 'available',
    purchased_by: null,
    purchase_price: null
  },
  {
    id: 'p6',
    name: 'Kunal "Apex" Deshmukh',
    roll_number: 'CS23B1090',
    department: 'Computer Science',
    year: '2nd Year',
    room_number: 'H1-102',
    sports: ['Athletics', 'Football'],
    skills: ['Winger Speed', 'Dribbling', 'Long Jumper'],
    height: "5'11\"",
    weight: '70 kg',
    achievements: ['Inter-Hostel Long Jump Gold', 'Scored hat-trick in Freshers Cup'],
    photo_url: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150',
    status: 'available',
    purchased_by: null,
    purchase_price: null
  },
  {
    id: 'p7',
    name: 'Nikhil "Spike" Nair',
    roll_number: 'EE22B2020',
    department: 'Electrical Engineering',
    year: '3rd Year',
    room_number: 'H2-303',
    sports: ['Volleyball', 'Basketball'],
    skills: ['Monster Block', 'Power Spike', 'Jump Serve'],
    height: "6'2\"",
    weight: '82 kg',
    achievements: ['Best Spiker Inter-Hostel 2025', 'Volleyball Captain'],
    photo_url: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150',
    status: 'available',
    purchased_by: null,
    purchase_price: null
  },
  {
    id: 'p8',
    name: 'Preeti "Ace" Deshmukh',
    roll_number: 'ME23B1022',
    department: 'Mechanical Engineering',
    year: '2nd Year',
    room_number: 'H4-201',
    sports: ['Lawn Tennis', 'Table Tennis'],
    skills: ['Top Spin Serve', 'Powerful Forehand', 'Agility'],
    height: "5'7\"",
    weight: '55 kg',
    achievements: ['Lawn Tennis Gold Medalist Inter-College', 'Winner TT Singles'],
    photo_url: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150',
    status: 'available',
    purchased_by: null,
    purchase_price: null
  }
];
