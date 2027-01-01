// Preset content for Cables and Crochet v2 (tabs: style / content / images / export)
// blocks model: content.blocks = [{id,type:'text'|'section',heading,body} | {id,type:'pagebreak'}]
//
// IMPORTANT: every preset below is 100% fictional placeholder/demo content —
// invented pattern names, invented designer names/brands, no real contact
// info, and instructions written generically from scratch (standard public
// knitting techniques described in our own words, not copied from any real
// published pattern). Never replace these with an actual person's real
// pattern, name, or contact details — this file ships as the default demo
// content shown to every visitor of the live site.

function mkId(){ return 'b' + Math.random().toString(36).slice(2,9); }

const PRESETS = {

  twisted: {
    design: {
      titleFont: "'Playfair Display', serif", titleColor: "#ffffff", titleSize: 52,
      titleWeight: "700", titleSpacing: 1, titleCase: "none", titleAlign: "center",
      heroPad: "normal", heroBg: "linear-gradient(135deg, #ff6fa5 0%, #7dd3fc 100%)", heroText: "#ffffff", heroImg: "",
      heroPattern: "confetti", heroMode: "cover",
      pageBg: "#fff9fc", accentColor: "#ff4f9a", bodyFont: "'Lato', sans-serif", contentWidth: 760,
      boxStyle: "card", sectionStyle: "plain", infoCardBg: "#ffe3f0", sectionBg: "#ffffff", footerBg: "#e0f2fe",
      pageSize: "letter", showGuides: true
    },
    content: {
      title: "Sweater",
      byline: "A sample pattern — Fernhollow Fiber Co.",
      info: [
        { label: "Sizing", value: "One Size — fits head circumference of 54–58 cm (sample placeholder)" },
        { label: "Gauge", value: "18 stitches and 24 rows = 10 cm in stockinette (sample placeholder)" },
        { label: "Needles", value: "Circular needles: 4.5 mm (US 7) and 5 mm (US 8), 40 cm (16\") long, plus DPNs or your preferred small-circumference method" },
        { label: "Additional Tools", value: "Stitch markers, tapestry needle, scissors" },
        { label: "Yarn", value: "Worsted weight wool, approximately 180 m per 100 g. ~100 g needed." }
      ],
      blocks: [
        { id: mkId(), type: "abbrev", heading: "Abbreviations", columns: 2, items: [
          {abbr:"CO", def:"cast on"}, {abbr:"K", def:"knit"}, {abbr:"P", def:"purl"}
        ] },
        { id: mkId(), type: "section", heading: "Ribbing", body: "Worked in the round from the bottom up. Using smaller circular needles, loosely CO 96 sts. Join in the round, being careful not to twist. Place marker for beginning of round.\n\nRound 1: *K2, P2*; repeat around. Repeat this round until ribbing measures about 5 cm (2 in)." },
        { id: mkId(), type: "section", heading: "Setup Round", body: "Switch to larger needles. Knit one setup round, increasing evenly as needed to reach a multiple of 8 stitches for the cable pattern below." },
        { id: mkId(), type: "section", heading: "Cable Pattern", body: "Work the following 8-stitch repeat around:\n\nRounds 1–3: *K4, P4*; repeat around.\nRound 4 (cable round): *C4F, P4*; repeat around.\nRepeat Rounds 1–4 until piece measures about 15 cm (6 in) from the cast-on edge, ending after a cable round." },
        { id: mkId(), type: "section", heading: "Crown Shaping", body: "Begin decreasing every other round, working decreases evenly spaced around, switching to DPNs (or your preferred method) once stitches no longer comfortably fit on the circular needle. Continue until 8–12 stitches remain." },
        { id: mkId(), type: "text", heading: "Finishing", body: "Break yarn, leaving a long tail. Thread onto a tapestry needle and draw through remaining live stitches. Pull snug and weave in all ends. Block lightly if desired." }
      ],
      footer: { thanks: "Thanks for trying Cables and Crochet!", msg: "This is placeholder demo content — replace it with your own pattern before publishing.", email: "", links: [] }
    },
    images: [
      { id: mkId(), src: "default-cover-photo.jpg", caption: "", mode: "overlay",
        x: 220, y: 300, w: 260, rotation: -3, shape: "polaroid", frame: "none", z: 1 }
    ]
  },

  blank: {
    design: {
      titleFont: "'Baloo 2', sans-serif", titleColor: "#ffffff", titleSize: 48,
      titleWeight: "800", titleSpacing: 0, titleCase: "none", titleAlign: "center",
      heroPad: "normal", heroBg: "#4a5a6b", heroText: "#ffffff", heroImg: "",
      pageBg: "#ffffff", accentColor: "#4a5a6b", bodyFont: "'Lato', sans-serif", contentWidth: 760,
      boxStyle: "card", sectionStyle: "plain", infoCardBg: "#f4f6f8", sectionBg: "#ffffff", footerBg: "#f4f6f8",
      pageSize: "letter", showGuides: true
    },
    content: {
      title: "New Pattern Title",
      byline: "By Your Name",
      info: [
        { label: "Sizing", value: "" }, { label: "Gauge", value: "" },
        { label: "Needles", value: "" }, { label: "Yarn", value: "" }
      ],
      blocks: [
        { id: mkId(), type: "abbrev", heading: "Abbreviations", columns: 2, items: [
          {abbr:"k", def:"knit"}, {abbr:"p", def:"purl"}, {abbr:"st(s)", def:"stitch(es)"}, {abbr:"rep", def:"repeat"}
        ] },
        { id: mkId(), type: "section", heading: "Section 1", body: "Instructions go here…" },
        { id: mkId(), type: "text", heading: "Care Instructions", body: "Care instructions go here…" }
      ],
      footer: { thanks: "Thank You!", msg: "Thanks for using this pattern!", email: "", links: [] }
    },
    images: []
  }
};
