const BIRTHDAYS = [
  { day: "18-01", name: "Romina" },
  
  { day: "02-02", name: "Samuel" },
  { day: "10-02", name: "Carmela" },
  { day: "10-02", name: "David" },
  { day: "15-02", name: "Krystan" },
  { day: "28-02", name: "Valérie" },

  { day: "27-03", name: "Giulia" },
  { day: "31-03", name: "Alessandra" },

  { day: "10-04", name: "Alan" },
  { day: "11-04", name: "Dennis" },
  { day: "12-04", name: "Adriana" },
  { day: "18-04", name: "Prisca" },

  { day: "14-05", name: "Samantha" },
  { day: "17-05", name: "Anto" },
  { day: "18-05", name: "Lore" },
  { day: "18-05", name: "Nic" },
  { day: "31-05", name: "Ivo" },

  { day: "04-06", name: "Chiara" },
  { day: "25-06", name: "Berny" },

  { day: "01-07", name: "Adriano" },
  { day: "09-07", name: "Davide" },
  { day: "16-07", name: "Yudi" },
  { day: "22-07", name: "Tarci" },
  { day: "27-07", name: "Sabri" },

  { day: "24-08", name: "Clorinda" },
  { day: "30-08", name: "Remo" },

  { day: "22-09", name: "Nhauel" },
  { day: "23-09", name: "Daria" },
  { day: "25-09", name: "Chamy" },
  { day: "28-09", name: "Ric" },
  { day: "30-09", name: "Miglio" },

  { day: "06-10", name: "Stefy" },
  { day: "08-10", name: "Brian" },
  { day: "13-10", name: "Vale" },
  { day: "22-10", name: "Luigi" },

  { day: "01-11", name: "Piter" },
  { day: "06-11", name: "Mirco" },
  { day: "10-11", name: "Alessandro" },
  { day: "19-11", name: "Bobo" },
  { day: "28-11", name: "Teto" },

  { day: "11-12", name: "Alessia" },
  { day: "23-12", name: "Sandra" },
];

export function getTodayBirthdays(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {timeZone:"Europe/Zurich",day:"2-digit",month:"2-digit"}).formatToParts(now);
  const key = parts.find(p=>p.type==="day")?.value + "-" + parts.find(p=>p.type==="month")?.value;
  return BIRTHDAYS.filter(item=>item.day===key);
}
