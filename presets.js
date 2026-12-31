// Preset content for Pattern Studio v2 (tabs: style / content / images / export)
// blocks model: content.blocks = [{id,type:'text'|'section',heading,body} | {id,type:'pagebreak'}]

function mkId(){ return 'b' + Math.random().toString(36).slice(2,9); }

const PRESETS = {

  twisted: {
    design: {
      titleFont: "'Playfair Display', serif", titleColor: "#ffffff", titleSize: 52,
      titleWeight: "700", titleSpacing: 1, titleCase: "none", titleAlign: "center",
      heroPad: "normal", heroBg: "#6b4a3a", heroText: "#ffffff", heroImg: "",
      pageBg: "#ffffff", accentColor: "#a9644a", bodyFont: "'Lato', sans-serif", contentWidth: 760,
      boxStyle: "card", sectionStyle: "plain", infoCardBg: "#faf4ef", sectionBg: "#ffffff", footerBg: "#faf4ef",
      pageSize: "letter", showGuides: true
    },
    content: {
      title: "Twisted Stories Hat",
      byline: "Pattern by InnaKnitUA",
      info: [
        { label: "Sizing", value: "One Size — fits head circumference of 54–58 cm" },
        { label: "Gauge", value: "20 stitches and 30 rows = 10 cm" },
        { label: "Needles", value: "Circular needles: 4.5 mm (US 7) and 5 mm (US 8), 40 cm (16\") long, plus DPNs" },
        { label: "Additional Tools", value: "Stitch markers, tapestry needle, scissors" },
        { label: "Yarn", value: "Tweed wool, 180 m per 100 g (≈197 yd/3.5 oz). ~100 g needed." }
      ],
      blocks: [
        { id: mkId(), type: "text", heading: "Abbreviations", body: "ktbl = knit through back loop · P1 = purl 1 · M1 = make 1 · 1/1 LC/RC = 1-over-1 left/right cross · 3/3 LC/RC = 3-over-3 left/right cross · Sl1 = slip 1 purlwise wyb · P2tog = purl 2 together · SSK = slip slip knit · K2tog = knit 2 together" },
        { id: mkId(), type: "section", heading: "Ribbing", body: "Worked in the round from the bottom up. Using 4.5mm/US7 circular needles, loosely CO 90 sts + 1 joining st. Join in the round, careful not to twist. PM at beginning of round.\n\nRow 1: *ktbl, P1*; rep to end. Repeat Row 1 for 39 more rows (40 total). ~13 cm (5 in)." },
        { id: mkId(), type: "section", heading: "Setting Row", body: "Turn work so ktbl sts appear on WS, setting up the texture transition.\n\nIncrease 18 sts (90→108): *K5, M1*; rep to end." },
        { id: mkId(), type: "section", heading: "Main Pattern", body: "Worked on 5mm needles.\n\nSetup round: *K1, P3, K9, P3, K1, P3, K4, P3*; rep around.\n\nRound 1: *Sl1 pw wyb, P1, K1, P1, K3, 3/3 RC, P1, K1, P1, Sl1 pw wyb, P1, K1, P1, 1/1 RC, 1/1 LC, P1, K1, P1*\nRound 2 (and all even rounds): *K1, P3, K9, P3, K1, P3, K4, P3*\nRound 3: *Sl1 pw wyb, P1, K1, P1, K9, P1, K1, P1, Sl1 pw wyb, P1, K1, P1, 1/1 LC, 1/1 RC, P1, K1, P1*\nRound 5: *Sl1 pw wyb, P1, K1, P1, 3/3 LC, K3, P1, K1, P1, Sl1 pw wyb, P1, K1, P1, 1/1 RC, 1/1 LC, P1, K1, P1*\nRound 7: repeat Round 3.\n\nRepeat Rounds 1–8 four times total (32 rounds, ~12 cm). Total length: 25 cm (9.8 in)." },
        { id: mkId(), type: "section", heading: "Crown Shaping", body: "Switch to DPNs as needed, 17 rounds total:\n\nRound 1: as Main Pattern Round 1\nRound 2: *K1, P1, P2tog, K9, P2tog, P1, K1, P1, P2tog, K4, P2tog, P1*\nRound 3: *Sl1 pw wyb, P2, K9, P2, Sl1 pw wyb, P2, 1/1 LC, 1/1 RC, P2*\nRound 4: *K1, P2, K9, P2, K1, P2, K4, P2*\nRound 5: *Sl1 pw wyb, P2, 3/3 LC, K3, P2, Sl1 pw wyb, P2, 1/1 RC, 1/1 LC, P2*\nRound 6: *K1, P2tog, K9, P2tog, K1, P2tog, K4, P2tog*\nRound 7: *Sl1 pw wyb, P1, K9, P1, Sl1 pw wyb, P1, 1/1 LC, 1/1 RC, P1*\nRound 8: *K1, P1, SSK, K5, K2tog, P1, K1, P1, K4, P1*\nRound 9: *Sl1 pw wyb, P1, K7, P1, Sl1 pw wyb, P1, 1/1 RC, 1/1 LC, P1*\nRound 10: *K1, P1, SSK, K3, K2tog, P1, K1, P1, K4, P1*\nRound 11: *Sl1 pw wyb, P1, K5, P1, Sl1 pw wyb, P1, 1/1 LC, 1/1 RC, P1*\nRound 12: *K1, P1, SSK, K1, K2tog, P1, K1, P1, K4, P1*\nRound 13: *Sl1 pw wyb, P1, K3, P1, Sl1 pw wyb, P1, 1/1 RC, 1/1 LC, P1*\nRound 14: *K1, P1, SSK, K1, P1, K1, P1, K4, P1*\nRound 15: *Sl1 pw wyb, P1, K2, P1, Sl1 pw wyb, P1, SSK, K2tog, P1*\nRound 16: *K1, P1, K7, P1*\nRound 17: SSK to end of round." },
        { id: mkId(), type: "text", heading: "Care Instructions", body: "Hand wash in warm water (30°C), gentle detergent. Do not rub or wring — gently squeeze. Rinse thoroughly. Press out excess water in a towel. Lay flat to dry, shaping carefully. Avoid direct sunlight." }
      ],
      footer: { thanks: "Thank You!", msg: "Thank you for purchasing my pattern! Happy knitting! — Inna Tretiak", email: "inna1707t@gmail.com", links: ["Facebook", "Etsy Shop"] }
    },
    images: []
  },

  pecan: {
    design: {
      titleFont: "'Cormorant Garamond', serif", titleColor: "#3a2a1a", titleSize: 56,
      titleWeight: "700", titleSpacing: 2, titleCase: "uppercase", titleAlign: "center",
      heroPad: "tall", heroBg: "#e9dcc8", heroText: "#3a2a1a", heroImg: "",
      pageBg: "#fffdf8", accentColor: "#8a6d3b", bodyFont: "'EB Garamond', serif", contentWidth: 760,
      boxStyle: "minimal", sectionStyle: "plain", infoCardBg: "#fffdf8", sectionBg: "#fffdf8", footerBg: "#f4ede1",
      pageSize: "letter", showGuides: true
    },
    content: {
      title: "Pecan Grove Beanie",
      byline: "By Benjamin Matthews Designs",
      info: [
        { label: "Needles", value: "US 4 (3.5mm) & US 6 (4.00mm) 16\" circulars; US 6 DPNs for crown" },
        { label: "Yarn", value: "210 yds DK weight (sample: Farmer's Daughters Fiber, Bear Paw DK)" },
        { label: "Measurements", value: "8\" tall (brim folded), 14\" unstretched circumference (fits to 23\")" },
        { label: "Gauge", value: "6.5 sts & 8.25 rows = 1\" unblocked stockinette, smaller needles" },
        { label: "Other Tools", value: "Tapestry needle, stitch marker, cable needle if desired" }
      ],
      blocks: [
        { id: mkId(), type: "text", heading: "Abbreviations", body: "CO: Cast on · PM: Place marker · RM: Remove marker · K: Knit · P: Purl · DCL/DCR: Drop Cross Left/Right · K2TOG: Knit 2 tog · P3TOG: Purl 3 tog · S1: Slip 1 pw, yarn back · PSSO: Pass slipped st over · Rep: Repeat" },
        { id: mkId(), type: "section", heading: "Brim", body: "With smaller needles, CO 120 sts. PM, join in the round. Work 2x2 ribbing (K2,P2) until piece measures 5\" from CO edge. Switch to larger needles." },
        { id: mkId(), type: "section", heading: "Set-up Round", body: "Knit all stitches. Proceed to Pattern Rounds." },
        { id: mkId(), type: "section", heading: "Pattern Rounds", body: "Work Rounds 1–8 five times, then Rounds 1–3 once more (43 rounds total).\n\nRounds 1–2: (K3, S1, K1, S1, K3, P3) rep around.\nRound 3: (K1, DCR, K1, DCL, K1, P3) rep around.\nRound 4: (K9, P3) rep around.\nRounds 5–6: (K1, S1, K5, S1, K1, P3) rep around.\nRound 7: (K1, DCL, K1, DCR, K1, P3) rep around.\nRound 8: (K9, P3) rep around." },
        { id: mkId(), type: "section", heading: "Crown Shaping", body: "13 rounds; on Rounds 4, 6, 11 move marker for new beginning of round.\n\nRound 1: (K9, P3TOG) rep around.\nRounds 2–3: (K1, S1, K5, S1, K1, P1) rep around.\nRound 4*: (K1, DCL, K1, DCR, K1, P1) to end, RM, K1, PM.\nRound 5: (K2, S1, K2TOG, PSSO) rep around.\nRound 6*: K all sts, RM, K1, PM.\nRound 7: (K1, S1, K1, K3) rep around.\nRound 8: (K1, S1, K1, S1, K2TOG, PSSO) rep around.\nRound 9: K all stitches.\nRound 10: (K1, S1, K2) rep around.\nRound 11*: (K1, S1, K2) to end, RM, K1, PM.\nRound 12: (K1, S1, K2TOG, PSSO) rep around.\nRound 13: K all stitches." },
        { id: mkId(), type: "text", heading: "Finishing", body: "Break yarn, thread onto tapestry needle, weave through remaining live stitches to secure. Weave in ends. Lightly block if desired." }
      ],
      footer: { thanks: "Happy Knitting!", msg: "Join my Ravelry group or share your project on Instagram #benjaminmatthewsdesigns — @benjamin_matthews_designs", email: "", links: ["Ravelry Group", "Instagram"] }
    },
    images: []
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
        { label: "Sizing", value: "…" }, { label: "Gauge", value: "…" },
        { label: "Needles", value: "…" }, { label: "Yarn", value: "…" }
      ],
      blocks: [
        { id: mkId(), type: "text", heading: "Abbreviations", body: "List your abbreviations here…" },
        { id: mkId(), type: "section", heading: "Section 1", body: "Instructions go here…" },
        { id: mkId(), type: "text", heading: "Care Instructions", body: "Care instructions go here…" }
      ],
      footer: { thanks: "Thank You!", msg: "Thanks for using this pattern!", email: "", links: [] }
    },
    images: []
  }
};
