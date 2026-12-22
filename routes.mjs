import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const html = readFileSync("dist/index.html", "utf8");
for (const [path, name] of Object.entries({
  profile: "הפרופיל שלי",
  history: "היסטוריה",
  favorites: "מועדפים",
  party: "ערב עם חברים",
  social: "חברתי",
  play: "זיהוי שירים",
  name: "בחירת שם",
})) {
  mkdirSync("dist/" + path, { recursive: true });
  writeFileSync(
    "dist/" + path + "/index.html",
    html
      .replace(
        '<html lang="he" dir="rtl">',
        '<html lang="he" dir="rtl"><head><base href="../">',
      )
      .replace(/<title>.*?<\/title>/, "<title>" + name + " · Tunify</title>"),
  );
}
writeFileSync("dist/.nojekyll", "");
