const bcrypt = require('bcrypt');
const User = require('../models/User');
const Book = require('../models/Book');
const PersonalCollection = require('../models/PersonalCollection');
const Club = require('../models/Club');
const Membership = require('../models/Membership');
const ClubBook = require('../models/ClubBook');
const Meetup = require('../models/Meetup');
const Post = require('../models/Post');
const ChatMessage = require('../models/ChatMessage');
const TradeListing = require('../models/TradeListing');
const { slugify } = require('../utils/slugify');

const DEMO_PASSWORD = 'EscapePassword123!';

async function upsertUser({ name, email, role, bio, passwordHash }) {
  let user = await User.findOne({ email });
  if (!user) {
    user = await User.create({
      name,
      email,
      passwordHash,
      role,
      bio,
    });
  }
  return user;
}

async function seedDatabase({ forceLog = true } = {}) {
  // Keep seeding idempotent, but always run it so new catalog books and club
  // shelf entries are added to databases that were seeded by an earlier version.

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  // Core Actors
  const admin = await upsertUser({
    name: 'Clara Admin',
    email: 'admin@escape.club',
    role: 'admin',
    bio: 'Keeper of the ESCAPE library ledger, club approvals, and cozy meetups.',
    passwordHash,
  });

  const hostAmara = await upsertUser({
    name: 'Amara',
    email: 'amara@escape.club',
    role: 'club_host',
    bio: 'Host of Happily Ever After. Tea, pressed flowers, and handwritten letters.',
    passwordHash,
  });

  const hostJune = await upsertUser({
    name: 'June',
    email: 'june@escape.club',
    role: 'club_host',
    bio: 'Host of The Unsaid Unsolved. Loves unreliable narrators and rainy train rides.',
    passwordHash,
  });

  const hostRowan = await upsertUser({
    name: 'Rowan',
    email: 'rowan@escape.club',
    role: 'club_host',
    bio: 'Host of The Shadow Left Behind. Classic whodunits and candlelit clues.',
    passwordHash,
  });

  const hostSana = await upsertUser({
    name: 'Sana',
    email: 'sana@escape.club',
    role: 'club_host',
    bio: 'Host of Chills and Thrills. Atmospheric gothic tales after midnight.',
    passwordHash,
  });

  const hostIsha = await upsertUser({
    name: 'Isha',
    email: 'isha@escape.club',
    role: 'club_host',
    bio: 'Host of Smiles Between the Pages. Wit, warmth, and second helpings of cake.',
    passwordHash,
  });

  const readerPriya = await upsertUser({
    name: 'Priya',
    email: 'priya@escape.club',
    role: 'reader',
    bio: 'Dear escaper collecting cozy mysteries and trading paperbacks over coffee.',
    passwordHash,
  });

  const readerLeena = await upsertUser({
    name: 'Leena',
    email: 'leena@escape.club',
    role: 'reader',
    bio: 'Stationery fan, slow reader, and regular at Sunday reading nooks.',
    passwordHash,
  });

  // Catalog Books (metadata only, no copyrighted full text)
  const catalogSpecs = [
    {
      title: 'Letters Beneath the Lantern',
      author: 'Mira Bell',
      genre: 'Love story',
      kicker: 'a love story',
      totalPages: 240,
      coverTheme: 'c1',
      isbn: '978-1-900100-01-1',
      description:
        'Two stationery shopkeepers exchange anonymous postscripts tucked inside vintage paper packs across an autumn seaside town.',
    },
    {
      title: 'The Last Summer Postcard',
      author: 'Ari Lane',
      genre: 'Love story',
      kicker: 'a romance',
      totalPages: 272,
      coverTheme: 'c3',
      isbn: '978-1-900100-02-8',
      description:
        'A botanist restoring a greenhouse discovers a trail of unsent postcards connecting two estranged friends.',
    },
    {
      title: 'The Last Train to Alderwick',
      author: 'June Hart',
      genre: 'Suspense',
      kicker: 'a suspense story',
      totalPages: 320,
      coverTheme: 'c4',
      isbn: '978-1-900100-03-5',
      description:
        'When the evening commuter train stalls in a fog-bound valley, one passenger realizes her seatmate has vanished with her notebook.',
    },
    {
      title: 'A Door Left Open',
      author: 'M. Ellis',
      genre: 'Suspense',
      kicker: 'a quiet thriller',
      totalPages: 295,
      coverTheme: 'c2',
      isbn: '978-1-900100-04-2',
      description:
        'An archivist hired to catalog a riverside estate finds keys to rooms that do not appear on any blueprint.',
    },
    {
      title: 'The House at Briar Lane',
      author: 'E. Rowan',
      genre: 'Murder mystery',
      kicker: 'a mystery',
      totalPages: 310,
      coverTheme: 'c2',
      isbn: '978-1-900100-05-9',
      description:
        'A retired bookbinder investigates a snowed-in dinner party where every guest holds an identical library slip.',
    },
    {
      title: 'A Study in Quiet',
      author: 'N. Vale',
      genre: 'Murder mystery',
      kicker: 'a whodunit',
      totalPages: 288,
      coverTheme: 'c5',
      isbn: '978-1-900100-06-6',
      description:
        'Inside a sleepy university reading room, a rare folio disappears alongside a cryptic margin note.',
    },
    {
      title: 'When the Willows Whisper',
      author: 'Sana Grey',
      genre: 'Horror',
      kicker: 'a gothic chill',
      totalPages: 264,
      coverTheme: 'c6',
      isbn: '978-1-900100-07-3',
      description:
        'At the edge of a silver marsh, an old conservatory begins echoing conversations that have not happened yet.',
    },
    {
      title: 'The Room Behind the Wall',
      author: 'T. Ash',
      genre: 'Horror',
      kicker: 'eerie folklore',
      totalPages: 302,
      coverTheme: 'c4',
      isbn: '978-1-900100-08-0',
      description:
        'Renovating a 19th-century apothecary reveals a sealed study where the clock ticks backward every midnight.',
    },
    {
      title: 'A Cup of Trouble',
      author: 'Isha Bell',
      genre: 'Humour',
      kicker: 'a cozy comedy',
      totalPages: 228,
      coverTheme: 'c3',
      isbn: '978-1-900100-09-7',
      description:
        'A disastrously overbooked tea-and-tomes café accidentally enters the village bake-off with a sourdough starter named Barnaby.',
    },
    {
      title: 'The Accidental Book Club',
      author: 'Mina Day',
      genre: 'Humour',
      kicker: 'lighthearted',
      totalPages: 248,
      coverTheme: 'c1',
      isbn: '978-1-900100-10-3',
      description:
        'Five neighbors who meant to attend a pottery class end up defending their impromptu Wednesday reading circle from a zealous HOA.',
    },
    {
      title: 'A Garden for Sunday',
      author: 'Nora Vale',
      genre: 'Love story',
      kicker: 'a quiet novel',
      totalPages: 256,
      coverTheme: 'c3',
      isbn: '978-1-900100-11-0',
      description:
        'Two reluctant roommates transform a neglected courtyard into a shared sunday sanctuary of herbs, benches, and borrowed paperbacks.',
    },
    {
      title: 'The Map of Small Wonders',
      author: 'L. Finch',
      genre: 'Humour',
      kicker: 'ready for a new shelf',
      totalPages: 260,
      coverTheme: 'c5',
      isbn: '978-1-900100-12-7',
      description:
        'A charming illustrated travelogue of quirky bookshops, lost umbrellas, and small-town pastry rivalries.',
    },
    { title: 'Pride and Prejudice', author: 'Jane Austen', genre: 'Love story', kicker: 'a beloved classic', totalPages: 448, coverTheme: 'c1', isbn: '9780141439518', description: 'A witty classic romance about first impressions, family, and finding love.' },
    { title: 'The Notebook', author: 'Nicholas Sparks', genre: 'Love story', kicker: 'a sweeping romance', totalPages: 214, coverTheme: 'c3', isbn: '9780446605236', description: 'A tender love story about a couple whose bond endures across decades.' },
    { title: 'The Silent Patient', author: 'Alex Michaelides', genre: 'Suspense', kicker: 'a psychological thriller', totalPages: 336, coverTheme: 'c4', isbn: '9781250301697', description: 'A psychotherapist becomes consumed by the case of a woman who stopped speaking after a shocking crime.' },
    { title: 'Gone Girl', author: 'Gillian Flynn', genre: 'Suspense', kicker: 'a twisty thriller', totalPages: 464, coverTheme: 'c2', isbn: '9780307588371', description: 'A marriage and a disappearance become a knot of secrets and shifting stories.' },
    { title: 'And Then There Were None', author: 'Agatha Christie', genre: 'Murder mystery', kicker: 'a classic whodunit', totalPages: 320, coverTheme: 'c5', isbn: '9780062073488', description: 'Ten strangers arrive on an island, where a sinister nursery rhyme predicts events to come.' },
    { title: 'Murder on the Orient Express', author: 'Agatha Christie', genre: 'Murder mystery', kicker: 'a Poirot mystery', totalPages: 304, coverTheme: 'c5', isbn: '9780062693662', description: 'Hercule Poirot investigates a murder aboard a snowbound luxury train.' },
    { title: 'The Haunting of Hill House', author: 'Shirley Jackson', genre: 'Horror', kicker: 'a gothic classic', totalPages: 208, coverTheme: 'c6', isbn: '9780143039983', description: 'Four visitors explore a house with a reputation for strange and unsettling events.' },
    { title: 'The Shining', author: 'Stephen King', genre: 'Horror', kicker: 'a haunted hotel', totalPages: 672, coverTheme: 'c6', isbn: '9780307743657', description: 'A family spends winter in an isolated hotel where the past refuses to stay quiet.' },
    { title: 'Good Omens', author: 'Neil Gaiman and Terry Pratchett', genre: 'Humour', kicker: 'an apocalyptic comedy', totalPages: 416, coverTheme: 'c3', isbn: '9780552159845', description: 'An angel and a demon team up to prevent the end of the world.' },
    { title: "The Hitchhiker’s Guide to the Galaxy", author: 'Douglas Adams', genre: 'Humour', kicker: 'a cosmic comedy', totalPages: 224, coverTheme: 'c1', isbn: '9780345391803', description: 'Arthur Dent sets off on a wildly funny journey through space.' },
  ];

  const booksByTitle = new Map();
  for (const spec of catalogSpecs) {
    let book = await Book.findOne({ title: spec.title, author: spec.author });
    if (!book) {
      book = await Book.create({ ...spec, source: 'catalog', createdBy: admin._id });
    }
    booksByTitle.set(spec.title, book);
  }

  // Five Official Clubs
  const clubSpecs = [
    {
      name: 'Happily Ever After',
      genre: 'Love story',
      glyph: 'H',
      coverClass: 'cl-love',
      host: hostAmara,
      description: 'Warmhearted romances, handwritten letters, and stories you finish with a smile.',
      books: ['Letters Beneath the Lantern', 'The Last Summer Postcard', 'Pride and Prejudice', 'The Notebook'],
    },
    {
      name: 'The Unsaid Unsolved',
      genre: 'Suspense',
      glyph: '?',
      coverClass: 'cl-suspense',
      host: hostJune,
      description: 'Slow-burn suspense, twisting corridors, and secrets tucked between chapters.',
      books: ['The Last Train to Alderwick', 'A Door Left Open', 'The Silent Patient', 'Gone Girl'],
    },
    {
      name: 'The Shadow Left Behind',
      genre: 'Murder mystery',
      glyph: '✦',
      coverClass: 'cl-murder',
      host: hostRowan,
      description: 'Classic whodunits, clever detectives, and lively suspect theories.',
      books: ['The House at Briar Lane', 'A Study in Quiet', 'And Then There Were None', 'Murder on the Orient Express'],
    },
    {
      name: 'Chills and Thrills',
      genre: 'Horror',
      glyph: 'C',
      coverClass: 'cl-horror',
      host: hostSana,
      description: 'Atmospheric gothic tales and eerie folklore read safely under a warm blanket.',
      books: ['When the Willows Whisper', 'The Room Behind the Wall', 'The Haunting of Hill House', 'The Shining'],
    },
    {
      name: 'Smiles Between the Pages',
      genre: 'Humour',
      glyph: '☺',
      coverClass: 'cl-humour',
      host: hostIsha,
      description: 'Witty comedies, found-family chaos, and cheerful weekend reads.',
      books: ['A Cup of Trouble', 'The Accidental Book Club', 'Good Omens', "The Hitchhiker’s Guide to the Galaxy"],
    },
  ];

  const clubsByName = new Map();
  for (const spec of clubSpecs) {
    let club = await Club.findOne({ name: spec.name });
    if (!club) {
      club = await Club.create({
        name: spec.name,
        slug: slugify(spec.name),
        genre: spec.genre,
        description: spec.description,
        glyph: spec.glyph,
        coverClass: spec.coverClass,
        hostId: spec.host._id,
        isOfficialSeed: true,
      });
    }
    clubsByName.set(spec.name, club);

    // Host membership
    await Membership.updateOne(
      { clubId: club._id, userId: spec.host._id },
      {
        $setOnInsert: {
          clubId: club._id,
          userId: spec.host._id,
          role: 'host',
          status: 'approved',
          decidedBy: admin._id,
          decidedByRole: 'admin',
          decidedAt: new Date(),
        },
      },
      { upsert: true }
    );

    // Club books
    for (const bookTitle of spec.books) {
      const book = booksByTitle.get(bookTitle);
      if (book) {
        await ClubBook.updateOne(
          { clubId: club._id, bookId: book._id },
          {
            $setOnInsert: {
              clubId: club._id,
              bookId: book._id,
              addedBy: spec.host._id,
              coverTheme: book.coverTheme,
              note: `Selected by ${spec.host.name} for ${club.name}.`,
            },
          },
          { upsert: true }
        );
      }
    }
  }

  // Approve Priya & Leena in a couple of clubs so sample interactions work right away
  const happily = clubsByName.get('Happily Ever After');
  const shadow = clubsByName.get('The Shadow Left Behind');
  const smiles = clubsByName.get('Smiles Between the Pages');

  const sampleMemberships = [
    { club: happily, user: readerPriya, host: hostAmara },
    { club: happily, user: readerLeena, host: hostAmara },
    { club: shadow, user: readerPriya, host: hostRowan },
    { club: smiles, user: readerLeena, host: hostIsha },
  ];

  for (const m of sampleMemberships) {
    await Membership.updateOne(
      { clubId: m.club._id, userId: m.user._id },
      {
        $setOnInsert: {
          clubId: m.club._id,
          userId: m.user._id,
          role: 'member',
          status: 'approved',
          decidedBy: m.host._id,
          decidedByRole: 'host',
          decidedAt: new Date(),
        },
      },
      { upsert: true }
    );
  }

  // Personal Collection for Priya (matches the 4 sketch covers!)
  const priyaShelf = [
    {
      title: 'Letters Beneath the Lantern',
      status: 'Currently reading',
      currentPage: 86,
      totalPages: 240,
      rating: 5,
      review: 'Warm, gentle, and smells like cinnamon toast on a rainy morning.',
      privateNotes: 'Chapter 7 stationery shop scene is my favorite so far.',
      privateQuotes: [{ text: 'Every envelope carries a small weather of its own.', page: 44 }],
    },
    {
      title: 'The House at Briar Lane',
      status: 'Currently reading',
      currentPage: 42,
      totalPages: 310,
      rating: null,
      review: '',
      privateNotes: 'Suspecting the quiet cousin with the blue umbrella.',
      privateQuotes: [],
    },
    {
      title: 'A Garden for Sunday',
      status: 'Want to read',
      currentPage: 0,
      totalPages: 256,
      rating: null,
      review: '',
      privateNotes: 'Saving this for next Sunday afternoon.',
      privateQuotes: [],
    },
    {
      title: 'The Last Train to Alderwick',
      status: 'Finished',
      currentPage: 320,
      totalPages: 320,
      rating: 4,
      review: 'Could not put it down once the fog rolled into the valley.',
      privateNotes: 'Great pacing for a weekend read.',
      privateQuotes: [{ text: 'Timetables only promise where a train should be.', page: 188 }],
    },
  ];

  for (const item of priyaShelf) {
    const book = booksByTitle.get(item.title);
    if (book) {
      await PersonalCollection.updateOne(
        { userId: readerPriya._id, bookId: book._id },
        {
          $setOnInsert: {
            userId: readerPriya._id,
            bookId: book._id,
            status: item.status,
            currentPage: item.currentPage,
            totalPages: item.totalPages,
            rating: item.rating,
            review: item.review,
            privateNotes: item.privateNotes,
            privateQuotes: item.privateQuotes,
          },
        },
        { upsert: true }
      );
    }
  }

  // Give hosts a couple of personal books too so trade offers work cleanly
  const hostBooks = [
    { user: hostSana, title: 'When the Willows Whisper', status: 'Finished', currentPage: 264, totalPages: 264 },
    { user: hostIsha, title: 'A Cup of Trouble', status: 'Finished', currentPage: 228, totalPages: 228 },
    { user: readerLeena, title: 'The Map of Small Wonders', status: 'Finished', currentPage: 260, totalPages: 260 },
  ];
  for (const hb of hostBooks) {
    const book = booksByTitle.get(hb.title);
    if (book) {
      await PersonalCollection.updateOne(
        { userId: hb.user._id, bookId: book._id },
        {
          $setOnInsert: {
            userId: hb.user._id,
            bookId: book._id,
            status: hb.status,
            currentPage: hb.currentPage,
            totalPages: hb.totalPages,
          },
        },
        { upsert: true }
      );
    }
  }

  // Seed Approved Meetups
  if ((await Meetup.countDocuments()) === 0) {
    const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const inTenDays = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);
    await Meetup.create([
      {
        clubId: happily._id,
        proposedBy: hostAmara._id,
        title: 'Coffee & Postscripts Discussion',
        description: 'Bring your favorite passage from Letters Beneath the Lantern and a warm drink.',
        scheduledAt: nextWeek,
        mode: 'online',
        meetingLink: 'https://meet.escape.club/happily-ever-after',
        status: 'approved',
        approvedBy: admin._id,
        approvedAt: new Date(),
        rsvps: [{ userId: hostAmara._id, response: 'going' }],
      },
      {
        clubId: shadow._id,
        proposedBy: readerPriya._id,
        title: 'Briar Lane Clue Board Evening',
        description: 'Comparing suspect notes over spiced chai at The Corner Bookshop.',
        scheduledAt: inTenDays,
        mode: 'offline',
        location: 'The Corner Bookshop, Maple Street',
        banner: 'Table by the front window · bring a notebook',
        status: 'approved',
        approvedBy: admin._id,
        approvedAt: new Date(),
        rsvps: [{ userId: readerPriya._id, response: 'going' }],
      },
    ]);
  }

  // Seed Club Posts
  if ((await Post.countDocuments()) === 0) {
    await Post.create([
      {
        clubId: happily._id,
        authorId: hostAmara._id,
        title: 'Welcome to November in Happily Ever After',
        content:
          'Welcome dear escapers! This month we are savoring Letters Beneath the Lantern. Share your favorite stationery details below without spoilers past chapter 10.',
        bookId: booksByTitle.get('Letters Beneath the Lantern')._id,
        comments: [
          {
            authorId: readerPriya._id,
            content: 'I just reached page 86 and already want to send real postcards again!',
          },
        ],
      },
      {
        clubId: shadow._id,
        authorId: hostRowan._id,
        title: 'Who left the library slip at Briar Lane?',
        content: 'Drop your wildest theory before our next meetup—no wrong answers yet.',
        bookId: booksByTitle.get('The House at Briar Lane')._id,
      },
    ]);
  }

  // Seed Chat Messages
  if ((await ChatMessage.countDocuments()) === 0) {
    await ChatMessage.create([
      {
        roomType: 'club',
        roomId: `club:${happily._id.toString()}`,
        clubId: happily._id,
        senderId: hostAmara._id,
        content: 'Bringing my current read to the meetup!',
        messageType: 'text',
      },
      {
        roomType: 'club',
        roomId: `club:${happily._id.toString()}`,
        clubId: happily._id,
        senderId: readerLeena._id,
        content: 'Our next book vote and discussion thread are open in the club!',
        messageType: 'text',
      },
      {
        roomType: 'all_escapers',
        roomId: 'all-escapers',
        senderId: readerLeena._id,
        content:
          'Hello dear escapers! Anyone looking to swap a mystery paperback for The Map of Small Wonders?',
        messageType: 'text',
      },
    ]);
  }

  // Seed Open Trade Listings (matches sketch items!)
  if ((await TradeListing.countDocuments()) === 0) {
    await TradeListing.create([
      {
        ownerId: readerLeena._id,
        bookId: booksByTitle.get('The Map of Small Wonders')._id,
        condition: 'good condition',
        kicker: 'ready for a new shelf',
        coverTheme: 'c5',
        note: 'Hardcover with intact dust jacket and a clean bookmark.',
      },
      {
        ownerId: hostSana._id,
        bookId: booksByTitle.get('When the Willows Whisper')._id,
        condition: 'gently read',
        kicker: 'looking for a new reader',
        coverTheme: 'c6',
        note: 'Read once by lamplight, crisp pages.',
      },
      {
        ownerId: hostIsha._id,
        bookId: booksByTitle.get('A Cup of Trouble')._id,
        condition: 'like new',
        kicker: 'a cozy little comedy',
        coverTheme: 'c4',
        note: 'Happy to trade for any romance or cozy mystery.',
      },
    ]);
  }

  if (forceLog) {
    console.log('[ESCAPE Seed] Seed complete. Demo password for seeded accounts:', DEMO_PASSWORD);
  }
}

module.exports = { seedDatabase, DEMO_PASSWORD };
