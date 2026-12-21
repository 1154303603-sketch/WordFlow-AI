const fixes: Record<string, string> = {
  teenager: "ˈtiːneɪdʒə",
  sunburnt: "ˈsʌnbɜːnt",
  organisation: "ˌɔːɡənaɪˈzeɪʃən",
  bored: "bɔːd",
  "due to": "djuː tuː",
  café: "ˈkæfeɪ",
  "mobile phone": "ˌməʊbaɪl ˈfəʊn",
  "ought to": "ɔːt tə",
  blog: "blɒɡ",
  CE: "ˌsiː ˈiː",
  BCE: "ˌbiː siː ˈiː",
  "a.m.": "ˌeɪ ˈem",
  laptop: "ˈlæptɒp",
  website: "ˈwebsaɪt",
  "p.m.": "ˌpiː ˈem",
  app: "æp",
  Mr: "ˈmɪstə",
  Mrs: "ˈmɪsɪz",
  Ms: "mɪz",
  PE: "ˌpiː ˈiː",
  download: "ˌdaʊnˈləʊd",
  online: "ˌɒnˈlaɪn",
  firework: "ˈfaɪəwɜːk",
  "ice cream": "ˌaɪs ˈkriːm",
  AI: "ˌeɪ ˈaɪ",
  theatre: "ˈθɪətə",
  DVD: "ˌdiː viː ˈdiː",
  CD: "ˌsiː ˈdiː",
  VCD: "ˌviː siː ˈdiː",
  skillfully: "ˈskɪlfəli",
  crossroads: "ˈkrɒsrəʊdz",
  grandparents: "ˈɡrænpeərənts",
  westerner: "ˈwestənə",
  ballpoint: "ˈbɔːlpɔɪnt",
  organiser: "ˈɔːɡənaɪzə",
  customs: "ˈkʌstəmz",
  barbershop: "ˈbɑːbəʃɒp",
  willingness: "ˈwɪlɪŋnəs",
  refreshments: "rɪˈfreʃmənts",
  workday: "ˈwɜːkdeɪ",
  workforce: "ˈwɜːkfɔːs",
  workmate: "ˈwɜːkmeɪt",
  regards: "rɪˈɡɑːdz",
  furnished: "ˈfɜːnɪʃt",
  workplace: "ˈwɜːkpleɪs",
  works: "wɜːks",
  sunglasses: "ˈsʌnɡlɑːsɪz",
  wounded: "ˈwuːndɪd",
  puzzled: "ˈpʌzld",
  Dr: "ˈdɒktə",
  repairs: "rɪˈpeəz",
  cosy: "ˈkəʊzi",
  walkman: "ˈwɔːkmən",
  mm: "ˈmɪlɪmiːtə",
  lead: "liːd",
  entrance: "ˈentrəns",
  abandon: "əˈbændən",
  ability: "əˈbɪləti",
  teacher: "ˈtiːtʃə",
  about: "əˈbaʊt",
};
export const normalizeIPA = (s: string = "") =>
  s
    .normalize("NFC")
    .replace(/\\+([əә])/g, "ə")
    .replace(/[əә]\\+/g, "ə")
    .replaceAll("ә", "ə")
    .replaceAll("є", "e")
    .replaceAll("^", "ɡ")
    .replace(/\\+/g, "")
    .replaceAll(":", "ː");
export function correct(w) {
  const v = fixes[w.word];
  return { ...w, phonetic: v ? "/" + v + "/" : normalizeIPA(w.phonetic) };
}

