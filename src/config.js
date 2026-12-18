// ============================================================================
//  WEDDING DETAILS — edit this file to change anything on the site.
//  Keep the quotes "…" and commas exactly as they are. Save, then push.
// ============================================================================

export const config = {
  // ---- The couple ----------------------------------------------------------
  couple: {
    bride: { first: "Akhila", full: "Akhila A Unnithan" },
    groom: { first: "Joyal", full: "Joyal Laj" },
    displayNames: "Akhila & Joyal", // how names appear in big script
    monogram: { left: "A", right: "J" }, // shown as "AJ" on the wax seal, logo, footer and game cards
    tagline: "Twelve years to the day.",
    taglineSub: "6 February 2015 – 6 February 2027",
  },

  // ---- Our story (shown as a timeline) ------------------------------------
  story: [
    {
      when: "2014",
      title: "Same college, same batch, same class",
      text: "We walked into Sree Buddha College of Engineering as strangers and found ourselves in the same batch and the very same classroom. Lectures, labs and late assignments slowly turned into a friendship neither of us expected.",
      photo: "story-1",
    },
    {
      when: "6 February 2015",
      title: "The day it became love",
      text: "Somewhere between classes and conversations, friendship quietly became something more. On 6 February 2015 we fell in love — and it has been the two of us ever since.",
      photo: "story-2",
    },
    {
      when: "6 February 2027",
      title: "Twelve years to the day",
      text: "Exactly twelve years later, on the same date that started it all, we will say our vows. We couldn't imagine celebrating it without you.",
      photo: "story-3",
    },
  ],

  // ---- Events --------------------------------------------------------------
  // Times are written with the India time-zone offset (+05:30). Keep that part.
  timezoneLabel: "IST",
  events: [
    {
      id: "wedding",
      name: "Wedding & Reception",
      start: "2027-02-06T11:15:00+05:30",
      end: "2027-02-06T17:00:00+05:30", // used only for calendar invites
      timeText: "11:15 AM onwards",
      venue: "Divya Auditorium",
      address: "Divya Auditorium, Mavelikara, Keralam 690106, India",
      mapsUrl: "https://maps.app.goo.gl/LZ4heein7Ez3y9Eh8",
      dressCode: "", // e.g. "Traditional / autumn tones" — leave "" to hide
      description: "Join us as we exchange our vows, followed by lunch and the reception with family and friends.",
    },
  ],
  countdownEventId: "wedding", // which event the countdown counts down to

  // ---- Families ------------------------------------------------------------
  families: {
    groom: {
      name: "Joyal Laj",
      relation: "Son of",
      parents: "Laji Joseph & Dolly Laj",
      place: "",
    },
    bride: {
      name: "Akhila A Unnithan",
      relation: "Daughter of",
      parents: "Ajith Kumar Unnithan & Salila A Unnithan",
      place: "",
    },
  },

  // ---- RSVP ----------------------------------------------------------------
  rsvp: {
    // Your WhatsApp number, international format. Visible to anyone viewing the site source.
    whatsappNumber: "+91 7012738913",
    // Last moment RSVPs are accepted (India time).
    deadline: "2027-01-30T23:59:59+05:30",
    deadlineText: "30 January 2027",
    maxGuests: 10,
    // Paste your Google Apps Script web-app URL here (see README). Leave "" to skip the Sheet backup.
    appsScriptUrl: "",
  },

  // ---- Music ---------------------------------------------------------------
  music: {
    file: "audio/song.mp3", // put your song at public/audio/song.mp3
    volume: 0.6,
  },

  // ---- Website / sharing ---------------------------------------------------
  site: {
    url: "https://joyal-laj.github.io/akhilajoyal-wedding/",
    shareText: "You're invited to the wedding of Akhila & Joyal — 6 February 2027, Divya Auditorium, Mavelikara. 💛",
  },

  // ---- Memory game ---------------------------------------------------------
  // Which 8 gallery photos to use for "Find our pairs" (numbers of gallery-XX).
  gamePhotos: [1, 2, 3, 4, 5, 6, 7, 8],
};
