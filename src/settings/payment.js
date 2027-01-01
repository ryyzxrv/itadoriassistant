/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
// Bagian config: payment
export default {
  payment: {
    qrisUrl: "",
    methods: [
      { name: "Dana", number: "085178522478", holder: "" },
      { name: "GoPay", number: "085180908204", holder: "" },
      { name: "OVO", number: "", holder: "" },
      { name: "ShopeePay", number: "", holder: "" },
    ],
    banks: [],
    customText: "https://imgdrop.web.id/KodpV.webp",
  },

  donasi: {
    payment: [
      { name: "Dana", number: "085178522478", holder: "Rayven" },
      { name: "GoPay", number: "085180908204", holder: "Nama" },
      { name: "OVO", number: "08xxxxxxxxxx", holder: "Nama" },
    ],
    links: [
      { name: "Sociabuzz", url: "sociabuzz.com/rayvenv/support" },
      { name: "Trakteer", url: "trakteer.id/username" },
    ],
    benefits: [
      "Mendukung development",
      "Server lebih stabil",
      "Fitur baru lebih cepat",
      "Priority support",
    ],
    qris: "https://imgdrop.web.id/KodpV.webp",
  }
};
