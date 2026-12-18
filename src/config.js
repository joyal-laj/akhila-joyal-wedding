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

  // ---- Our song (played from the official Spotify or YouTube player) ----
  // player: "spotify" or "youtube". Leave both ids "" to hide the card.
  ourSong: {
    player: "youtube",
    // Spotify: the part after "track/" in the Spotify link
    spotifyTrackId: "4mOmWSdTmf6fSAibGWCKp7",
    // YouTube: the part after "v=" in the YouTube link
    title: "Mental Manadhil",
    artist: "A.R. Rahman & Jonita Gandhi",
    film: "From O Kadhal Kanmani",
    youtubeId: "ryD8BqVexJI",
    note: "A song close to our hearts. Tap to play.",
    coverZoom: 1.32, // zooms the preview image to hide the film's black bars (1 = no zoom)
  },

  // ---- Music ---------------------------------------------------------------
  music: {
    file: "audio/song.mp3", // put your song at public/audio/song.mp3
    volume: 0.6,
    // Shown small in the footer. Pixabay doesn't require credit, but artists appreciate it. "" hides it.
    credit: "Background music: “Invitation Wedding” by Leberch (Pixabay)",
  },

  // ---- Website / sharing ---------------------------------------------------
  site: {
    url: "https://joyal-laj.github.io/akhila-joyal-wedding/",
    shareText: "You're invited to the wedding of Akhila & Joyal — 6 February 2027, Divya Auditorium, Mavelikara. 💛",
  },

  // ---- Memory game ---------------------------------------------------------
  // Which 8 gallery photos to use for "Find our pairs" (numbers of gallery-XX).
  gamePhotos: [9, 18, 8, 13, 19, 14, 2, 12],
};
